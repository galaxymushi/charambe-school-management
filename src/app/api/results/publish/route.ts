import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { resultReleases } from "@/db/schema";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "headmaster") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const rows = await db.select().from(resultReleases);
    return NextResponse.json({ releases: rows });
  } catch {
    return NextResponse.json({ releases: [] });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "headmaster") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { termId, classId, action } = body ?? {};
    if (!termId || !classId || !action) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }
    if (action === "publish") {
      const existing = await db
        .select()
        .from(resultReleases)
        .where(and(eq(resultReleases.termId, termId), eq(resultReleases.classId, classId)))
        .limit(1);
      if (existing.length) {
        await db
          .update(resultReleases)
          .set({ status: "published", publishedBy: session.userId, publishedAt: new Date() })
          .where(eq(resultReleases.id, existing[0].id));
      } else {
        await db.insert(resultReleases).values({
          termId,
          classId,
          status: "published",
          publishedBy: session.userId,
          publishedAt: new Date(),
        });
      }
      return NextResponse.json({ ok: true, status: "published" });
    }
    if (action === "unpublish") {
      await db
        .update(resultReleases)
        .set({ status: "draft", publishedBy: null, publishedAt: null })
        .where(and(eq(resultReleases.termId, termId), eq(resultReleases.classId, classId)));
      return NextResponse.json({ ok: true, status: "draft" });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("publish error", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}