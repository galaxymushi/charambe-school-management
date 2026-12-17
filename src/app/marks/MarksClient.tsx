"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Save,
  Search,
  Send,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { gradeFor } from "@/lib/grading";
import {
  Donut,
  EmptyState,
  GradeDistribution,
  GradePill,
  SectionCard,
  StatCard,
  StatusPill,
  emptyDistribution,
  type GradeKey,
} from "@/components/DashboardKit";

type Term = { id: string; number: number };
type Cls = { id: string; form: number; stream: string | null };
type Subj = { id: string; code: string; nameEn: string; nameSw: string };
type ExamType = { id: string; code: string; nameEn: string; nameSw: string; weightPercent: number };
type Assignment = { classId: string; subjectId: string };

type Meta = {
  terms: Term[];
  classes: Cls[];
  subjects: Subj[];
  examTypes: ExamType[];
  assignments?: Assignment[];
};

type StudentEntry = { id: string; name: string; admissionNumber: string; score: number | null; isAbsent: boolean };

type Initial = {
  termId?: string;
  classId?: string;
  subjectId?: string;
  examTypeId?: string;
  seq?: number;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0][0] ?? ""}${parts.length > 1 ? parts[parts.length - 1][0] ?? "" : ""}`.toUpperCase();
}

export function MarksClient({ initial }: { initial?: Initial }) {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [termId, setTermId] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [examTypeId, setExamTypeId] = useState("");
  const [seq, setSeq] = useState(1);
  const [exam, setExam] = useState<{ id: string; status: string; maxMarks: number } | null>(null);
  const [students, setStudents] = useState<StudentEntry[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [metaError, setMetaError] = useState("");
  const [loading, setLoading] = useState(false);
  const [maxMarks, setMaxMarks] = useState(100);
  const [busy, setBusy] = useState<"" | "save" | "submit">("");
  const [dirty, setDirty] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((d: Meta) => {
        setMeta(d);
        const init = initial ?? {};
        const terms = d.terms ?? [];
        const classes = d.classes ?? [];
        const subjects = d.subjects ?? [];
        const examTypes = d.examTypes ?? [];
        const startTerm = init.termId && terms.some((t) => t.id === init.termId) ? init.termId : terms[0]?.id ?? "";
        const startClass = init.classId && classes.some((c) => c.id === init.classId) ? init.classId : classes[0]?.id ?? "";
        const allowedSubjectIds = new Set(
          (d.assignments ?? []).filter((a) => a.classId === startClass).map((a) => a.subjectId),
        );
        const pool = allowedSubjectIds.size ? subjects.filter((s) => allowedSubjectIds.has(s.id)) : subjects;
        const startSubject =
          init.subjectId && pool.some((s) => s.id === init.subjectId) ? init.subjectId : pool[0]?.id ?? "";
        const startExamType =
          init.examTypeId && examTypes.some((e) => e.id === init.examTypeId) ? init.examTypeId : examTypes[0]?.id ?? "";
        setTermId(startTerm);
        setClassId(startClass);
        setSubjectId(startSubject);
        setExamTypeId(startExamType);
        setSeq(init.seq && init.seq >= 1 ? Math.floor(init.seq) : 1);
      })
      .catch(() => setMetaError("Could not load form options. Refresh the page to try again."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subjectOptions = useMemo(() => {
    const all = meta?.subjects ?? [];
    if (meta?.assignments?.length && classId) {
      const allowed = new Set(meta.assignments.filter((a) => a.classId === classId).map((a) => a.subjectId));
      const filtered = all.filter((s) => allowed.has(s.id));
      if (filtered.length) return filtered;
    }
    return all;
  }, [meta, classId]);

  function handleClassChange(nextClassId: string) {
    setClassId(nextClassId);
    const all = meta?.subjects ?? [];
    let pool = all;
    if (meta?.assignments?.length) {
      const allowed = new Set(meta.assignments.filter((a) => a.classId === nextClassId).map((a) => a.subjectId));
      const filtered = all.filter((s) => allowed.has(s.id));
      if (filtered.length) pool = filtered;
    }
    if (!pool.some((s) => s.id === subjectId)) setSubjectId(pool[0]?.id ?? "");
  }

  async function load() {
    if (!termId || !classId || !subjectId || !examTypeId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/marks?termId=${termId}&classId=${classId}&subjectId=${subjectId}&examTypeId=${examTypeId}&seq=${seq}`);
      const data = await res.json();
      if (res.ok) {
        setExam(data.exam);
        setStudents(data.students);
        setMaxMarks(data.exam.maxMarks);
        setStatus("");
        setDirty(false);
      } else {
        setError(data.error || "Could not load marks");
        setStudents([]);
        setExam(null);
      }
    } catch {
      setError("Could not load marks");
      setStudents([]);
      setExam(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (termId && classId && subjectId && examTypeId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termId, classId, subjectId, examTypeId, seq]);

  function updateEntry(id: string, field: "score" | "isAbsent", value: number | null | boolean) {
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
    setDirty(true);
    setStatus("");
  }

  async function saveDraft(): Promise<boolean> {
    if (!exam) return false;
    setBusy("save");
    setStatus("Saving…");
    setError("");
    const entries = students.map((s) => ({ studentId: s.id, score: s.isAbsent ? null : s.score, isAbsent: s.isAbsent }));
    try {
      const res = await fetch("/api/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save", examId: exam.id, entries }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save");
        setStatus("");
        return false;
      }
      setDirty(false);
      setStatus("Draft saved just now");
      return true;
    } catch {
      setError("Could not save");
      setStatus("");
      return false;
    } finally {
      setBusy("");
    }
  }

  async function submit() {
    if (!exam) return;
    if (students.length === 0) {
      setError("No students in this class");
      return;
    }
    const invalid = students.some(
      (s) => !s.isAbsent && (s.score === null || s.score === undefined || s.score < 0 || s.score > maxMarks),
    );
    if (invalid) {
      setError(`Every student needs a valid score between 0 and ${maxMarks}, or must be marked ABS.`);
      return;
    }
    if (!confirm(`Submit ${students.length} marks? You will not be able to edit them after submitting.`)) return;
    const ok = await saveDraft();
    if (!ok) return;
    setBusy("submit");
    setStatus("Submitting…");
    try {
      const res = await fetch("/api/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit", examId: exam.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit");
        setStatus("");
        return;
      }
      setExam({ ...exam, status: "submitted" });
      setDirty(false);
      setStatus("Submitted and locked");
      setError("");
    } catch {
      setError("Could not submit");
      setStatus("");
    } finally {
      setBusy("");
    }
  }

  const locked = exam?.status === "submitted";

  const validScore = (s: StudentEntry) => {
    if (s.isAbsent) return false;
    return s.score !== null && s.score !== undefined && Number.isFinite(s.score) && s.score >= 0 && s.score <= maxMarks;
  };
  const percentOf = (s: StudentEntry) => (maxMarks > 0 ? ((s.score ?? 0) / maxMarks) * 100 : 0);

  const enteredCount = students.filter((s) => s.isAbsent || validScore(s)).length;
  const missingCount = students.length - enteredCount;
  const scored = students.filter(validScore);
  const scoredCount = scored.length;
  const distribution = emptyDistribution();
  for (const s of scored) {
    const g = gradeFor(percentOf(s));
    if (g) distribution[g.grade as GradeKey] += 1;
  }
  const avg = scoredCount > 0 ? Math.round(scored.reduce((acc, s) => acc + percentOf(s), 0) / scoredCount) : null;
  const passCount = scored.filter((s) => {
    const g = gradeFor(percentOf(s));
    return g && g.grade !== "F";
  }).length;
  const passRate = scoredCount > 0 ? Math.round((passCount / scoredCount) * 100) : null;
  const highest = scoredCount > 0 ? Math.max(...scored.map((s) => s.score ?? 0)) : null;
  const lowest = scoredCount > 0 ? Math.min(...scored.map((s) => s.score ?? 0)) : null;
  const absentCount = students.filter((s) => s.isAbsent).length;
  const completion = students.length > 0 ? Math.round((enteredCount / students.length) * 100) : 0;

  const filteredStudents = students.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.admissionNumber.toLowerCase().includes(q);
  });
  const indexById = new Map(students.map((s, i) => [s.id, i + 1]));

  const statusText = dirty
    ? "Unsaved changes"
    : status || (locked ? "Submitted and locked" : exam ? "Ready to edit" : "");
  const selectedClass = meta?.classes.find((c) => c.id === classId);
  const selectedSubject = meta?.subjects.find((s) => s.id === subjectId);
  const selectedTerm = meta?.terms.find((t) => t.id === termId);
  const selectedExamType = meta?.examTypes.find((e) => e.id === examTypeId);

  return (
    <div>
      <SectionCard
        title="Assessment setup"
        description="Choose the class and exam to mark. Only your assigned classes and subjects appear in the lists."
        action={
          exam ? (
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={exam.status} />
              <span className="pill pill-muted">Max {maxMarks}</span>
            </div>
          ) : undefined
        }
      >
        {metaError ? (
          <div className="flex items-center gap-2 rounded-2xl border border-error/30 bg-error/10 p-4 text-sm text-error">
            <AlertCircle size={16} /> {metaError}
          </div>
        ) : !meta ? (
          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-[68px] animate-pulse rounded-2xl bg-surface-2" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
            <Select
              id="marks-term"
              label="Term"
              value={termId}
              onChange={setTermId}
              options={meta.terms.map((t) => ({ v: t.id, l: `Term ${t.number}` }))}
            />
            <Select
              id="marks-exam-type"
              label="Exam type"
              value={examTypeId}
              onChange={setExamTypeId}
              options={meta.examTypes.map((e) => ({ v: e.id, l: e.nameEn }))}
            />
            <Select
              id="marks-class"
              label="Class"
              value={classId}
              onChange={handleClassChange}
              options={meta.classes.map((c) => ({ v: c.id, l: `Form ${c.form}${c.stream ? ` ${c.stream}` : ""}` }))}
            />
            <Select
              id="marks-subject"
              label="Subject"
              value={subjectId}
              onChange={setSubjectId}
              options={subjectOptions.map((s) => ({ v: s.id, l: s.nameEn }))}
            />
            <div>
              <label htmlFor="marks-seq" className="mb-1.5 block text-xs font-semibold text-muted">
                Test number
              </label>
              <input
                id="marks-seq"
                type="number"
                min={1}
                value={seq}
                onChange={(e) => setSeq(Math.max(1, Number(e.target.value) || 1))}
                className="input min-h-11 py-2.5"
              />
            </div>
          </div>
        )}
        {meta && (
          <p className="mt-3 text-xs text-muted">
            {selectedTerm ? `Term ${selectedTerm.number}` : "Term"} · {selectedExamType?.nameEn ?? "Exam"} ·{" "}
            {selectedClass ? `Form ${selectedClass.form}${selectedClass.stream ? ` ${selectedClass.stream}` : ""}` : "Class"} ·{" "}
            {selectedSubject?.nameEn ?? "Subject"} · Test {seq}
          </p>
        )}
      </SectionCard>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Class size"
          value={students.length}
          hint={students.length > 0 ? `${enteredCount} entered · ${missingCount} remaining` : "Load a class to see students"}
          icon={<Users size={19} />}
        />
        <StatCard
          label="Average score"
          value={avg !== null ? `${avg}%` : "—"}
          hint={scoredCount > 0 ? `From ${scoredCount} valid score${scoredCount === 1 ? "" : "s"}` : "Updates live as you type scores"}
          icon={<TrendingUp size={19} />}
        />
        <StatCard
          label="Pass rate"
          value={passRate !== null ? `${passRate}%` : "—"}
          hint={scoredCount > 0 ? `${passCount} of ${scoredCount} at grade D or better` : "Grade D or better counts as a pass"}
          icon={<Target size={19} />}
        />
        <StatCard
          label="Completion"
          value={`${completion}%`}
          hint={`${enteredCount} of ${students.length} student${students.length === 1 ? "" : "s"} entered`}
          icon={<CheckCircle2 size={19} />}
        />
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-error/30 bg-error/10 p-4 text-sm text-error">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      {locked && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-primary/30 bg-highlight p-4 text-sm font-medium text-primary">
          <CheckCircle2 size={16} /> Marks are submitted and locked. You can still review the scores and analytics below.
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.85fr)]">
        <div className="min-w-0 space-y-5">
          <SectionCard
            title="Students and scores"
            description={locked ? "Submitted scores are read-only." : "Type a score or mark the student absent. Grades preview instantly."}
            action={
              <div className="relative w-full sm:w-56">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name or adm no."
                  aria-label="Search students"
                  className="input min-h-10 py-2 pl-9 text-sm"
                />
              </div>
            }
          >
            {loading && students.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-sm text-muted">
                <span className="mb-3 inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
                Loading mark sheet…
              </div>
            ) : !exam ? (
              <EmptyState title="Choose an assessment" note="Select the term, exam type, class and subject above to load the mark sheet." />
            ) : students.length === 0 ? (
              <EmptyState title="No students in this class" note="Register active students in this class before entering marks." />
            ) : filteredStudents.length === 0 ? (
              <EmptyState title="No matching students" note="Try a different name or admission number." />
            ) : (
              <div className="-mx-5 -mb-5 overflow-x-auto sm:-mx-6 sm:-mb-6">
                <table className="dash-table w-full min-w-[620px] text-sm">
                  <thead>
                    <tr>
                      <th className="w-12">#</th>
                      <th>Student</th>
                      <th>Score</th>
                      <th>Grade</th>
                      <th className="text-right">Absent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((s) => {
                      const invalidScore =
                        !s.isAbsent && s.score !== null && (s.score < 0 || s.score > maxMarks);
                      const valid = validScore(s);
                      const grade = valid ? gradeFor(percentOf(s))?.grade ?? null : null;
                      return (
                        <tr key={s.id} className={s.isAbsent ? "opacity-80" : undefined}>
                          <td className="tabular text-xs text-muted">{indexById.get(s.id)}</td>
                          <td>
                            <div className="flex items-center gap-3">
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-highlight text-[11px] font-extrabold text-primary">
                                {initials(s.name)}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-text">{s.name}</div>
                                <div className="tabular text-[11px] text-muted">{s.admissionNumber}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={maxMarks}
                                value={s.isAbsent ? "" : s.score ?? ""}
                                disabled={locked || s.isAbsent}
                                aria-label={`Score for ${s.name}`}
                                onFocus={(e) => e.currentTarget.select()}
                                onChange={(e) =>
                                  updateEntry(s.id, "score", e.target.value === "" ? null : Number(e.target.value))
                                }
                                className={`input tabular h-11 w-[92px] min-h-0 px-3 py-2 text-center font-bold ${
                                  invalidScore ? "border-error focus:border-error" : ""
                                } ${s.isAbsent ? "opacity-50" : ""}`}
                              />
                              <span className="text-xs text-muted">/ {maxMarks}</span>
                            </div>
                            {invalidScore && (
                              <p className="mt-1 text-[11px] font-medium text-error">Use a score from 0 to {maxMarks}.</p>
                            )}
                          </td>
                          <td>
                            {s.isAbsent ? (
                              <span className="pill pill-muted">ABS</span>
                            ) : invalidScore ? (
                              <span className="pill pill-red">Check</span>
                            ) : (
                              <GradePill grade={grade} />
                            )}
                          </td>
                          <td className="text-right">
                            <button
                              type="button"
                              disabled={locked}
                              aria-pressed={s.isAbsent}
                              aria-label={`Mark ${s.name} absent`}
                              onClick={() => updateEntry(s.id, "isAbsent", !s.isAbsent)}
                              className={`inline-flex min-h-10 items-center justify-center rounded-xl border px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
                                s.isAbsent
                                  ? "border-error/40 bg-error/10 text-error"
                                  : "border-border bg-surface text-muted hover:bg-highlight hover:text-text"
                              }`}
                            >
                              {s.isAbsent ? "ABS" : "Present"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          {exam && (
            <div className="dash-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-text">
                  {locked ? (
                    <CheckCircle2 size={16} className="text-primary" />
                  ) : dirty ? (
                    <AlertCircle size={16} className="text-gold" />
                  ) : (
                    <ClipboardList size={16} className="text-primary" />
                  )}
                  {statusText}
                </div>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
                  {locked
                    ? "This mark sheet is final. Contact the headmaster if a correction is needed."
                    : "Save draft keeps the sheet open for editing. Submit marks locks the sheet and recalculates class results."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!locked && (
                  <>
                    <button
                      type="button"
                      onClick={saveDraft}
                      disabled={busy !== ""}
                      className="btn btn-ghost min-h-11 px-4 py-2 text-sm disabled:opacity-60"
                    >
                      <Save size={15} /> {busy === "save" ? "Saving…" : "Save draft"}
                    </button>
                    <button
                      type="button"
                      onClick={submit}
                      disabled={busy !== "" || students.length === 0}
                      className="btn btn-primary min-h-11 px-4 py-2 text-sm disabled:opacity-60"
                    >
                      <Send size={15} /> {busy === "submit" ? "Submitting…" : "Submit marks"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <SectionCard title="Live performance" description="Recalculates from the scores on this mark sheet.">
            <div className="flex items-center gap-5">
              <Donut percent={completion} label="Completed" sublabel={`${enteredCount} of ${students.length}`} size={136} />
              <div className="min-w-0 flex-1 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Scored</span>
                  <span className="tabular font-semibold text-text">{scoredCount}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Absent</span>
                  <span className="tabular font-semibold text-text">{absentCount}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Not entered</span>
                  <span className="tabular font-semibold text-text">{missingCount}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                  <span className="text-muted">Pass (D+)</span>
                  <span className="tabular font-semibold text-text">{passRate !== null ? `${passRate}%` : "—"}</span>
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-border/60 pt-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">Grade spread</h3>
              {scoredCount === 0 ? (
                <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted">
                  Enter scores to preview the grade distribution.
                </p>
              ) : (
                <GradeDistribution counts={distribution} total={scoredCount} />
              )}
            </div>
          </SectionCard>

          <SectionCard title="Score range" description="A quick check of the current entries.">
            <div className="grid grid-cols-2 gap-3">
              <div className="dash-subcard p-3.5">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-muted">Highest</p>
                <p className="tabular mt-1.5 font-display text-2xl font-extrabold text-text">
                  {highest !== null ? highest : "—"}
                  {highest !== null && <span className="ml-1 text-xs font-semibold text-muted">/{maxMarks}</span>}
                </p>
              </div>
              <div className="dash-subcard p-3.5">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-muted">Lowest</p>
                <p className="tabular mt-1.5 font-display text-2xl font-extrabold text-text">
                  {lowest !== null ? lowest : "—"}
                  {lowest !== null && <span className="ml-1 text-xs font-semibold text-muted">/{maxMarks}</span>}
                </p>
              </div>
              <div className="dash-subcard p-3.5">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-muted">Average</p>
                <p className="tabular mt-1.5 font-display text-2xl font-extrabold text-text">{avg !== null ? `${avg}%` : "—"}</p>
              </div>
              <div className="dash-subcard p-3.5">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-muted">Pass rate</p>
                <p className="tabular mt-1.5 font-display text-2xl font-extrabold text-text">
                  {passRate !== null ? `${passRate}%` : "—"}
                </p>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-muted">
              Grade preview uses NECTA bands: A 75+, B 65–74, C 45–64, D 30–44, F below 30. D and above counts as a pass.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Select({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { v: string; l: string }[];
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-muted">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input min-h-11 py-2.5"
        disabled={options.length === 0}
      >
        {options.length === 0 && <option value="">No options</option>}
        {options.map((o) => (
          <option key={o.v} value={o.v}>
            {o.l}
          </option>
        ))}
      </select>
    </div>
  );
}
