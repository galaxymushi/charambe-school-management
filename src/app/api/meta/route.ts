import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { terms, classes, subjects, examTypes, teachers, teachingAssignments } from "@/db/schema";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    let [t, c, s, e] = await Promise.all([
      db.select().from(terms),
      db.select().from(classes),
      db.select().from(subjects),
      db.select().from(examTypes),
    ]);
    let assignments: { classId: string; subjectId: string }[] = [];

    if (session.role === "teacher") {
      const tRow = (await db.select().from(teachers).where(eq(teachers.profileId, session.userId)).limit(1))[0];
      if (!tRow) {
        c = [];
        s = [];
      } else {
        const assigns = await db.select().from(teachingAssignments).where(eq(teachingAssignments.teacherId, tRow.id));
        assignments = assigns.map((a) => ({ classId: a.classId, subjectId: a.subjectId }));
        const classIds = Array.from(new Set(assigns.map((a) => a.classId)));
        const subjectIds = Array.from(new Set(assigns.map((a) => a.subjectId)));
        c = classIds.length ? await db.select().from(classes).where(inArray(classes.id, classIds)) : [];
        s = subjectIds.length ? await db.select().from(subjects).where(inArray(subjects.id, subjectIds)) : [];
      }
    }

    return NextResponse.json({ terms: t, classes: c, subjects: s, examTypes: e, assignments });
  } catch {
    return NextResponse.json({ terms: [], classes: [], subjects: [], examTypes: [], assignments: [] });
  }
}