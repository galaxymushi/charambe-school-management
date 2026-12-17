import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  classes,
  examTypes,
  exams,
  marks,
  students,
  subjectResults,
  subjects,
  termResults,
  resultReleases,
} from "@/db/schema";
import { divisionFor, gradeFor } from "@/lib/grading";

type SubjectCalc = { subjectId: string; weightedScore: number; grade: string; points: number };

export async function recalcClassResults(termId: string, classId: string): Promise<void> {
  const classRows = await db.select().from(classes).where(eq(classes.id, classId)).limit(1);
  const cls = classRows[0];
  if (!cls) return;

  const studentRows = await db.select().from(students).where(eq(students.classId, classId));
  if (studentRows.length === 0) return;

  const examRows = await db
    .select()
    .from(exams)
    .where(and(eq(exams.termId, termId), eq(exams.classId, classId), eq(exams.status, "submitted")));

  if (examRows.length === 0) return;

  const examTypeRows = await db.select().from(examTypes);
  const weightByType = new Map(examTypeRows.map((t) => [t.id, t.weightPercent]));

  const examIds = examRows.map((e) => e.id);
  const markRows = await db.select().from(marks).where(inArray(marks.examId, examIds));
  const markKey = new Map<string, { score: number | null; isAbsent: boolean }>();
  for (const m of markRows) {
    markKey.set(`${m.examId}:${m.studentId}`, { score: m.score, isAbsent: m.isAbsent });
  }

  // group exams by subject
  const examsBySubject = new Map<string, typeof examRows>();
  for (const e of examRows) {
    const list = examsBySubject.get(e.subjectId) ?? [];
    list.push(e);
    examsBySubject.set(e.subjectId, list);
  }

  const subjectSubjectRows = await db.select().from(subjects);
  const subjectName = new Map(subjectSubjectRows.map((s) => [s.id, s.nameEn]));

  type StudentCalc = {
    studentId: string;
    subjects: SubjectCalc[];
    total: number;
    average: number;
  };
  const calcs: StudentCalc[] = [];

  for (const st of studentRows) {
    const subs: SubjectCalc[] = [];
    for (const [subjectId, subjExams] of examsBySubject) {
      let weightedSum = 0;
      let weightTotal = 0;
      for (const ex of subjExams) {
        const mk = markKey.get(`${ex.id}:${st.id}`);
        if (!mk || mk.isAbsent || mk.score === null || mk.score === undefined) continue;
        const w = weightByType.get(ex.examTypeId) ?? 1;
        // score may be on a maxMarks scale; normalise to 100
        const normalised = ex.maxMarks > 0 ? (mk.score / ex.maxMarks) * 100 : mk.score;
        weightedSum += normalised * w;
        weightTotal += w;
      }
      if (weightTotal === 0) continue;
      const weightedScore = Math.round(weightedSum / weightTotal);
      const g = gradeFor(weightedScore);
      if (!g) continue;
      subs.push({ subjectId, weightedScore, grade: g.grade, points: g.points });
    }
    if (subs.length === 0) continue;
    const total = subs.reduce((a, b) => a + b.weightedScore, 0);
    const average = Math.round(total / subs.length);
    calcs.push({ studentId: st.id, subjects: subs, total, average });
  }

  if (calcs.length === 0) return;

  // class positions: standard competition ranking (1,2,2,4)
  const classRank = (avg: number) => calcs.filter((c) => c.average > avg).length + 1;

  // Replace this class/term results
  await db.delete(subjectResults).where(and(eq(subjectResults.termId, termId), eq(subjectResults.classId, classId)));
  await db.delete(termResults).where(and(eq(termResults.termId, termId), eq(termResults.classId, classId)));

  for (const c of calcs) {
    for (const s of c.subjects) {
      await db.insert(subjectResults).values({
        studentId: c.studentId,
        subjectId: s.subjectId,
        termId,
        classId,
        weightedScore: s.weightedScore,
        grade: s.grade,
        points: s.points,
      });
    }
    const division = cls.form === 4 ? divisionFor(c.subjects.slice().sort((a, b) => a.points - b.points).slice(0, 7).reduce((a, b) => a + b.points, 0), c.subjects.length) : null;
    await db.insert(termResults).values({
      studentId: c.studentId,
      termId,
      classId,
      total: c.total,
      average: c.average,
      subjectsCounted: c.subjects.length,
      classPosition: classRank(c.average),
      formPosition: null,
      division,
    });
  }

  // form positions across all classes of the same form for this term
  const sameFormClasses = await db.select().from(classes).where(eq(classes.form, cls.form));
  const sameFormClassIds = sameFormClasses.map((c) => c.id);
  if (sameFormClassIds.length > 0) {
    const allTermRows = await db
      .select()
      .from(termResults)
      .where(and(eq(termResults.termId, termId), inArray(termResults.classId, sameFormClassIds)));
    for (const row of allTermRows) {
      if (row.average === null || row.average === undefined) continue;
      const pos = allTermRows.filter((r) => (r.average ?? 0) > (row.average ?? 0)).length + 1;
      await db.update(termResults).set({ formPosition: pos }).where(eq(termResults.id, row.id));
    }
  }

  // make sure a draft release row exists for this class and term
  const rels = await db
    .select()
    .from(resultReleases)
    .where(and(eq(resultReleases.termId, termId), eq(resultReleases.classId, classId)))
    .limit(1);
  if (rels.length === 0) {
    await db.insert(resultReleases).values({ termId, classId, status: "draft" });
  }

  void subjectName;
}