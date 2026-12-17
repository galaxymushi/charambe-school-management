import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { exams, marks, students, teachers, teachingAssignments } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { recalcClassResults } from "@/lib/results";

async function teacherCanAccess(userId: string, classId: string, subjectId: string): Promise<boolean> {
  const tRow = (await db.select().from(teachers).where(eq(teachers.profileId, userId)).limit(1))[0];
  if (!tRow) return false;
  const a = await db
    .select()
    .from(teachingAssignments)
    .where(
      and(
        eq(teachingAssignments.teacherId, tRow.id),
        eq(teachingAssignments.classId, classId),
        eq(teachingAssignments.subjectId, subjectId),
      ),
    )
    .limit(1);
  return a.length > 0;
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "teacher" && session.role !== "headmaster") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const url = new URL(req.url);
  const termId = url.searchParams.get("termId");
  const classId = url.searchParams.get("classId");
  const subjectId = url.searchParams.get("subjectId");
  const examTypeId = url.searchParams.get("examTypeId");
  const seq = Number(url.searchParams.get("seq") ?? "1");
  if (!termId || !classId || !subjectId || !examTypeId) {
    return NextResponse.json({ error: "Missing params" }, { status: 400 });
  }
  if (session.role === "teacher" && !(await teacherCanAccess(session.userId, classId, subjectId))) {
    return NextResponse.json({ error: "Not assigned to this class and subject" }, { status: 403 });
  }

  let examRows = await db
    .select()
    .from(exams)
    .where(
      and(
        eq(exams.termId, termId),
        eq(exams.classId, classId),
        eq(exams.subjectId, subjectId),
        eq(exams.examTypeId, examTypeId),
        eq(exams.sequenceNumber, seq),
      ),
    )
    .limit(1);
  let exam = examRows[0];
  if (!exam) {
    const inserted = await db
      .insert(exams)
      .values({
        termId,
        classId,
        subjectId,
        examTypeId,
        sequenceNumber: seq,
        maxMarks: 100,
        status: "draft",
      })
      .returning();
    exam = inserted[0];
  }

  const studentRows = await db.select().from(students).where(eq(students.classId, classId));
  const markRows = await db.select().from(marks).where(eq(marks.examId, exam.id));
  const markMap = new Map(markRows.map((m) => [m.studentId, m]));

  const studentsOut = studentRows.map((s) => {
    const m = markMap.get(s.id);
    return {
      id: s.id,
      name: `${s.firstName} ${s.middleName ?? ""} ${s.lastName}`.trim(),
      admissionNumber: s.admissionNumber,
      score: m?.score ?? null,
      isAbsent: m?.isAbsent ?? false,
    };
  });

  return NextResponse.json({
    exam: { id: exam.id, status: exam.status, maxMarks: exam.maxMarks },
    students: studentsOut,
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "teacher" && session.role !== "headmaster") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const { action } = body ?? {};

  if (action === "save") {
    const { examId, entries } = body;
    if (!examId || !Array.isArray(entries)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const examRows = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    const exam = examRows[0];
    if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    if (session.role === "teacher" && !(await teacherCanAccess(session.userId, exam.classId, exam.subjectId))) {
      return NextResponse.json({ error: "Not assigned to this class and subject" }, { status: 403 });
    }
    if (exam.status === "submitted") {
      return NextResponse.json({ error: "Marks are locked" }, { status: 409 });
    }
    for (const e of entries) {
      if (e.isAbsent) {
        // ok
      } else if (e.score !== null && e.score !== undefined) {
        if (typeof e.score !== "number" || e.score < 0 || e.score > exam.maxMarks) {
          return NextResponse.json({ error: `Score must be between 0 and ${exam.maxMarks}` }, { status: 400 });
        }
      }
    }
    for (const e of entries) {
      const existing = await db
        .select()
        .from(marks)
        .where(and(eq(marks.examId, examId), eq(marks.studentId, e.studentId)))
        .limit(1);
      if (existing.length) {
        await db
          .update(marks)
          .set({ score: e.isAbsent ? null : e.score, isAbsent: !!e.isAbsent, enteredBy: session.userId, updatedAt: new Date() })
          .where(and(eq(marks.examId, examId), eq(marks.studentId, e.studentId)));
      } else {
        await db.insert(marks).values({
          examId,
          studentId: e.studentId,
          score: e.isAbsent ? null : e.score,
          isAbsent: !!e.isAbsent,
          enteredBy: session.userId,
        });
      }
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "submit") {
    const { examId } = body;
    const examRows = await db.select().from(exams).where(eq(exams.id, examId)).limit(1);
    const exam = examRows[0];
    if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    if (session.role === "teacher" && !(await teacherCanAccess(session.userId, exam.classId, exam.subjectId))) {
      return NextResponse.json({ error: "Not assigned to this class and subject" }, { status: 403 });
    }
    if (exam.status === "submitted") {
      return NextResponse.json({ error: "Already submitted" }, { status: 409 });
    }
    // every student in the class must have a score or be absent
    const studentRows = await db.select().from(students).where(eq(students.classId, exam.classId));
    const markRows = await db.select().from(marks).where(eq(marks.examId, exam.id));
    const done = new Set(markRows.filter((m) => m.isAbsent || (m.score !== null && m.score !== undefined)).map((m) => m.studentId));
    const missing = studentRows.filter((s) => !done.has(s.id));
    if (missing.length > 0) {
      return NextResponse.json({ error: `${missing.length} students have no score or ABS` }, { status: 400 });
    }

    await db
      .update(exams)
      .set({ status: "submitted", submittedBy: session.userId, submittedAt: new Date(), updatedAt: new Date() })
      .where(eq(exams.id, examId));

    try {
      await recalcClassResults(exam.termId, exam.classId);
    } catch (err) {
      console.error("recalc error", err);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}