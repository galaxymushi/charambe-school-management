import Link from "next/link";
import { redirect } from "next/navigation";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  classes,
  examTypes,
  exams,
  marks,
  profiles,
  students,
  subjects,
  teachers,
  teachingAssignments,
  terms,
} from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { gradeFor } from "@/lib/grading";
import { DashboardShell } from "@/components/DashboardShell";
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
  BookOpen,
  CheckCircle2,
  ClipboardList,
  TrendingUp,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

function entered(m: { score: number | null; isAbsent: boolean }) {
  return m.isAbsent || (m.score !== null && m.score !== undefined);
}

export default async function TeacherDashboard() {
  const session = await getSession();
  if (!session || session.role !== "teacher") redirect("/login");

  let name = "Teacher";
  try {
    const profileRows = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
    name = profileRows[0]?.fullName ?? name;
  } catch {}

  let assignmentPairs: { classId: string; subjectId: string }[] = [];
  let classRows: (typeof classes.$inferSelect)[] = [];
  let subjectRows: (typeof subjects.$inferSelect)[] = [];
  let examTypeRows: (typeof examTypes.$inferSelect)[] = [];
  let termRows: (typeof terms.$inferSelect)[] = [];
  let studentRows: (typeof students.$inferSelect)[] = [];
  let teacherExamRows: (typeof exams.$inferSelect)[] = [];
  let markRows: (typeof marks.$inferSelect)[] = [];

  try {
    const teacherRows = await db.select().from(teachers).where(eq(teachers.profileId, session.userId)).limit(1);
    const teacher = teacherRows[0];
    const [tRows, cAll, sAll, etRows] = await Promise.all([
      db.select().from(terms),
      db.select().from(classes),
      db.select().from(subjects),
      db.select().from(examTypes),
    ]);
    termRows = tRows;
    examTypeRows = etRows;

    if (teacher) {
      const assigns = await db.select().from(teachingAssignments).where(eq(teachingAssignments.teacherId, teacher.id));
      const seenPair = new Set<string>();
      assignmentPairs = assigns
        .map((a) => ({ classId: a.classId, subjectId: a.subjectId }))
        .filter((p) => {
          const key = `${p.classId}:${p.subjectId}`;
          if (seenPair.has(key)) return false;
          seenPair.add(key);
          return true;
        });
      const classIds = Array.from(new Set(assignmentPairs.map((p) => p.classId)));
      const subjectIds = Array.from(new Set(assignmentPairs.map((p) => p.subjectId)));
      classRows = cAll.filter((c) => classIds.includes(c.id));
      subjectRows = sAll.filter((s) => subjectIds.includes(s.id));

      if (classIds.length && subjectIds.length) {
        const [studentRowsRaw, examRowsRaw] = await Promise.all([
          db.select().from(students).where(inArray(students.classId, classIds)),
          db.select().from(exams).where(inArray(exams.classId, classIds)),
        ]);
        studentRows = studentRowsRaw.filter((s) => s.status === "active");
        const pairSet = new Set(assignmentPairs.map((p) => `${p.classId}:${p.subjectId}`));
        teacherExamRows = examRowsRaw.filter((e) => pairSet.has(`${e.classId}:${e.subjectId}`));
        const examIds = teacherExamRows.map((e) => e.id);
        markRows = examIds.length ? await db.select().from(marks).where(inArray(marks.examId, examIds)) : [];
      }
    }
  } catch (err) {
    console.error("teacher dashboard load error", err);
  }

  const currentTerm = termRows.find((t) => t.status === "open") ?? termRows[0];
  const classById = new Map(classRows.map((c) => [c.id, c]));
  const subjectById = new Map(subjectRows.map((s) => [s.id, s]));
  const examTypeById = new Map(examTypeRows.map((e) => [e.id, e]));
  const examById = new Map(teacherExamRows.map((e) => [e.id, e]));
  const studentsByClass = new Map<string, number>();
  for (const s of studentRows) {
    if (s.classId) studentsByClass.set(s.classId, (studentsByClass.get(s.classId) ?? 0) + 1);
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

  const submittedExams = teacherExamRows.filter((e) => e.status === "submitted");
  const distribution = emptyDistribution();
  let scoredCount = 0;
  let scorePercentSum = 0;
  let passCount = 0;
  const subjectScores = new Map<string, { sum: number; count: number }>();
  const studentScores = new Map<string, { sum: number; count: number }>();

  for (const m of markRows) {
    const exam = examById.get(m.examId);
    if (!exam || exam.status !== "submitted") continue;
    if (m.isAbsent || m.score === null || m.score === undefined) continue;
    const pct = exam.maxMarks > 0 ? (m.score / exam.maxMarks) * 100 : m.score;
    const g = gradeFor(pct);
    if (!g) continue;
    distribution[g.grade as GradeKey] = (distribution[g.grade as GradeKey] ?? 0) + 1;
    scoredCount += 1;
    scorePercentSum += pct;
    if (g.grade !== "F") passCount += 1;
    const subj = subjectScores.get(exam.subjectId) ?? { sum: 0, count: 0 };
    subj.sum += pct;
    subj.count += 1;
    subjectScores.set(exam.subjectId, subj);
    const stud = studentScores.get(m.studentId) ?? { sum: 0, count: 0 };
    stud.sum += pct;
    stud.count += 1;
    studentScores.set(m.studentId, stud);
  }

  const avgScore = scoredCount > 0 ? Math.round(scorePercentSum / scoredCount) : null;
  const passRate = scoredCount > 0 ? Math.round((passCount / scoredCount) * 100) : null;

  const subjectBars = Array.from(subjectScores.entries())
    .map(([subjectId, v]) => ({
      label: subjectLabel(subjectId),
      value: v.count ? v.sum / v.count : 0,
      count: v.count,
    }))
    .sort((a, b) => b.value - a.value);

  const studentNameById = new Map(studentRows.map((s) => [s.id, `${s.firstName} ${s.lastName}`.trim()]));
  const studentClassById = new Map(studentRows.map((s) => [s.id, s.classId ?? ""]));
  const topStudents = Array.from(studentScores.entries())
    .map(([studentId, v]) => ({
      id: studentId,
      name: studentNameById.get(studentId) ?? "Student",
      classLabel: classLabel(studentClassById.get(studentId) ?? ""),
      avg: v.count ? v.sum / v.count : 0,
      grade: gradeFor(v.count ? v.sum / v.count : 0)?.grade ?? null,
    }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 5);

  const assignmentCards = assignmentPairs.map((pair) => {
    const pairExams = teacherExamRows
      .filter((e) => e.classId === pair.classId && e.subjectId === pair.subjectId)
      .sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime());
    const latest = pairExams[0];
    const classSize = studentsByClass.get(pair.classId) ?? 0;
    const latestMarks = latest ? marksByExam.get(latest.id) ?? [] : [];
    const enteredCount = latestMarks.filter(entered).length;
    const progress = classSize ? Math.round((enteredCount / classSize) * 100) : 0;
    const scored = latest
      ? latestMarks.filter((m) => !m.isAbsent && m.score !== null && m.score !== undefined)
      : [];
    const avg = scored.length && latest
      ? Math.round(scored.reduce((acc, m) => acc + ((m.score ?? 0) / latest.maxMarks) * 100, 0) / scored.length)
      : null;
    const href = latest
      ? `/marks?termId=${latest.termId}&classId=${latest.classId}&subjectId=${latest.subjectId}&examTypeId=${latest.examTypeId}&seq=${latest.sequenceNumber}`
      : `/marks?classId=${pair.classId}&subjectId=${pair.subjectId}`;
    return { pair, latest, classSize, enteredCount, progress, avg, href };
  });

  const recentExams = teacherExamRows
    .slice()
    .sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime())
    .slice(0, 6);

  const totalStudents = studentRows.length;
  const totalPairs = assignmentPairs.length;
  const firstName = name.split(" ")[0] || name;
  const openExams = teacherExamRows.filter((e) => e.status !== "submitted").length;

  return (
    <DashboardShell
      role="teacher"
      name={name}
      active="overview"
      title={`Welcome back, ${firstName}`}
      subtitle={`${currentTerm ? `Term ${currentTerm.number}` : "Current term"} marking overview. Track entry progress, spot performance trends and finish your mark sheets.`}
      headerRight={
        <Link href="/marks" className="btn btn-primary min-h-11 px-4 py-2.5 text-sm">
          <ClipboardList size={16} /> Enter marks
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="My students"
          value={totalStudents}
          hint={`${classRows.length} class${classRows.length === 1 ? "" : "es"} · ${totalPairs} subject assignment${totalPairs === 1 ? "" : "s"}`}
          icon={<Users size={19} />}
        />
        <StatCard
          label="Exams submitted"
          value={`${submittedExams.length}/${teacherExamRows.length}`}
          hint={openExams > 0 ? `${openExams} mark sheet${openExams === 1 ? "" : "s"} still open` : "All mark sheets are submitted"}
          icon={<CheckCircle2 size={19} />}
        />
        <StatCard
          label="Average score"
          value={avgScore !== null ? `${avgScore}%` : "—"}
          hint={scoredCount > 0 ? `From ${scoredCount} submitted score${scoredCount === 1 ? "" : "s"}` : "Submit marks to see class averages"}
          icon={<TrendingUp size={19} />}
        />
        <StatCard
          label="Pass rate"
          value={passRate !== null ? `${passRate}%` : "—"}
          hint={scoredCount > 0 ? "Students at grade D or better" : "Calculated from submitted marks"}
          icon={<BookOpen size={19} />}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <SectionCard
          title="Your marking load"
          description="Assigned class and subject pairs, with the latest exam status."
          action={
            <span className="pill pill-muted">
              {totalPairs} assignment{totalPairs === 1 ? "" : "s"}
            </span>
          }
        >
          {assignmentCards.length === 0 ? (
            <EmptyState
              title="No classes assigned yet"
              note="The school office has not assigned a class or subject to your account. Contact the office to start marking."
            />
          ) : (
            <div className="space-y-3">
              {assignmentCards.map(({ pair, latest, classSize, enteredCount, progress, avg, href }) => (
                <div key={`${pair.classId}:${pair.subjectId}`} className="dash-subcard p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold tracking-[-0.01em] text-text">{subjectLabel(pair.subjectId)}</h3>
                        <span className="pill pill-muted">{classLabel(pair.classId)}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {latest
                          ? `${examTypeLabel(latest.examTypeId)} ${latest.sequenceNumber} · ${latest.status === "submitted" ? "Submitted" : "Draft"}`
                          : "No exam created yet. Open the mark sheet to start."}
                        {avg !== null ? ` · Average ${avg}%` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {latest && <StatusPill status={latest.status} />}
                      <Link href={href} className="btn btn-primary min-h-10 px-3.5 py-2 text-xs">
                        {latest?.status === "submitted" ? "View marks" : "Open mark sheet"}
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="dash-progress flex-1">
                      <span style={{ width: `${progress}%` }} />
                    </div>
                    <span className="tabular shrink-0 text-[11px] font-semibold text-muted">
                      {enteredCount}/{classSize} entered
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Grade distribution"
          description="Submitted marks across your classes, grouped by NECTA grade bands."
        >
          {scoredCount === 0 ? (
            <EmptyState title="No submitted marks yet" note="Grade bars appear here after you submit a mark sheet." />
          ) : (
            <>
              <GradeDistribution counts={distribution} total={scoredCount} />
              {passRate !== null && (
                <div className="mt-5 flex items-center justify-between rounded-2xl bg-highlight/70 px-4 py-3 text-sm">
                  <span className="text-muted">Pass rate (D and above)</span>
                  <span className="tabular font-display text-lg font-extrabold text-primary">{passRate}%</span>
                </div>
              )}
            </>
          )}
        </SectionCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <SectionCard
          title="Recent assessments"
          description="The latest mark sheets you worked on."
          action={
            <Link href="/marks" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              Open mark entry <ArrowRight size={13} />
            </Link>
          }
        >
          {recentExams.length === 0 ? (
            <EmptyState title="No exams yet" note="Choose a class and exam in Mark entry to create your first mark sheet." />
          ) : (
            <div className="-mx-5 -mb-5 overflow-x-auto sm:-mx-6 sm:-mb-6">
              <table className="dash-table w-full min-w-[620px] text-sm">
                <thead>
                  <tr>
                    <th>Assessment</th>
                    <th>Class</th>
                    <th>Status</th>
                    <th>Entered</th>
                    <th>Average</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {recentExams.map((e) => {
                    const classSize = studentsByClass.get(e.classId) ?? 0;
                    const examMarks = marksByExam.get(e.id) ?? [];
                    const done = examMarks.filter(entered).length;
                    const scored = examMarks.filter((m) => !m.isAbsent && m.score !== null && m.score !== undefined);
                    const avg = scored.length
                      ? Math.round(scored.reduce((acc, m) => acc + ((m.score ?? 0) / e.maxMarks) * 100, 0) / scored.length)
                      : null;
                    const href = `/marks?termId=${e.termId}&classId=${e.classId}&subjectId=${e.subjectId}&examTypeId=${e.examTypeId}&seq=${e.sequenceNumber}`;
                    return (
                      <tr key={e.id}>
                        <td>
                          <div className="font-semibold text-text">
                            {subjectLabel(e.subjectId)} · {examTypeLabel(e.examTypeId)} {e.sequenceNumber}
                          </div>
                          <div className="mt-0.5 text-[11px] text-muted">{classLabel(e.classId)}</div>
                        </td>
                        <td className="whitespace-nowrap text-muted">{classLabel(e.classId)}</td>
                        <td>
                          <StatusPill status={e.status} />
                        </td>
                        <td className="tabular whitespace-nowrap text-muted">
                          {done}/{classSize}
                        </td>
                        <td className="tabular whitespace-nowrap font-semibold text-text">{avg !== null ? `${avg}%` : "—"}</td>
                        <td className="text-right">
                          <Link href={href} aria-label={`Open ${subjectLabel(e.subjectId)} mark sheet`} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:bg-highlight hover:text-primary">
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

        <div className="grid gap-5">
          <SectionCard title="Average by subject" description="Submitted marks, normalised to 100.">
            <SubjectBars items={subjectBars} emptyLabel="No submitted marks yet" />
          </SectionCard>

          <SectionCard title="Top performers" description="Highest averages across your submitted exams.">
            {topStudents.length === 0 ? (
              <EmptyState title="No ranking yet" note="Submit at least one exam to see top students." />
            ) : (
              <ol className="space-y-2.5">
                {topStudents.map((st, i) => (
                  <li key={st.id} className="flex items-center gap-3 rounded-2xl px-1 py-1.5">
                    <span className="tabular inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-highlight text-xs font-extrabold text-primary">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text">{st.name}</p>
                      <p className="text-[11px] text-muted">{st.classLabel}</p>
                    </div>
                    <span className="tabular text-sm font-extrabold text-text">{Math.round(st.avg)}%</span>
                    <GradePill grade={st.grade} />
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </div>
      </div>
    </DashboardShell>
  );
}
