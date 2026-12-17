"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrefs } from "@/components/PreferencesContext";
import {
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  Megaphone,
  Moon,
  Sun,
  Home,
  LogOut,
  type LucideIcon,
} from "lucide-react";

export type DashNavKey = "overview" | "marks" | "results" | "announcements";

type NavItem = { key: DashNavKey; href: string; label: string; icon: LucideIcon };

const NAV_BY_ROLE: Record<string, NavItem[]> = {
  headmaster: [
    { key: "overview", href: "/dashboard/headmaster", label: "Overview", icon: LayoutDashboard },
    { key: "marks", href: "/marks", label: "Mark entry", icon: ClipboardList },
    { key: "announcements", href: "/announcements", label: "Announcements", icon: Megaphone },
  ],
  teacher: [
    { key: "overview", href: "/dashboard/teacher", label: "Overview", icon: LayoutDashboard },
    { key: "marks", href: "/marks", label: "Mark entry", icon: ClipboardList },
    { key: "results", href: "/results", label: "Results", icon: BarChart3 },
    { key: "announcements", href: "/announcements", label: "Announcements", icon: Megaphone },
  ],
  parent: [
    { key: "overview", href: "/dashboard/parent", label: "Overview", icon: LayoutDashboard },
    { key: "results", href: "/results", label: "Progress", icon: BarChart3 },
    { key: "announcements", href: "/announcements", label: "Announcements", icon: Megaphone },
  ],
  student: [
    { key: "overview", href: "/dashboard/student", label: "Overview", icon: LayoutDashboard },
    { key: "results", href: "/results", label: "My results", icon: BarChart3 },
    { key: "announcements", href: "/announcements", label: "Announcements", icon: Megaphone },
  ],
  office: [
    { key: "overview", href: "/dashboard/office", label: "Overview", icon: LayoutDashboard },
    { key: "announcements", href: "/announcements", label: "Announcements", icon: Megaphone },
  ],
};

const ROLE_LABEL: Record<string, string> = {
  headmaster: "Headmaster",
  office: "School office",
  teacher: "Teacher",
  student: "Student",
  parent: "Parent",
};

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return `${parts[0][0] ?? ""}${parts.length > 1 ? parts[parts.length - 1][0] ?? "" : ""}`.toUpperCase();
}

export function DashboardShell({
  role,
  name,
  title,
  subtitle,
  active,
  headerRight,
  children,
}: {
  role: string;
  name: string;
  title: string;
  subtitle?: string;
  active: DashNavKey;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { theme, setTheme } = usePrefs();
  const router = useRouter();
  const nav = NAV_BY_ROLE[role] ?? NAV_BY_ROLE.student;
  const initials = useMemo(() => initialsOf(name), [name]);
  const roleLabel = ROLE_LABEL[role] ?? role;
  const themeLabel = theme === "light" ? "Dark mode" : "Light mode";

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="dash-bg min-h-screen text-text">
      <a
        href="#dashboard-main"
        className="skip-link"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed bottom-4 left-4 top-4 z-40 hidden w-[236px] flex-col rounded-[28px] border border-border/80 bg-paper/95 p-4 shadow-[0_28px_60px_-32px_rgba(15,45,32,0.45)] backdrop-blur-md lg:flex">
        <Link href="/" className="flex items-center gap-3 rounded-2xl px-2 py-1.5" aria-label="Charambe Secondary School home">
          <Image
            src="/school-logo.jpg"
            alt="Charambe Secondary School logo"
            width={44}
            height={44}
            className="h-11 w-11 rounded-2xl object-cover ring-1 ring-border"
          />
          <span className="leading-tight">
            <span className="block font-display text-[17px] font-extrabold tracking-[-0.02em] text-text">Charambe</span>
            <span className="mt-0.5 block text-[9.5px] font-bold uppercase tracking-[0.17em] text-muted">Secondary School</span>
          </span>
        </Link>

        <p className="mt-6 px-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Workspace</p>
        <nav aria-label="Dashboard navigation" className="mt-2 flex flex-1 flex-col gap-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-primary text-primary-text shadow-[0_12px_24px_-12px_rgba(15,61,43,0.7)]"
                    : "text-muted hover:bg-highlight hover:text-text"
                }`}
              >
                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.9} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 space-y-2 border-t border-border/70 pt-4">
          <div className="flex items-center gap-1.5">
            <Link
              href="/"
              className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-2 text-xs font-semibold text-muted transition-colors hover:bg-highlight hover:text-text"
            >
              <Home size={15} /> Website
            </Link>
            <button
              type="button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={themeLabel}
              title={themeLabel}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-highlight hover:text-text"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-surface-2/70 px-3 py-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-text">
              {initials}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold text-text">{name}</span>
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{roleLabel}</span>
            </span>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-error"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-paper/92 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Charambe Secondary School home">
            <Image src="/school-logo.jpg" alt="" width={36} height={36} className="h-9 w-9 rounded-xl object-cover ring-1 ring-border" />
            <span className="leading-none">
              <span className="block font-display text-base font-extrabold tracking-[-0.02em] text-text">Charambe</span>
              <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.15em] text-muted">Secondary School</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={themeLabel}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              title={name}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-text"
            >
              {initials}
            </button>
          </div>
        </div>
      </header>

      <div className="lg:pl-[268px]">
        <main id="dashboard-main" className="mx-auto w-full max-w-[1320px] px-4 pb-28 pt-7 sm:px-6 lg:px-8 lg:pb-12 lg:pt-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">{roleLabel} workspace</p>
              <h1 className="font-display text-[26px] font-extrabold leading-[1.12] tracking-[-0.03em] text-text sm:text-[32px]">
                {title}
              </h1>
              {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted sm:text-[15px]">{subtitle}</p>}
            </div>
            {headerRight && <div className="flex shrink-0 flex-wrap items-center gap-2">{headerRight}</div>}
          </div>
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-paper/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md justify-around">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-semibold transition-colors ${
                  isActive ? "bg-highlight text-primary" : "text-muted"
                }`}
              >
                <Icon size={19} strokeWidth={isActive ? 2.3 : 1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
