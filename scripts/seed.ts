import "dotenv/config";
import { db } from "../src/db";
import { gradeBands, divisionBands, subjects, examTypes, academicYears, terms, classes, profiles } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/session";

async function main() {
  // grade bands
  await db.insert(gradeBands).values([
    { minMark: 75, maxMark: 100, grade: "A", points: 1, remarkEn: "Excellent", remarkSw: "Bora" },
    { minMark: 65, maxMark: 74, grade: "B", points: 2, remarkEn: "Very good", remarkSw: "Nzuri sana" },
    { minMark: 45, maxMark: 64, grade: "C", points: 3, remarkEn: "Good", remarkSw: "Nzuri" },
    { minMark: 30, maxMark: 44, grade: "D", points: 4, remarkEn: "Satisfactory", remarkSw: "Inatosha" },
    { minMark: 0, maxMark: 29, grade: "F", points: 5, remarkEn: "Fail", remarkSw: "Amefeli" },
  ]).onConflictDoNothing();

  await db.insert(divisionBands).values([
    { minPoints: 7, maxPoints: 17, division: "Division I" },
    { minPoints: 18, maxPoints: 21, division: "Division II" },
    { minPoints: 22, maxPoints: 25, division: "Division III" },
    { minPoints: 26, maxPoints: 33, division: "Division IV" },
    { minPoints: 34, maxPoints: 35, division: "Division 0" },
  ]).onConflictDoNothing();

  // subjects
  const subs = [
    { code: "MATH", nameEn: "Mathematics", nameSw: "Hisabati" },
    { code: "ENG", nameEn: "English", nameSw: "Kiingereza" },
    { code: "KIS", nameEn: "Kiswahili", nameSw: "Kiswahili" },
    { code: "PHY", nameEn: "Physics", nameSw: "Fizikia" },
    { code: "CHEM", nameEn: "Chemistry", nameSw: "Kemia" },
    { code: "BIO", nameEn: "Biology", nameSw: "Biolojia" },
    { code: "HIST", nameEn: "History", nameSw: "Historia" },
    { code: "GEO", nameEn: "Geography", nameSw: "Jiografia" },
  ];
  await db.insert(subjects).values(subs).onConflictDoNothing();

  // exam types
  await db.insert(examTypes).values([
    { code: "saturday_test", nameEn: "Saturday Test", nameSw: "Mtihani wa Jumamosi", weightPercent: 10 },
    { code: "midterm", nameEn: "Midterm", nameSw: "Mtihani wa Kati", weightPercent: 30 },
    { code: "terminal", nameEn: "Terminal", nameSw: "Mtihani wa Mwisho", weightPercent: 60 },
  ]).onConflictDoNothing();

  // academic year + term
  const ayRows = await db.insert(academicYears).values({ name: "2026", isCurrent: true }).returning();
  const ay = ayRows[0];
  await db.insert(terms).values({ academicYearId: ay.id, number: 1, status: "open" });

  // classes
  await db.insert(classes).values([
    { academicYearId: ay.id, form: 1, stream: "A" },
    { academicYearId: ay.id, form: 2, stream: "A" },
    { academicYearId: ay.id, form: 3, stream: "A" },
    { academicYearId: ay.id, form: 4, stream: "A" },
  ]);

  // admin user
  const hash = await hashPassword("admin123");
  await db.insert(profiles).values({
    role: "headmaster",
    fullName: "Headmaster",
    username: "admin",
    passwordHash: hash,
    language: "en",
    theme: "light",
  }).onConflictDoNothing();

  // teacher
  const thash = await hashPassword("teacher123");
  const tprofile = await db.insert(profiles).values({
    role: "teacher",
    fullName: "Teacher One",
    username: "teacher1",
    passwordHash: thash,
  }).returning();
  console.log("Seed done. Admin: admin / admin123 ; Teacher: teacher1 / teacher123");
  console.log("Academic year:", ay.id);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });