import { NextResponse } from "next/server";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { getSession } from "@/lib/auth/session";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "headmaster" && session.role !== "office") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { titleEn, titleSw, bodyEn, bodySw, audience, isPublic } = body ?? {};
    if (!titleEn || !bodyEn) {
      return NextResponse.json({ error: "Title and body are required" }, { status: 400 });
    }
    const allowed = ["everyone", "parents", "students", "teachers"];
    const aud = allowed.includes(audience) ? audience : "everyone";
    const rows = await db
      .insert(announcements)
      .values({
        titleEn,
        titleSw: titleSw || titleEn,
        bodyEn,
        bodySw: bodySw || bodyEn,
        audience: aud,
        isPublic: !!isPublic,
        publishFrom: new Date(),
        createdBy: session.userId,
      })
      .returning();
    return NextResponse.json({ ok: true, announcement: rows[0] });
  } catch (err) {
    console.error("announcement error", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}