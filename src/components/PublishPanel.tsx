"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, EyeOff, Send } from "lucide-react";

type Term = { id: string; number: number };
type Cls = { id: string; form: number; stream: string | null };
type Release = { id: string; termId: string; classId: string; status: string };

export function PublishPanel() {
  const [terms, setTerms] = useState<Term[]>([]);
  const [classes, setClasses] = useState<Cls[]>([]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [busy, setBusy] = useState("");

  async function refresh() {
    try {
      const [m, r] = await Promise.all([
        fetch("/api/meta").then((x) => x.json()),
        fetch("/api/results/publish").then((x) => x.json()),
      ]);
      setTerms(m.terms ?? []);
      setClasses(m.classes ?? []);
      setReleases(r.releases ?? []);
    } catch {}
  }

  useEffect(() => {
    refresh();
  }, []);

  async function toggle(termId: string, classId: string, current: string) {
    const action = current === "published" ? "unpublish" : "publish";
    setBusy(`${classId}:${termId}`);
    try {
      await fetch("/api/results/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ termId, classId, action }),
      });
      await refresh();
    } finally {
      setBusy("");
    }
  }

  const totalPairs = terms.length * classes.length;
  const publishedPairs = terms.reduce(
    (acc, term) =>
      acc + classes.filter((cls) => releases.some((r) => r.termId === term.id && r.classId === cls.id && r.status === "published")).length,
    0,
  );

  return (
    <div id="publish" className="dash-card p-5 sm:p-6">
      <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-text">Publish results</h2>
        {totalPairs > 0 && (
          <span className={`pill ${publishedPairs === totalPairs ? "pill-green" : "pill-gold"}`}>
            {publishedPairs}/{totalPairs} published
          </span>
        )}
      </div>
      <p className="mb-4 text-xs leading-relaxed text-muted sm:text-[13px]">
        Students and parents see results only after you publish them for their class. Unpublished results stay as drafts.
      </p>
      <div className="space-y-2.5">
        {terms.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted">
            No terms yet. Run the seed script to set up the academic term.
          </p>
        )}
        {terms.map((term) =>
          classes.map((cls) => {
            const rel = releases.find((r) => r.termId === term.id && r.classId === cls.id);
            const status = rel?.status ?? "draft";
            const published = status === "published";
            const busyRow = busy === `${cls.id}:${term.id}`;
            return (
              <div
                key={`${term.id}:${cls.id}`}
                className="dash-subcard flex flex-wrap items-center justify-between gap-3 px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {published ? (
                    <CheckCircle2 size={17} className="shrink-0 text-primary" />
                  ) : (
                    <EyeOff size={16} className="shrink-0 text-muted" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text">
                      Form {cls.form}
                      {cls.stream ? ` ${cls.stream}` : ""}
                    </p>
                    <p className="text-[11px] text-muted">
                      Term {term.number} · {published ? "Visible to students and parents" : "Draft — hidden from students"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(term.id, cls.id, status)}
                  disabled={busyRow}
                  className={`btn min-h-10 px-3.5 py-1.5 text-xs disabled:opacity-60 ${published ? "btn-ghost" : "btn-primary"}`}
                >
                  {published ? <EyeOff size={14} /> : <Send size={14} />}
                  {busyRow ? "Working…" : published ? "Unpublish" : "Publish"}
                </button>
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
