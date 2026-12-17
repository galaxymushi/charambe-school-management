import { SiteHeader } from "@/components/SiteHeader";
import { BottomNav } from "@/components/BottomNav";
import { AnnouncementForm } from "@/components/AnnouncementForm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/db";
import { announcements, profiles } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const session = await getSession();
  let name: string | undefined;
  if (session) {
    try {
      const p = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
      name = p[0]?.fullName;
    } catch {}
  }
  const anns = await (async () => {
    try {
      return await db.select().from(announcements).orderBy(desc(announcements.createdAt)).limit(20);
    } catch {
      return [];
    }
  })();
  const canPost = session && (session.role === "headmaster" || session.role === "office");
  return (
    <>
      <SiteHeader session={session ? { role: session.role, name } : null} />
      <main className="mx-auto max-w-[1200px] px-4 py-6 pb-20">
        <h1 className="font-display mb-4 text-2xl font-semibold">Announcements</h1>
        {canPost && <AnnouncementForm />}
        {anns.length === 0 && <p className="text-muted">No announcements yet.</p>}
        <div className="space-y-3">
          {anns.map((a) => (
            <article key={a.id} className="card p-5">
              <h3 className="font-display font-semibold">{a.titleEn}</h3>
              <p className="mt-1 text-sm text-muted">{a.bodyEn}</p>
              <p className="mt-2 text-xs text-muted">{new Date(a.createdAt).toLocaleDateString()}</p>
            </article>
          ))}
        </div>
      </main>
      {session && <BottomNav items={[{ href: `/dashboard/${session.role}`, label: "Home", icon: "home" }, { href: "/announcements", label: "News", icon: "news" }]} />}
    </>
  );
}