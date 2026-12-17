import { SiteHeader } from "@/components/SiteHeader";
import { BottomNav } from "@/components/BottomNav";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function OfficeDashboard() {
  const session = await getSession();
  if (!session || session.role !== "office") redirect("/login");
  let name = "Office";
  try {
    const profileRows = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
    name = profileRows[0]?.fullName ?? name;
  } catch {}
  return (
    <>
      <SiteHeader session={{ role: session.role, name }} />
      <main className="mx-auto max-w-[1200px] px-4 py-6 pb-20 sm:pb-6">
        <h1 className="mb-4 text-2xl font-bold text-primary">Office dashboard</h1>
        <p className="text-muted">Manage students, parent phones, announcements, payments.</p>
      </main>
      <BottomNav items={[{ href: "/dashboard/office", label: "Home", icon: "home" }, { href: "/announcements", label: "News", icon: "news" }]} />
    </>
  );
}