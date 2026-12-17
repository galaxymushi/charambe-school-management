import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { students, profiles } from "@/db/schema";
import { createSessionToken, hashPassword, setSessionCookie } from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body ?? {};

    if (action === "check") {
      const { fullName, admissionNumber } = body;
      if (!fullName || !admissionNumber) {
        return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      }
      const inputName = String(fullName).trim().toLowerCase().replace(/\s+/g, " ");
      const rows = await db
        .select()
        .from(students)
        .where(and(eq(students.admissionNumber, admissionNumber), isNull(students.profileId)))
        .limit(1);
      const student = rows[0];
      if (!student) {
        return NextResponse.json({ error: "No match" }, { status: 404 });
      }
      const full = `${student.firstName} ${student.middleName ?? ""} ${student.lastName}`
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
      const short = `${student.firstName} ${student.lastName}`.toLowerCase().replace(/\s+/g, " ");
      if (inputName !== full && inputName !== short) {
        return NextResponse.json({ error: "No match" }, { status: 404 });
      }
      return NextResponse.json({
        student: { id: student.id, firstName: student.firstName, lastName: student.lastName },
      });
    }

    if (action === "register") {
      const { studentId, username, password } = body;
      if (!studentId || !username || !password) {
        return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      }
      if (String(password).length < 4) {
        return NextResponse.json({ error: "Password is too short" }, { status: 400 });
      }
      // re-check the student exists and is still unclaimed
      const sRows = await db
        .select()
        .from(students)
        .where(and(eq(students.id, studentId), isNull(students.profileId)))
        .limit(1);
      if (!sRows[0]) {
        return NextResponse.json({ error: "No match" }, { status: 404 });
      }
      const existing = await db.select().from(profiles).where(eq(profiles.username, username)).limit(1);
      if (existing.length) {
        return NextResponse.json({ error: "Username already taken" }, { status: 409 });
      }
      const hash = await hashPassword(password);
      const profileRows = await db
        .insert(profiles)
        .values({ role: "student", fullName: `${sRows[0].firstName} ${sRows[0].lastName}`, username, passwordHash: hash })
        .returning();
      const profile = profileRows[0];
      await db
        .update(students)
        .set({ profileId: profile.id, registeredAt: new Date(), updatedAt: new Date() })
        .where(eq(students.id, studentId));
      const token = createSessionToken({ userId: profile.id, role: profile.role });
      await setSessionCookie(token);
      return NextResponse.json({ ok: true, redirect: "/dashboard/student" });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("register error", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}