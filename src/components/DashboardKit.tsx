import type { ReactNode } from "react";
import { BarChart3 } from "lucide-react";

export const GRADE_ORDER = ["A", "B", "C", "D", "F"] as const;
export type GradeKey = (typeof GRADE_ORDER)[number];

export function emptyDistribution(): Record<GradeKey, number> {
  return { A: 0, B: 0, C: 0, D: 0, F: 0 };
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
}) {
  return (
    <div className="dash-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-muted">{label}</p>
          <p className="mt-2 font-display text-[27px] font-extrabold leading-none tracking-[-0.03em] text-text sm:text-[30px]">
            {value}
          </p>
        </div>
        <span className="dash-icon">{icon}</span>
      </div>
      {hint && <p className="mt-3 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
  id,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`dash-card p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-text sm:text-lg">{title}</h2>
          {description && <p className="mt-1 text-xs leading-relaxed text-muted sm:text-[13px]">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-4 py-8 text-center">
      <span className="dash-icon mb-3">
        <BarChart3 size={18} />
      </span>
      <p className="text-sm font-semibold text-text">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{note}</p>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  if (normalized === "submitted" || normalized === "published") {
    return <span className="pill pill-green">{label}</span>;
  }
  if (normalized === "unlocked") {
    return <span className="pill pill-gold">{label}</span>;
  }
  return <span className="pill pill-muted">{label}</span>;
}

const GRADE_FILL: Record<GradeKey, string> = {
  A: "linear-gradient(180deg, var(--primary) 0%, var(--primary-dark) 100%)",
  B: "color-mix(in srgb, var(--primary) 72%, var(--surface))",
  C: "var(--gold)",
  D: "var(--warning)",
  F: "var(--error)",
};

export function GradeDistribution({
  counts,
  total,
}: {
  counts: Record<GradeKey, number>;
  total?: number;
}) {
  const max = Math.max(1, ...GRADE_ORDER.map((g) => counts[g] ?? 0));
  const sum = total ?? GRADE_ORDER.reduce((acc, g) => acc + (counts[g] ?? 0), 0);
  return (
    <div>
      <div
        role="img"
        aria-label={`Grade distribution: ${GRADE_ORDER.map((g) => `${g} ${counts[g] ?? 0}`).join(", ")}`}
        className="grid grid-cols-5 gap-2 sm:gap-3"
      >
        {GRADE_ORDER.map((g) => {
          const count = counts[g] ?? 0;
          const barHeight = count === 0 ? 4 : Math.max(10, Math.round((count / max) * 116));
          return (
            <div key={g} className="flex flex-col items-center justify-end">
              <span className="tabular mb-1.5 text-xs font-bold text-text">{count}</span>
              <div className="flex h-[120px] w-full items-end justify-center">
                <div
                  className="w-full max-w-[44px] rounded-t-xl transition-[height] duration-500"
                  style={{
                    height: `${barHeight}px`,
                    background: GRADE_FILL[g],
                    opacity: count === 0 ? 0.18 : 1,
                  }}
                />
              </div>
              <span className="mt-2 text-xs font-bold text-muted">{g}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-muted">
        <span>A 75+ · B 65–74 · C 45–64 · D 30–44 · F below 30</span>
        {typeof sum === "number" && sum > 0 && <span className="tabular">{sum} {sum === 1 ? "score" : "scores"}</span>}
      </div>
    </div>
  );
}

export function Donut({
  percent,
  label,
  sublabel,
  size = 148,
}: {
  percent: number;
  label: string;
  sublabel?: string;
  size?: number;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="img"
      aria-label={`${label}: ${safe}%`}
      className="relative shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(var(--primary) ${safe * 3.6}deg, color-mix(in srgb, var(--primary) 12%, var(--surface-2)) 0deg)`,
      }}
    >
      <div className="absolute inset-[13px] flex flex-col items-center justify-center rounded-full bg-surface text-center">
        <span className="tabular font-display text-[26px] font-extrabold leading-none tracking-[-0.03em] text-text">
          {safe}%
        </span>
        <span className="mt-1 max-w-[90px] text-[10px] font-bold uppercase tracking-[0.1em] text-muted">{label}</span>
        {sublabel && <span className="tabular mt-0.5 text-[10px] text-muted">{sublabel}</span>}
      </div>
    </div>
  );
}

export function SubjectBars({
  items,
  emptyLabel = "No scores yet",
}: {
  items: { label: string; value: number; count?: number }[];
  emptyLabel?: string;
}) {
  if (items.length === 0) {
    return <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted">{emptyLabel}</p>;
  }
  const maxValue = Math.max(100, ...items.map((i) => i.value));
  return (
    <div className="space-y-3.5">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-text">{item.label}</span>
            <span className="tabular shrink-0 text-xs font-bold text-text">
              {Math.round(item.value)}%
              {typeof item.count === "number" && <span className="ml-1.5 font-medium text-muted">· {item.count}</span>}
            </span>
          </div>
          <div className="dash-progress">
            <span style={{ width: `${Math.max(3, Math.min(100, (item.value / maxValue) * 100))}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrendArea({
  points,
}: {
  points: { label: string; value: number }[];
}) {
  if (points.length === 0) return null;
  const W = 460;
  const H = 180;
  const padX = 34;
  const padTop = 18;
  const padBottom = 30;
  const innerW = W - padX * 2;
  const innerH = H - padTop - padBottom;
  const coords = points.map((p, i) => {
    const x = points.length === 1 ? W / 2 : padX + (i * innerW) / (points.length - 1);
    const y = padTop + innerH - (Math.max(0, Math.min(100, p.value)) / 100) * innerH;
    return { ...p, x, y };
  });
  const line = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const area = `${padX},${padTop + innerH} ${line} ${W - padX},${padTop + innerH}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Average score trend: ${points.map((p) => `${p.label} ${Math.round(p.value)}%`).join(", ")}`}>
      <defs>
        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = padTop + innerH - (tick / 100) * innerH;
        return (
          <g key={tick}>
            <line x1={padX} x2={W - padX} y1={y} y2={y} stroke="var(--border)" strokeWidth="1" strokeDasharray="4 6" opacity="0.75" />
            <text x={padX - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">
              {tick}
            </text>
          </g>
        );
      })}
      {coords.length > 1 && (
        <>
          <polygon points={area} fill="url(#trendFill)" />
          <polyline points={line} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {coords.map((c) => (
        <g key={c.label}>
          <circle cx={c.x} cy={c.y} r="5" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <text x={c.x} y={c.y - 12} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text)">
            {Math.round(c.value)}%
          </text>
          <text x={c.x} y={H - 9} textAnchor="middle" fontSize="10.5" fill="var(--muted)">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function GradePill({ grade }: { grade: string | null | undefined }) {
  if (!grade) return <span className="pill pill-muted">—</span>;
  const cls = grade === "A" || grade === "B" ? "pill-green" : grade === "C" ? "pill-gold" : grade === "D" ? "pill-muted" : "pill-red";
  return <span className={`pill ${cls}`}>{grade}</span>;
}
