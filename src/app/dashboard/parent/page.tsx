import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { getLatestResultsForChildren, getParentChildren, type ChildSummary, type ReportTerm } from "@/lib/reports";
import { DashboardShell } from "@/components/DashboardShell";
import { EmptyState, GradePill, SectionCard, StatCard } from "@/components/DashboardKit";
import { ArrowRight, BarChart3, Megaphone, TrendingUp, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ParentDashboard() {
  const session = await getSession();
  if (!session || session.role !== "parent") redirect("/login");

  let name = "Parent";
  try {
    const profileRows = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
    name = profileRows[0]?.fullName ?? name;
  } catch {}

  let children: ChildSummary[] = [];
  let latestByChild = new Map<string, ReportTerm | null>();
  try {
    children = await getParentChildren(session.userId);
    latestByChild = await getLatestResultsForChildren(children);
  } catch (err) {
    console.error("parent dashboard load error", err);
  }

  const rows = children.map((child) => ({ ...child, latest: latestByChild.get(child.id) ?? null }));
  const publishedCount = rows.filter((r) => r.latest !== null).length;
  const averages = rows.map((r) => r.latest?.average).filter((v): v is number => v !== null && v !== undefined);
  const avgOfChildren = averages.length ? Math.round(averages.reduce((a, b) => a + b, 0) / averages.length) : null;
  const bestPosition = rows
    .map((r) => r.latest?.classPosition)
    .filter((v): v is number => v !== null && v !== undefined)
    .sort((a, b) => a - b)[0];

  const firstName = name.split(" ")[0] || name;

  return (
    <DashboardShell
      role="parent"
      name={name}
      active="overview"
      title={`Welcome, ${firstName}`}
      subtitle="Follow your child's academic progress. Published results, subject scores and rankings appear here as soon as the school releases them."
      headerRight={
        <Link href="/announcements" className="btn btn-ghost min-h-11 px-4 py-2.5 text-sm">
          <Megaphone size={16} /> Announcements
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Linked children"
          value={children.length}
          hint={children.length > 0 ? children.map((c) => c.name.split(" ")[0]).join(", ") : "No student linked yet"}
          icon={<Users size={19} />}
        />
        <StatCard
          label="Published reports"
          value={publishedCount}
          hint={`${publishedCount} of ${children.length} child${children.length === 1 ? "" : "ren"} have visible results`}
          icon={<BarChart3 size={19} />}
        />
        <StatCard
          label="Latest average"
          value={avgOfChildren !== null ? `${avgOfChildren}%` : "—"}
          hint={averages.length > 0 ? "Across visible published terms" : "Appears when results are published"}
          icon={<TrendingUp size={19} />}
        />
        <StatCard
          label="Best class position"
          value={bestPosition ? `#${bestPosition}` : "—"}
          hint={bestPosition ? "Latest published term" : "Appears when results are published"}
          icon={<BarChart3 size={19} />}
        />
      </div>

      <div className="mt-5">
        <SectionCard
          title="Your children"
          description="Open a child's progress report to see subject scores, averages, trends and rankings."
        >
          {rows.length === 0 ? (
            <EmptyState
              title="No child is linked to your account yet"
              note="Ask the school office to link your parent account to your child using their full name and admission number. Once linked, results and progress appear here."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {rows.map((child) => {
                const latest = child.latest;
                const grade = latest?.average !== null && latest?.average !== undefined ? (latest.average >= 75 ? "A" : latest.average >= 65 ? "B" : latest.average >= 45 ? "C" : latest.average >= 30 ? "D" : "F") : null;
                return (
                  <article key={child.id} className="dash-subcard flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-sm font-extrabold text-primary-text">
                        {child.name.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-display text-base font-bold tracking-[-0.01em] text-text">{child.name}</h3>
                        <p className="tabular mt-0.5 text-xs text-muted">
                          {child.admissionNumber} · {child.classLabel}
                        </p>
                      </div>
                      {latest ? <GradePill grade={grade} /> : <span className="pill pill-muted">No results yet</span>}
                    </div>

                    {latest ? (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-surface px-2 py-2.5">
                          <p className="tabular font-display text-xl font-extrabold text-text">
                            {latest.average !== null ? `${latest.average}%` : "—"}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Average</p>
                        </div>
                        <div className="rounded-xl bg-surface px-2 py-2.5">
                          <p className="tabular font-display text-xl font-extrabold text-text">
                            {latest.classPosition ? `#${latest.classPosition}` : "—"}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Class pos.</p>
                        </div>
                        <div className="rounded-xl bg-surface px-2 py-2.5">
                          <p className="truncate font-display text-[15px] font-extrabold leading-7 text-text">
                            {latest.division ?? "—"}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Division</p>
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border px-3 py-3 text-xs leading-relaxed text-muted">
                        No results are published for this child yet. Published reports will appear here.
                      </p>
                    )}

                    <Link
                      href={`/results?child=${child.id}`}
                      className="btn btn-primary mt-auto min-h-11 w-full px-4 py-2.5 text-sm"
                    >
                      View progress report <ArrowRight size={15} />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </DashboardShell>
  );
}
