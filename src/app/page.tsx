import { SiteHeader } from "@/components/SiteHeader";
import { Landing } from "@/components/Landing";
import { getSession } from "@/lib/auth/session";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function getAnnouncements() {
  try {
    return await db.select().from(announcements).where(eq(announcements.isPublic, true)).orderBy(desc(announcements.createdAt)).limit(6);
  } catch {
    return [];
  }
}

export default async function Home() {
  const session = await getSession();
  const anns = await getAnnouncements();
  return (
    <>
      <SiteHeader
        landing
        session={session ? { role: session.role, name: session.role === "headmaster" ? "Dashboard" : undefined } : null}
      />
      <Landing
        anns={anns.map((a) => ({
          id: a.id,
          titleEn: a.titleEn,
          titleSw: a.titleSw,
          bodyEn: a.bodyEn,
          bodySw: a.bodySw,
          createdAt: a.createdAt,
        }))}
      />
    </>
  );
}
