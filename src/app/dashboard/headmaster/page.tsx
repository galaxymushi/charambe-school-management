import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  classes,
  examTypes,
  exams,
  marks,
  profiles,
  resultReleases,
  students,
  subjects,
  teachers,
  termResults,
  terms,
} from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { gradeFor } from "@/lib/grading";
import { DashboardShell } from "@/components/DashboardShell";
import { PublishPanel } from "@/components/PublishPanel";
import {
  EmptyState,
  GradeDistribution,
  GradePill,
  SectionCard,
  StatCard,
  StatusPill,
  SubjectBars,
  emptyDistribution,
  type GradeKey,
} from "@/components/DashboardKit";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  TrendingUp,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

function entered(m: { score: number | null; isAbsent: boolean }) {
  return m.isAbsent || (m.score !== null && m.score !== undefined);
}

export default async function HeadmasterDashboard() {
  const session = await getSession();
  if (!session || session.role !== "headmaster") redirect("/login");

  let name = "Headmaster";
  let studentRows: (typeof students.$inferSelect)[] = [];
  let teacherRows: (typeof teachers.$inferSelect)[] = [];
  let classRows: (typeof classes.$inferSelect)[] = [];
  let subjectRows: (typeof subjects.$inferSelect)[] = [];
  let examTypeRows: (typeof examTypes.$inferSelect)[] = [];
  let examRows: (typeof exams.$inferSelect)[] = [];
  let markRows: (typeof marks.$inferSelect)[] = [];
  let termRows: (typeof terms.$inferSelect)[] = [];
  let releaseRows: (typeof resultReleases.$inferSelect)[] = [];
  let termResultRows: (typeof termResults.$inferSelect)[] = [];

  try {
    const [
      profileRows,
      stRows,
      thRows,
      clRows,
      suRows,
      etRows,
      exRows,
      mkRows,
      tmRows,
      rlRows,
      trRows,
    ] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1),
      db.select().from(students),
      db.select().from(teachers),
      db.select().from(classes),
      db.select().from(subjects),
      db.select().from(examTypes),
      db.select().from(exams),
      db.select().from(marks),
      db.select().from(terms),
      db.select().from(resultReleases),
      db.select().from(termResults),
    ]);
    name = profileRows[0]?.fullName ?? name;
    studentRows = stRows;
    teacherRows = thRows;
    classRows = clRows;
    subjectRows = suRows;
    examTypeRows = etRows;
    examRows = exRows;
    markRows = mkRows;
    termRows = tmRows;
    releaseRows = rlRows;
    termResultRows = trRows;
  } catch (err) {
    console.error("headmaster dashboard load error", err);
  }

  const currentTerm = termRows.find((t) => t.status === "open") ?? termRows[0];
  const classById = new Map(classRows.map((c) => [c.id, c]));
  const subjectById = new Map(subjectRows.map((s) => [s.id, s]));
  const examTypeById = new Map(examTypeRows.map((e) => [e.id, e]));
  const examById = new Map(examRows.map((e) => [e.id, e]));
  const activeStudents = studentRows.filter((s) => s.status === "active");
  const activeByClass = new Map<string, number>();
  for (const s of activeStudents) {
    if (s.classId) activeByClass.set(s.classId, (activeByClass.get(s.classId) ?? 0) + 1);
  }
  const marksByExam = new Map<string, (typeof marks.$inferSelect)[]>();
  for (const m of markRows) {
    const list = marksByExam.get(m.examId) ?? [];
    list.push(m);
    marksByExam.set(m.examId, list);
  }

  const classLabel = (id: string) => {
    const c = classById.get(id);
    return c ? `Form ${c.form}${c.stream ? ` ${c.stream}` : ""}` : "Class";
  };
  const subjectLabel = (id: string) => subjectById.get(id)?.nameEn ?? "Subject";
  const examTypeLabel = (id: string) => examTypeById.get(id)?.nameEn ?? "Exam";

  const submittedExams = examRows.filter((e) => e.status === "submitted");
  const pendingExams = examRows
    .filter((e) => e.status !== "submitted")
    .sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime());
  const marksEnteredCount = markRows.filter(entered).length;

  const distribution = emptyDistribution();
  let scoredCount = 0;
  let scorePercentSum = 0;
  let passCount = 0;
  const subjectStats = new Map<string, { sum: number; count: number }>();

  for (const m of markRows) {
    const exam = examById.get(m.examId);
    if (!exam || exam.status !== "submitted") continue;
    if (m.isAbsent || m.score === null || m.score === undefined) continue;
    const pct = exam.maxMarks > 0 ? (m.score / exam.maxMarks) * 100 : m.score;
    const g = gradeFor(pct);
    if (!g) continue;
    distribution[g.grade as GradeKey] += 1;
    scoredCount += 1;
    scorePercentSum += pct;
    if (g.grade !== "F") passCount += 1;
    const subj = subjectStats.get(exam.subjectId) ?? { sum: 0, count: 0 };
    subj.sum += pct;
    subj.count += 1;
    subjectStats.set(exam.subjectId, subj);
  }

  const avgScore = scoredCount > 0 ? Math.round(scorePercentSum / scoredCount) : null;
  const passRate = scoredCount > 0 ? Math.round((passCount / scoredCount) * 100) : null;

  const subjectBars = Array.from(subjectStats.entries())
    .map(([subjectId, v]) => ({
      label: subjectLabel(subjectId),
      value: v.count ? v.sum / v.count : 0,
      count: v.count,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const publishedCount = classRows.filter((c) =>
    releaseRows.some((r) => r.classId === c.id && r.termId === currentTerm?.id && r.status === "published"),
  ).length;

  const classProgress = classRows
    .slice()
    .sort((a, b) => a.form - b.form || (a.stream ?? "").localeCompare(b.stream ?? ""))
    .map((c) => {
      const clsExams = examRows.filter((e) => e.classId === c.id);
      const clsExamIds = new Set(clsExams.map((e) => e.id));
      const clsStudents = activeByClass.get(c.id) ?? 0;
      const clsSubmitted = clsExams.filter((e) => e.status === "submitted").length;
      const clsMarks = markRows.filter((m) => clsExamIds.has(m.examId) && entered(m)).length;
      const expected = clsStudents * clsExams.length;
      const progress = expected > 0 ? Math.min(100, Math.round((clsMarks / expected) * 100)) : 0;
      const release = releaseRows.find((r) => r.classId === c.id && r.termId === currentTerm?.id);
      return {
        id: c.id,
        label: `Form ${c.form}${c.stream ? ` ${c.stream}` : ""}`,
        students: clsStudents,
        exams: clsExams.length,
        submitted: clsSubmitted,
        progress,
        releaseStatus: release?.status ?? "draft",
      };
    });

  const studentNameById = new Map(studentRows.map((s) => [s.id, `${s.firstName} ${s.lastName}`.trim()]));
  const topPerformers = termResultRows
    .filter((r) => r.average !== null && r.average !== undefined)
    .slice()
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))
    .slice(0, 5)
    .map((r) => ({
      id: r.id,
      name: studentNameById.get(r.studentId) ?? "Student",
      classLabel: classLabel(r.classId),
      average: r.average ?? 0,
      classPosition: r.classPosition,
      division: r.division,
      grade: gradeFor(r.average ?? 0)?.grade ?? null,
    }));

  const firstName = name.split(" ")[0] || name;

  return (
    <DashboardShell
      role="headmaster"
      name={name}
      active="overview"
      title={`Welcome back, ${firstName}`}
      subtitle={`School performance overview for ${currentTerm ? `Term ${currentTerm.number}` : "the current term"}. Track mark entry, spot subject trends and publish results when they are ready.`}
      headerRight={
        <Link href="/marks" className="btn btn-primary min-h-11 px-4 py-2.5 text-sm">
          <ClipboardList size={16} /> Open mark entry
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Active students"
          value={activeStudents.length}
          hint={`${classRows.length} class${classRows.length === 1 ? "" : "es"} · ${teacherRows.length} teacher${teacherRows.length === 1 ? "" : "s"}`}
          icon={<Users size={19} />}
        />
        <StatCard
          label="Exams submitted"
          value={`${submittedExams.length}/${examRows.length}`}
          hint={pendingExams.length > 0 ? `${pendingExams.length} mark sheet${pendingExams.length === 1 ? "" : "s"} awaiting submission` : "All mark sheets are submitted"}
          icon={<ClipboardList size={19} />}
        />
        <StatCard
          label="Average score"
          value={avgScore !== null ? `${avgScore}%` : "—"}
          hint={scoredCount > 0 ? `${scoredCount} submitted score${scoredCount === 1 ? "" : "s"} · pass rate ${passRate ?? 0}%` : "No submitted marks yet"}
          icon={<TrendingUp size={19} />}
        />
        <StatCard
          label="Results published"
          value={`${publishedCount}/${classRows.length}`}
          hint={currentTerm ? `Classes published for Term ${currentTerm.number}` : "Classes published this term"}
          icon={<BarChart3 size={19} />}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-7"
          title="Subject performance"
          description="Average score of submitted marks per subject, normalised to 100."
          action={
            scoredCount > 0 ? (
              <span className="pill pill-green">
                <TrendingUp size={13} /> {scoredCount} scores
              </span>
            ) : undefined
          }
        >
          <SubjectBars items={subjectBars} emptyLabel="No submitted marks yet. Submit a mark sheet to compare subjects." />
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title="Grade distribution"
          description="Submitted marks across the school by NECTA grade band."
        >
          {scoredCount === 0 ? (
            <EmptyState title="No submitted marks yet" note="Grade analytics appear after teachers submit mark sheets." />
          ) : (
            <GradeDistribution counts={distribution} total={scoredCount} />
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-7"
          title="Exam progress by class"
          description={`Mark entry completion and result release status${currentTerm ? ` for Term ${currentTerm.number}` : ""}.`}
        >
          {classProgress.length === 0 ? (
            <EmptyState title="No classes yet" note="Classes appear here once they are set up for the academic year." />
          ) : (
            <div className="space-y-4">
              {classProgress.map((c) => (
                <div key={c.id} className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex w-full items-center gap-3 sm:w-44 sm:shrink-0">
                    <span className="dash-icon h-9 w-9 rounded-xl text-xs font-extrabold">{c.label.replace("Form ", "").replace(" ", "")}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text">{c.label}</p>
                      <p className="tabular text-[11px] text-muted">
                        {c.students} students · {c.submitted}/{c.exams} exams submitted
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-1 items-center gap-3">
                    <div className="dash-progress flex-1">
                      <span style={{ width: `${c.progress}%` }} />
                    </div>
                    <span className="tabular w-10 shrink-0 text-right text-xs font-bold text-text">{c.progress}%</span>
                  </div>
                  <div className="sm:w-[88px] sm:text-right">
                    <StatusPill status={c.releaseStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title="Top performers"
          description="Highest term averages recorded so far."
        >
          {topPerformers.length === 0 ? (
            <EmptyState title="No term results yet" note="Class averages and rankings appear after mark sheets are submitted." />
          ) : (
            <ol className="space-y-2.5">
              {topPerformers.map((st, i) => (
                <li key={st.id} className="flex items-center gap-3 rounded-2xl px-1 py-1.5">
                  <span className="tabular inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-highlight text-xs font-extrabold text-primary">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-text">{st.name}</p>
                    <p className="text-[11px] text-muted">
                      {st.classLabel}
                      {st.classPosition ? ` · Position ${st.classPosition}` : ""}
                    </p>
                  </div>
                  <span className="tabular text-sm font-extrabold text-text">{st.average}%</span>
                  <GradePill grade={st.grade} />
                </li>
              ))}
            </ol>
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-7"
          title="Mark sheets awaiting submission"
          description="Draft mark sheets across the school. Open one to review or finish entry."
          action={
            pendingExams.length > 0 ? (
              <span className="pill pill-gold">{pendingExams.length} pending</span>
            ) : undefined
          }
        >
          {pendingExams.length === 0 ? (
            <EmptyState title="All mark sheets submitted" note="There are no draft mark sheets waiting for submission." />
          ) : (
            <div className="-mx-5 -mb-5 overflow-x-auto sm:-mx-6 sm:-mb-6">
              <table className="dash-table w-full min-w-[640px] text-sm">
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Class</th>
                    <th>Entered</th>
                    <th>Marks entered</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {pendingExams.slice(0, 6).map((e) => {
                    const classSize = activeByClass.get(e.classId) ?? 0;
                    const done = (marksByExam.get(e.id) ?? []).filter(entered).length;
                    const href = `/marks?termId=${e.termId}&classId=${e.classId}&subjectId=${e.subjectId}&examTypeId=${e.examTypeId}&seq=${e.sequenceNumber}`;
                    return (
                      <tr key={e.id}>
                        <td>
                          <div className="font-semibold text-text">
                            {subjectLabel(e.subjectId)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-muted">
                            {examTypeLabel(e.examTypeId)} {e.sequenceNumber}
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-muted">{classLabel(e.classId)}</td>
                        <td className="tabular whitespace-nowrap text-muted">
                          {done}/{classSize}
                        </td>
                        <td className="tabular whitespace-nowrap font-semibold text-text">{done}</td>
                        <td>
                          <StatusPill status={e.status} />
                        </td>
                        <td className="text-right">
                          <Link
                            href={href}
                            aria-label={`Open ${subjectLabel(e.subjectId)} mark sheet for ${classLabel(e.classId)}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:bg-highlight hover:text-primary"
                          >
                            <ArrowRight size={15} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <div className="xl:col-span-5">
          <PublishPanel />
        </div>
      </div>
    </DashboardShell>
  );
}
