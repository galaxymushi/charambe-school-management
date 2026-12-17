"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePrefs } from "@/components/PreferencesContext";
import { Eye, EyeOff, Lock, User, LogIn, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const { t } = usePrefs();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Form completion progress (0-100)
  const formProgress = useMemo(() => {
    let p = 0;
    if (username.trim().length > 0) p += 50;
    if (password.length > 0) p += 50;
    return p;
  }, [username, password]);

  const pwStrength = useMemo(() => {
    const len = password.length;
    const hasNum = /\d/.test(password);
    const hasMix = /[A-Za-z]/.test(password) && hasNum;
    if (len === 0) return 0;
    if (len < 4) return 33;
    if (hasMix && len >= 8) return 100;
    if (hasMix) return 66;
    return 33;
  }, [password]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setProgress(15);
    const timer = setInterval(() => setProgress((p) => (p < 85 ? p + 7 : p)), 120);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, remember }),
      });
      const data = await res.json();
      if (!res.ok) {
        clearInterval(timer);
        setProgress(0);
        setError(data.error || t("loginError"));
        return;
      }
      setProgress(100);
      router.push(data.redirect || "/dashboard");
      router.refresh();
    } catch {
      clearInterval(timer);
      setProgress(0);
      setError(t("loginError"));
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-[1200px] items-center gap-8 px-4 py-8 lg:grid-cols-2">
      {/* Brand panel */}
      <section className="fade-up relative hidden h-full min-h-[560px] overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary-dark p-10 text-primary-text lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium"><ShieldCheck size={14} /> {t("tagline")}</span>
          <h1 className="font-display mt-6 text-4xl font-semibold leading-tight">
            {t("appName")}
          </h1>
          <p className="mt-4 max-w-md opacity-90">{t("heroSub")}</p>
        </div>
        <div className="relative space-y-3">
          <p className="text-sm font-semibold uppercase tracking-widest opacity-80">{t("oneLogin")}</p>
          <p className="text-sm opacity-90">{t("rolesLine")}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { label: "NECTA", value: "A–F" },
              { label: "SMS", value: "TZS 200" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/10 p-4">
                <div className="font-display text-2xl font-semibold">{s.value}</div>
                <div className="text-xs opacity-80">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Form panel */}
      <section className="fade-up mx-auto w-full max-w-md [animation-delay:100ms]">
        <div className="card overflow-hidden p-7 sm:p-8">
          {/* top progress bar */}
          <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-highlight">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${loading ? progress : formProgress}%` }} />
          </div>

          <div className="mb-6 flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-highlight text-primary"><LogIn size={20} /></span>
            <div>
              <h2 className="font-display text-2xl font-semibold">{t("login")}</h2>
              <p className="text-xs text-muted">{loading ? `${t("loginProgress")}…` : `${t("formProgress")}: ${formProgress}%`}</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="username">{t("username")}</label>
              <div className="relative">
                <User size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input pl-10"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="password">{t("password")}</label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={(e) => setCaps(e.getModifierState?.("CapsLock") ?? false)}
                  className="input pl-10 pr-11"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:bg-highlight"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* password strength progress */}
              {password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-highlight">
                    <div
                      className={`h-full rounded-full transition-all ${pwStrength === 100 ? "bg-primary" : pwStrength === 66 ? "bg-gold" : "bg-error"}`}
                      style={{ width: `${pwStrength}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted">{pwStrength === 100 ? "Strong" : pwStrength === 66 ? "Good" : "Weak"}</span>
                </div>
              )}
              {caps && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-warning"><AlertCircle size={13} /> Caps Lock is on</p>
              )}
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-primary" />
                {t("rememberMe")}
              </label>
              <span className="text-muted">{t("forgotPassword")}</span>
            </div>

            {error && (
              <p className="shake flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-sm text-error">
                <AlertCircle size={15} /> {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary w-full py-3">
              {loading ? <span className="inline-block h-4 w-4 border-2 border-primary-text/40 border-t-primary-text rounded-full spin" /> : <LogIn size={17} />}
              {loading ? `${t("loginProgress")}…` : t("login")}
            </button>

            <div className="flex items-center justify-center gap-2 pt-2 text-sm">
              <CheckCircle2 size={15} className="text-primary" />
              <Link href="/register" className="font-medium text-primary hover:underline">{t("registerStudent")}</Link>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}