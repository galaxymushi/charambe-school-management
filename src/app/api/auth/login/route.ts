import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { verifyPassword, createSessionToken, setSessionCookie } from "@/lib/auth/session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { username, password, remember } = body ?? {};
    if (!username || !password) {
      return NextResponse.json({ error: "Missing credentials" }, { status: 400 });
    }
    const rows = await db.select().from(profiles).where(eq(profiles.username, username)).limit(1);
    const profile = rows[0];
    if (!profile) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }
    const ok = await verifyPassword(password, profile.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }
    const token = createSessionToken({ userId: profile.id, role: profile.role });
    await setSessionCookie(token, remember !== false);
    const redirectMap: Record<string, string> = {
      headmaster: "/dashboard/headmaster",
      office: "/dashboard/office",
      teacher: "/dashboard/teacher",
      student: "/dashboard/student",
      parent: "/dashboard/parent",
    };
    return NextResponse.json({ redirect: redirectMap[profile.role] ?? "/dashboard" });
  } catch (err) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}