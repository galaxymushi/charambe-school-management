"use client";

import Link from "next/link";
import Image from "next/image";
import { usePrefs } from "@/components/PreferencesContext";
import { LogIn, UserPlus, ArrowRight } from "lucide-react";

export function Landing({ anns }: { anns: any[] }) {
  const { t, lang } = usePrefs();

  return (
    <main id="main-content" className="overflow-x-clip bg-cream text-text">
      {/* ============ HERO ============ */}
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="landing-grid pointer-events-none absolute inset-0 -z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-24 -z-10 h-80 w-80 rounded-full bg-accent-soft/60 blur-3xl"
        />

        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 pb-4 pt-6 sm:px-8 sm:pt-10 lg:grid-cols-12 lg:gap-10 lg:pb-12 lg:pt-16">
          {/* Copy */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-accent-ink" />
              <p className="text-[12px] font-semibold uppercase tracking-[0.17em] text-primary sm:text-[13px]">
                {t("tagline")}
              </p>
            </div>

            <h1
              id="hero-title"
              className="mt-5 font-serif text-[2.75rem] leading-[0.98] tracking-[-0.012em] text-text sm:text-[3.9rem] lg:text-[4.15rem] xl:text-[4.65rem]"
            >
              <span className="block text-balance">{t("heroTitle1")}</span>
              {" "}
              <span className="mt-1 block text-balance italic text-primary">
                {t("heroTitle2")}
              </span>
            </h1>

            <p className="mt-5 max-w-[34rem] text-[16.5px] leading-relaxed text-muted sm:mt-6 sm:text-lg">
              {t("heroSub")}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="btn btn-primary min-h-[52px] px-7 text-base"
              >
                {t("login")} <ArrowRight size={18} />
              </Link>
              <Link
                href="/register"
                className="btn btn-ghost min-h-[52px] border-border bg-paper/70 px-5 text-[15px] hover:bg-sand"
              >
                <UserPlus size={17} /> {t("heroRegisterCta")}
              </Link>
            </div>
          </div>

          {/* Logo */}
          <div className="w-full lg:col-span-6 flex justify-center">
            <Image
              src="/charambe-logo-screenshot.jpg"
              alt="Charambe Secondary School logo"
              className="h-32 w-auto object-contain"
            />
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="on-dark-surface bg-forest-deep text-onforest mt-16">
        <div className="mx-auto max-w-[1200px] px-5 py-6 sm:px-8 sm:py-8">
          <div className="grid gap-6 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <Image
                  src="/charambe-logo-screenshot.jpg"
                  alt="Charambe Secondary School logo"
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-xl object-cover "
                />
                <div>
                  <p className="font-display text-lg font-bold leading-tight text-onforest">
                    {t("footerRights")}
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                    {t("mottoValue")}
                  </p>
                </div>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-onforest-muted">
                {t("factLocationValue")} · {t("factReg")}: S3225
              </p>
            </div>

            <nav
              aria-label={t("footerExplore")}
              className="md:col-span-3"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                {t("footerExplore")}
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {[
                  { href: "/#results", label: t("navResults") },
                  { href: "/#about", label: t("aboutTitle") },
                  { href: "/#school-life", label: t("navSchoolLife") },
                  { href: "/#features", label: t("navPortal") },
                ].map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-flex min-h-11 items-center text-onforest-muted transition-colors hover:text-accent"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav
              aria-label={t("footerAccount")}
              className="md:col-span-4"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                {t("footerAccount")}
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {[
                  { href: "/login", label: t("login") },
                  { href: "/register", label: t("heroRegisterCta") },
                  { href: "/announcements", label: t("announcements") },
                ].map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-flex min-h-11 items-center text-onforest-muted transition-colors hover:text-accent"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="mt-6 flex flex-col gap-2 border-t border-onforest/15 pt-6 text-xs leading-relaxed text-onforest-muted sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 {t("footerRights")}</p>
            <p>{t("cseeSource")}</p>
          </div>
        </div>
      </footer>
    </main>
  );
}