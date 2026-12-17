import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  classes,
  guardians,
  resultReleases,
  studentGuardians,
  students,
  subjectResults,
  subjects,
  termResults,
  terms,
} from "@/db/schema";

export type ChildSummary = {
  id: string;
  name: string;
  admissionNumber: string;
  classLabel: string;
  classId: string | null;
};

export type ReportSubject = {
  subjectId: string;
  name: string;
  weightedScore: number | null;
  grade: string | null;
  points: number | null;
};

export type ReportTerm = {
  id: string;
  termId: string;
  termNumber: number;
  total: number | null;
  average: number | null;
  classPosition: number | null;
  formPosition: number | null;
  division: string | null;
  subjects: ReportSubject[];
};

export type StudentReport = {
  studentId: string;
  name: string;
  admissionNumber: string;
  classLabel: string;
  classId: string | null;
  terms: ReportTerm[];
};

function fullName(s: { firstName: string; middleName?: string | null; lastName: string }) {
  return `${s.firstName} ${s.middleName ?? ""} ${s.lastName}`.replace(/\s+/g, " ").trim();
}

function classLabelOf(form: number | null | undefined, stream: string | null | undefined) {
  if (!form) return "No class";
  return `Form ${form}${stream ? ` ${stream}` : ""}`;
}

export async function getParentChildren(profileId: string): Promise<ChildSummary[]> {
  const guardianRows = await db.select().from(guardians).where(eq(guardians.profileId, profileId)).limit(1);
  const guardian = guardianRows[0];
  if (!guardian) return [];

  const links = await db.select().from(studentGuardians).where(eq(studentGuardians.guardianId, guardian.id));
  const studentIds = Array.from(new Set(links.map((l) => l.studentId)));
  if (studentIds.length === 0) return [];

  const studentRows = await db.select().from(students).where(inArray(students.id, studentIds));
  const classIds = Array.from(new Set(studentRows.map((s) => s.classId).filter((id): id is string => Boolean(id))));
  const classRows = classIds.length ? await db.select().from(classes).where(inArray(classes.id, classIds)) : [];
  const clsById = new Map(classRows.map((c) => [c.id, c]));

  return studentRows
    .sort((a, b) => a.admissionNumber.localeCompare(b.admissionNumber))
    .map((s) => {
      const cls = s.classId ? clsById.get(s.classId) : undefined;
      return {
        id: s.id,
        name: fullName(s),
        admissionNumber: s.admissionNumber,
        classLabel: classLabelOf(cls?.form, cls?.stream),
        classId: s.classId ?? null,
      };
    });
}

export async function getStudentByProfileId(profileId: string): Promise<ChildSummary | null> {
  const rows = await db.select().from(students).where(eq(students.profileId, profileId)).limit(1);
  const s = rows[0];
  if (!s) return null;
  let cls: { form: number; stream: string | null } | undefined;
  if (s.classId) {
    const classRows = await db.select().from(classes).where(eq(classes.id, s.classId)).limit(1);
    cls = classRows[0];
  }
  return {
    id: s.id,
    name: fullName(s),
    admissionNumber: s.admissionNumber,
    classLabel: classLabelOf(cls?.form, cls?.stream),
    classId: s.classId ?? null,
  };
}

export async function getStudentReport(studentId: string): Promise<StudentReport | null> {
  const studentRows = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
  const s = studentRows[0];
  if (!s) return null;

  let cls: { form: number; stream: string | null } | undefined;
  if (s.classId) {
    const classRows = await db.select().from(classes).where(eq(classes.id, s.classId)).limit(1);
    cls = classRows[0];
  }

  const base: StudentReport = {
    studentId: s.id,
    name: fullName(s),
    admissionNumber: s.admissionNumber,
    classLabel: classLabelOf(cls?.form, cls?.stream),
    classId: s.classId ?? null,
    terms: [],
  };

  if (!s.classId) return base;

  const releases = await db
    .select()
    .from(resultReleases)
    .where(and(eq(resultReleases.classId, s.classId), eq(resultReleases.status, "published")));
  const publishedTermIds = Array.from(new Set(releases.map((r) => r.termId)));
  if (publishedTermIds.length === 0) return base;

  const allTermResults = await db
    .select()
    .from(termResults)
    .where(and(eq(termResults.studentId, studentId), inArray(termResults.termId, publishedTermIds)));
  if (allTermResults.length === 0) return base;

  const termIds = Array.from(new Set(allTermResults.map((r) => r.termId)));
  const [termRows, rawSubjectResults, subjectRows] = await Promise.all([
    db.select().from(terms).where(inArray(terms.id, termIds)),
    db.select().from(subjectResults).where(and(eq(subjectResults.studentId, studentId), inArray(subjectResults.termId, termIds))),
    db.select().from(subjects),
  ]);
  const termNumberById = new Map(termRows.map((t) => [t.id, t.number]));
  const subjectNameById = new Map(subjectRows.map((sub) => [sub.id, sub.nameEn]));

  const reportTerms: ReportTerm[] = allTermResults
    .map((tr) => ({
      id: tr.id,
      termId: tr.termId,
      termNumber: termNumberById.get(tr.termId) ?? 0,
      total: tr.total,
      average: tr.average,
      classPosition: tr.classPosition,
      formPosition: tr.formPosition,
      division: tr.division,
      subjects: rawSubjectResults
        .filter((sr) => sr.termId === tr.termId)
        .map((sr) => ({
          subjectId: sr.subjectId,
          name: subjectNameById.get(sr.subjectId) ?? "Subject",
          weightedScore: sr.weightedScore,
          grade: sr.grade,
          points: sr.points,
        }))
        .sort((a, b) => (b.weightedScore ?? 0) - (a.weightedScore ?? 0)),
    }))
    .sort((a, b) => a.termNumber - b.termNumber);

  return { ...base, terms: reportTerms };
}

export async function getLatestResultsForChildren(children: ChildSummary[]) {
  const out = new Map<string, ReportTerm | null>();
  for (const child of children) {
    try {
      const report = await getStudentReport(child.id);
      const termsList = report?.terms ?? [];
      out.set(child.id, termsList.length ? termsList[termsList.length - 1] : null);
    } catch {
      out.set(child.id, null);
    }
  }
  return out;
}

export async function getClassSize(classId: string | null): Promise<number | null> {
  if (!classId) return null;
  const rows = await db.select({ id: students.id }).from(students).where(and(eq(students.classId, classId), eq(students.status, "active")));
  return rows.length;
}
