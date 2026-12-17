"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { usePrefs } from "@/components/PreferencesContext";
import { ChevronRight, Languages, LogIn, Menu, Moon, Sun, X, User } from "lucide-react";

export function SiteHeader({
  session,
  landing = false,
}: {
  session: { role: string; name?: string } | null;
  landing?: boolean;
}) {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Landing nav: minimal links only
  const landingLinks = [
    { href: "/", label: t("navHome") },
    { href: "/announcements", label: t("announcements") },
  ];

  // Dashboard nav links
  const dashboardLinks = [
    { href: "/", label: t("home") },
    { href: "/marks", label: t("marks") },
    { href: "/results", label: t("results") },
    { href: "/announcements", label: t("announcements") },
  ];

  const themeLabel = theme === "light" ? t("shortLight") : t("shortDark");
  const themeAria = theme === "light" ? t("switchToDark") : t("switchToLight");

  // Handle session safely - may be null
  const safeSession = session ?? { name: t("login") };
  const isLoggingIn = !session;

  return (
    <>
      {landing && (
        <a href="#main-content" className="skip-link">
          {t("skipToContent")}
        </a>
      )}
      <header
        className="sticky top-0 z-50 border-b border-border/80 bg-cream/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-2 px-4 sm:px-8">
          {/* Branding: logo + short name for landing, icon + username for dashboard */}
          <div className="flex items-center gap-2">
            {landing ? (
              <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={t("appName")}>
                <Image
                  src="/charambe-logo-screenshot.jpg"
                  alt="Charambe Secondary School logo"
                  width={44}
                  height={44}
                  priority
                  className="h-10 w-10 rounded-[11px] object-cover  sm:h-11 sm:w-11"
                />
                <span className="leading-none">
                  <span className="block font-display text-[17px] font-extrabold tracking-[-0.025em] text-text sm:text-lg">
                    Charambe
                  </span>
                  <span className="mt-1 hidden text-[9px] font-semibold uppercase tracking-[0.17em] text-muted min-[355px]:block">
                    Secondary School
                  </span>
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <User size={24} className="text-accent" />
                <span className="font-display font-semibold text-text">
                  {safeSession.name}
                </span>
              </div>
            )}
          </div>

          <nav
            aria-label={t("mainNav")}
            className="hidden items-center gap-4 lg:flex xl:gap-6"
          >
            {landing
              ? landingLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="whitespace-nowrap text-[13.5px] font-medium text-muted transition-colors hover:text-primary xl:text-sm"
                  >
                    {l.label}
                  </Link>
                ))
              : dashboardLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="whitespace-nowrap text-[13.5px] font-medium text-muted transition-colors hover:text-primary xl:text-sm"
                  >
                    {l.label}
                  </Link>
                ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Language: segmented control, desktop and tablet */}
            <div
              role="group"
              aria-label={t("language")}
              className="hidden h-11 items-center overflow-hidden rounded-xl border border-border bg-paper sm:flex"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                aria-label="English"
                className={`h-full px-2.5 text-xs font-bold uppercase transition-colors ${lang === "en" ? "bg-primary text-primary-text" : "text-muted hover:bg-highlight hover:text-text"}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("sw")}
                aria-pressed={lang === "sw"}
                aria-label="Kiswahili"
                className={`h-full px-2.5 text-xs font-bold uppercase transition-colors ${lang === "sw" ? "bg-primary text-primary-text" : "text-muted hover:bg-highlight hover:text-text"}`}
              >
                SW
              </button>
            </div>

            {/* Theme: highlighted in the bar from tablet up */}
            <button
              type="button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={themeAria}
              title={themeAria}
              className="hidden h-11 items-center gap-1.5 rounded-xl border border-border bg-paper px-3 text-xs font-semibold text-text transition-colors hover:bg-highlight sm:inline-flex"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              <span>{themeLabel}</span>
            </button>

            {isLoggingIn ? (
              <Link
                href="/login"
                className="btn btn-primary min-h-11 gap-1.5 px-3.5 py-2 text-sm sm:px-4"
              >
                <LogIn size={15} />
                {t("login")}
              </Link>
            ) : (
              <Link href="/dashboard" className="btn btn-primary min-h-11 px-4 py-2 text-sm">
                {safeSession.name ?? t("dashboard")}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper text-text transition-colors hover:bg-highlight lg:hidden"
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          id="mobile-menu"
          hidden={!menuOpen}
          className="absolute inset-x-0 top-full border-b border-border bg-paper shadow-[0_24px_40px_-24px_rgba(10,42,30,0.45)] lg:hidden"
        >
          <div className="mx-auto max-w-[1240px] px-4 py-4 sm:px-8">
            <nav aria-label={t("menu")} className="grid gap-0.5">
              {landing
                ? landingLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 font-display text-[15px] font-semibold text-text transition-colors hover:bg-highlight hover:text-primary"
                    >
                      {l.label}
                      <ChevronRight size={16} className="text-muted" aria-hidden="true" />
                    </Link>
                  ))
                : dashboardLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 font-display text-[15px] font-semibold text-text transition-colors hover:bg-highlight hover:text-primary"
                    >
                      {l.label}
                      <ChevronRight size={16} className="text-muted" aria-hidden="true" />
                    </Link>
                  ))}
            </nav>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "sw" : "en")}
                aria-label={t("switchLanguage")}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-cream px-3 text-sm font-semibold text-text"
              >
                <Languages size={16} />
                {lang === "en" ? "English" : "Kiswahili"}
              </button>
              <button
                type="button"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                aria-label={themeAria}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-cream px-3 text-sm font-semibold text-text"
              >
                {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
                {t("theme")}: {themeLabel}
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}