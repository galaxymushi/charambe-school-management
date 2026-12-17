import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { gradeFor } from "@/lib/grading";
import {
  getClassSize,
  getParentChildren,
  getStudentByProfileId,
  getStudentReport,
  type ChildSummary,
  type StudentReport,
} from "@/lib/reports";
import { DashboardShell } from "@/components/DashboardShell";
import {
  Donut,
  EmptyState,
  GradePill,
  SectionCard,
  StatCard,
  StatusPill,
  SubjectBars,
  TrendArea,
} from "@/components/DashboardKit";
import { BarChart3, ClipboardList, GraduationCap, TrendingUp, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "student" && session.role !== "parent") redirect("/dashboard");

  const sp = await searchParams;
  const childParam = typeof sp.child === "string" ? sp.child : undefined;

  let name = "";
  try {
    const profileRows = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
    name = profileRows[0]?.fullName ?? "";
  } catch {}

  let children: ChildSummary[] = [];
  let selected: ChildSummary | null = null;
  let report: StudentReport | null = null;
  let classSize: number | null = null;

  try {
    if (session.role === "parent") {
      children = await getParentChildren(session.userId);
      selected = children.find((c) => c.id === childParam) ?? children[0] ?? null;
    } else {
      selected = await getStudentByProfileId(session.userId);
    }
    if (selected) {
      const loaded = await getStudentReport(selected.id);
      report = loaded;
      if (loaded) classSize = await getClassSize(loaded.classId);
    }
  } catch (err) {
    console.error("results load error", err);
  }

  const terms = report?.terms ?? [];
  const latest = terms.length ? terms[terms.length - 1] : null;
  const trend = terms
    .filter((t) => t.average !== null && t.average !== undefined)
    .map((t) => ({ label: `Term ${t.termNumber}`, value: t.average ?? 0 }));
  const latestGrade = latest?.average !== null && latest?.average !== undefined ? gradeFor(latest.average) : null;
  const subjectBars = (latest?.subjects ?? [])
    .filter((s) => s.weightedScore !== null && s.weightedScore !== undefined)
    .map((s) => ({ label: s.name, value: s.weightedScore ?? 0 }));
  const bestSubject = subjectBars.length ? subjectBars.slice().sort((a, b) => b.value - a.value)[0] : null;

  const isParent = session.role === "parent";
  const title = isParent ? "Progress report" : "My results";
  const subtitle = isParent
    ? "Track your child's subject performance, averages, class position and term-by-term progress."
    : "Your published subject scores, averages, class position and progress across terms.";

  return (
    <DashboardShell role={session.role} name={name || (isParent ? "Parent" : "Student")} active="results" title={title} subtitle={subtitle}>
      {isParent && children.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Select child:</span>
          {children.map((child) => {
            const active = selected?.id === child.id;
            return (
              <Link
                key={child.id}
                href={`/results?child=${child.id}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-text"
                    : "border-border bg-surface text-muted hover:bg-highlight hover:text-text"
                }`}
              >
                {child.name}
                <span className={`text-[10px] ${active ? "opacity-80" : "opacity-70"}`}>· {child.classLabel}</span>
              </Link>
            );
          })}
        </div>
      )}

      {!selected ? (
        <div className="dash-card p-6">
          <EmptyState
            title={isParent ? "No child is linked to your account yet" : "No student record linked to your account"}
            note={
              isParent
                ? "Ask the school office to link your parent account to your child using their full name and admission number."
                : "Ask the school office to link your student account to your admission record."
            }
          />
        </div>
      ) : (
        <>
          <section className="dash-card mb-5 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-base font-extrabold text-primary-text">
                {(report?.name ?? selected.name).split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-primary">
                  {isParent ? "Selected child" : "Student"}
                </p>
                <h2 className="font-display truncate text-xl font-extrabold tracking-[-0.02em] text-text sm:text-2xl">
                  {report?.name ?? selected.name}
                </h2>
                <p className="tabular mt-0.5 text-xs text-muted">
                  {selected.admissionNumber} · {report?.classLabel ?? selected.classLabel}
                  {classSize ? ` · ${classSize} students in class` : ""}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill pill-muted">
                <ClipboardList size={13} /> {terms.length} published term{terms.length === 1 ? "" : "s"}
              </span>
              {latest && <StatusPill status="Published" />}
            </div>
          </section>

          {!report || terms.length === 0 || !latest ? (
            <div className="dash-card p-6">
              <EmptyState
                title="No results published yet"
                note={
                  isParent
                    ? "Results for this child will appear here after the headmaster publishes them for the class."
                    : "Your results will appear here after the headmaster publishes them for your class."
                }
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <StatCard
                  label="Latest average"
                  value={latest.average !== null ? `${latest.average}%` : "—"}
                  hint={`Term ${latest.termNumber}${latestGrade ? ` · Grade ${latestGrade.grade}` : ""}`}
                  icon={<TrendingUp size={19} />}
                />
                <StatCard
                  label="Class position"
                  value={latest.classPosition ? `#${latest.classPosition}` : "—"}
                  hint={classSize && latest.classPosition ? `Out of ${classSize} students` : `Term ${latest.termNumber}`}
                  icon={<Users size={19} />}
                />
                <StatCard
                  label="Division"
                  value={latest.division ?? "—"}
                  hint={latest.division ? "Based on best seven subjects" : "Division is assigned in Form 4"}
                  icon={<GraduationCap size={19} />}
                />
                <StatCard
                  label="Best subject"
                  value={bestSubject ? `${Math.round(bestSubject.value)}%` : "—"}
                  hint={bestSubject ? bestSubject.label : "No subject scores in this term"}
                  icon={<BarChart3 size={19} />}
                />
              </div>

              <div className="mt-5 grid gap-5 xl:grid-cols-12">
                <SectionCard
                  className="xl:col-span-7"
                  title="Performance trend"
                  description="Average score across published terms."
                >
                  {trend.length > 0 ? (
                    <TrendArea points={trend} />
                  ) : (
                    <EmptyState title="No average recorded" note="A trend line appears when term averages are available." />
                  )}
                </SectionCard>

                <SectionCard
                  className="xl:col-span-5"
                  title={`Term ${latest.termNumber} summary`}
                  description="Latest published result at a glance."
                >
                  <div className="flex flex-wrap items-center gap-5">
                    <Donut
                      percent={latest.average ?? 0}
                      label="Average"
                      sublabel={latestGrade ? `Grade ${latestGrade.grade}` : undefined}
                      size={142}
                    />
                    <dl className="min-w-[150px] flex-1 space-y-2.5 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted">Total score</dt>
                        <dd className="tabular font-semibold text-text">{latest.total ?? "—"}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted">Class position</dt>
                        <dd className="tabular font-semibold text-text">
                          {latest.classPosition ? `#${latest.classPosition}` : "—"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted">Form position</dt>
                        <dd className="tabular font-semibold text-text">
                          {latest.formPosition ? `#${latest.formPosition}` : "—"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted">Subjects</dt>
                        <dd className="tabular font-semibold text-text">{latest.subjects.length}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-muted">Division</dt>
                        <dd className="font-semibold text-text">{latest.division ?? "—"}</dd>
                      </div>
                    </dl>
                  </div>
                </SectionCard>

                <SectionCard
                  className="xl:col-span-5"
                  title="Subject strengths"
                  description={`Weighted scores for Term ${latest.termNumber}.`}
                >
                  <SubjectBars items={subjectBars} emptyLabel="No subject scores in this published term." />
                </SectionCard>

                <SectionCard
                  className="xl:col-span-7"
                  title="Published term results"
                  description="Every term released for this class, newest first."
                >
                  <div className="space-y-4">
                    {terms
                      .slice()
                      .reverse()
                      .map((term) => (
                        <div key={term.id} className="dash-subcard overflow-hidden">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <h3 className="font-display text-base font-bold text-text">Term {term.termNumber}</h3>
                              {term === latest && <span className="pill pill-green">Latest</span>}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="pill pill-muted">Average {term.average ?? "—"}%</span>
                              <span className="pill pill-muted">
                                {term.classPosition ? `Position #${term.classPosition}` : "Position —"}
                              </span>
                              {term.division && <span className="pill pill-gold">{term.division}</span>}
                            </div>
                          </div>
                          {term.subjects.length === 0 ? (
                            <p className="px-4 py-5 text-xs text-muted">No subject scores recorded for this term.</p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="dash-table w-full min-w-[520px] text-sm">
                                <thead>
                                  <tr>
                                    <th>Subject</th>
                                    <th>Score</th>
                                    <th>Grade</th>
                                    <th>Remark</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {term.subjects.map((s) => {
                                    const info = gradeFor(s.weightedScore);
                                    return (
                                      <tr key={s.subjectId}>
                                        <td className="font-semibold text-text">{s.name}</td>
                                        <td className="tabular whitespace-nowrap text-muted">
                                          {s.weightedScore !== null ? `${s.weightedScore}%` : "—"}
                                        </td>
                                        <td>
                                          <GradePill grade={s.grade} />
                                        </td>
                                        <td className="text-muted">{info?.remark ?? "—"}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </SectionCard>
              </div>
            </>
          )}

          {isParent && children.length > 0 && (
            <p className="mt-5 text-xs text-muted">
              Showing {children.length} linked child{children.length === 1 ? "" : "ren"} ·{" "}
              <Link href="/dashboard/parent" className="font-semibold text-primary hover:underline">
                Back to parent overview
              </Link>
            </p>
          )}
        </>
      )}
    </DashboardShell>
  );
}
