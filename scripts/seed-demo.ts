import "dotenv/config";
import { eq, and } from "drizzle-orm";
import { db } from "../src/db";
import { academicYears, classes, subjects, profiles, teachers, teachingAssignments, students } from "../src/db/schema";

async function main() {
  const ay = (await db.select().from(academicYears).where(eq(academicYears.isCurrent, true)).limit(1))[0];
  if (!ay) throw new Error("No current academic year. Run seed first.");

  const cls = (await db.select().from(classes).where(and(eq(classes.academicYearId, ay.id), eq(classes.form, 2))).limit(1))[0];
  if (!cls) throw new Error("No Form 2 class.");
  const math = (await db.select().from(subjects).where(eq(subjects.code, "MATH")).limit(1))[0];
  const eng = (await db.select().from(subjects).where(eq(subjects.code, "ENG")).limit(1))[0];

  const tprofile = (await db.select().from(profiles).where(eq(profiles.username, "teacher1")).limit(1))[0];
  let teacher = (await db.select().from(teachers).where(eq(teachers.profileId, tprofile.id)).limit(1))[0];
  if (!teacher) {
    teacher = (await db.insert(teachers).values({ profileId: tprofile.id, staffNumber: "T001", fullName: tprofile.fullName, phone: "+255700000001" }).returning())[0];
  }

  for (const subj of [math, eng]) {
    if (!subj) continue;
    const existing = await db
      .select()
      .from(teachingAssignments)
      .where(and(eq(teachingAssignments.teacherId, teacher.id), eq(teachingAssignments.classId, cls.id), eq(teachingAssignments.subjectId, subj.id)))
      .limit(1);
    if (!existing.length) {
      await db.insert(teachingAssignments).values({ teacherId: teacher.id, classId: cls.id, subjectId: subj.id, academicYearId: ay.id });
    }
  }

  const demo = [
    ["SM-2026-001", "Juma", "Ali"],
    ["SM-2026-002", "Asha", "Mwangi"],
    ["SM-2026-003", "Baraka", "John"],
    ["SM-2026-004", "Neema", "Peter"],
    ["SM-2026-005", "Hassan", "Omar"],
    ["SM-2026-006", "Zainabu", "Salum"],
  ];
  for (const [adm, first, last] of demo) {
    const existing = await db.select().from(students).where(eq(students.admissionNumber, adm)).limit(1);
    if (!existing.length) {
      await db.insert(students).values({ admissionNumber: adm, firstName: first, lastName: last, classId: cls.id, status: "active" });
    }
  }
  console.log("Demo data ready. Class:", cls.id, "Teacher:", teacher.fullName);
  console.log("Students:", demo.map((d) => `${d[1]} ${d[2]} (${d[0]})`).join(", "));
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });