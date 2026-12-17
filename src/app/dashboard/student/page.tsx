import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import {
  getClassSize,
  getStudentByProfileId,
  getStudentReport,
  type StudentReport,
} from "@/lib/reports";
import { DashboardShell } from "@/components/DashboardShell";
import { EmptyState, GradePill, SectionCard, StatCard, SubjectBars } from "@/components/DashboardKit";
import { ArrowRight, BarChart3, ClipboardList, TrendingUp, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentDashboard() {
  const session = await getSession();
  if (!session || session.role !== "student") redirect("/login");

  let name = "Student";
  try {
    const profileRows = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
    name = profileRows[0]?.fullName ?? name;
  } catch {}

  let report: StudentReport | null = null;
  let classSize: number | null = null;
  try {
    const child = await getStudentByProfileId(session.userId);
    if (child) {
      const loaded = await getStudentReport(child.id);
      report = loaded;
      if (loaded) classSize = await getClassSize(loaded.classId);
    }
  } catch (err) {
    console.error("student dashboard load error", err);
  }

  const terms = report?.terms ?? [];
  const latest = terms.length ? terms[terms.length - 1] : null;
  const firstName = name.split(" ")[0] || name;
  const subjectBars = (latest?.subjects ?? [])
    .filter((s) => s.weightedScore !== null && s.weightedScore !== undefined)
    .map((s) => ({ label: s.name, value: s.weightedScore ?? 0 }));

  return (
    <DashboardShell
      role="student"
      name={name}
      active="overview"
      title={`Welcome, ${firstName}`}
      subtitle="See your published results, subject scores and position. Results appear here after the headmaster publishes them."
      headerRight={
        <Link href="/results" className="btn btn-primary min-h-11 px-4 py-2.5 text-sm">
          <BarChart3 size={16} /> View my results
        </Link>
      }
    >
      {!report ? (
        <div className="dash-card p-6">
          <EmptyState
            title="No student record linked to your account"
            note="Ask the school office to link your student account to your admission record. Your results appear here once linked."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Latest average"
              value={latest?.average !== null && latest?.average !== undefined ? `${latest.average}%` : "—"}
              hint={latest ? `Term ${latest.termNumber}` : "No results published yet"}
              icon={<TrendingUp size={19} />}
            />
            <StatCard
              label="Class position"
              value={latest?.classPosition ? `#${latest.classPosition}` : "—"}
              hint={classSize ? `Out of ${classSize} students` : "Appears with published results"}
              icon={<Users size={19} />}
            />
            <StatCard
              label="Division"
              value={latest?.division ?? "—"}
              hint={latest ? `Published Term ${latest.termNumber}` : "For Form 4 results"}
              icon={<ClipboardList size={19} />}
            />
            <StatCard
              label="Published terms"
              value={terms.length}
              hint={terms.length > 0 ? terms.map((t) => `Term ${t.termNumber}`).join(", ") : "Nothing published yet"}
              icon={<BarChart3 size={19} />}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
            <SectionCard
              title="Latest subject scores"
              description={latest ? `Term ${latest.termNumber} · ${report.classLabel}` : "Your most recent published term."}
              action={
                latest ? (
                  <Link href="/results" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    Full report <ArrowRight size={13} />
                  </Link>
                ) : undefined
              }
            >
              {latest ? (
                <div className="space-y-4">
                  <SubjectBars items={subjectBars} emptyLabel="No subject scores in this term." />
                  <div className="flex flex-wrap gap-2 border-t border-border/60 pt-4">
                    {latest.subjects.map((s) => (
                      <span key={s.subjectId} className="pill pill-muted">
                        {s.name} <GradePill grade={s.grade} />
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No results published yet"
                  note="When the school publishes results for your class, your scores and position appear here."
                />
              )}
            </SectionCard>

            <SectionCard title="School updates" description="Stay informed about what is happening at Charambe.">
              <div className="space-y-3">
                <Link href="/announcements" className="dash-subcard flex items-center gap-3 p-4 transition-colors hover:bg-highlight/60">
                  <span className="dash-icon">
                    <ClipboardList size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-text">Announcements</span>
                    <span className="block text-xs text-muted">Read notices from the school office.</span>
                  </span>
                  <ArrowRight size={15} className="text-muted" />
                </Link>
                <Link href="/results" className="dash-subcard flex items-center gap-3 p-4 transition-colors hover:bg-highlight/60">
                  <span className="dash-icon">
                    <BarChart3 size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-text">Progress report</span>
                    <span className="block text-xs text-muted">Subject scores, averages and trend by term.</span>
                  </span>
                  <ArrowRight size={15} className="text-muted" />
                </Link>
              </div>
            </SectionCard>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
