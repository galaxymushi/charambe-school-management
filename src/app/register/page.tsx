"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePrefs } from "@/components/PreferencesContext";
import { UserPlus, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

type Step = "check" | "confirm" | "done";

export default function RegisterPage() {
  const { t } = usePrefs();
  const router = useRouter();
  const [step, setStep] = useState<Step>("check");
  const [fullName, setFullName] = useState("");
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [student, setStudent] = useState<{ id: string; firstName: string; lastName: string } | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const stepIndex = step === "check" ? 0 : step === "confirm" ? 1 : 2;
  const progress = ((stepIndex + 1) / 3) * 100;

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check", fullName, admissionNumber }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t("registerFail"));
        return;
      }
      setStudent(data.student);
      setStep("confirm");
    } catch {
      setError(t("registerFail"));
    } finally {
      setLoading(false);
    }
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "register", studentId: student?.id, username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t("registerFail"));
        return;
      }
      setStep("done");
      setTimeout(() => router.push(data.redirect || "/dashboard"), 1200);
      router.refresh();
    } catch {
      setError(t("registerFail"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="card fade-up p-7 sm:p-8">
        <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-highlight">
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <div className="mb-6 flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-highlight text-primary"><UserPlus size={20} /></span>
          <h1 className="font-display text-2xl font-semibold">{t("registerTitle")}</h1>
        </div>

        <div className="mb-5 flex justify-between text-xs font-medium text-muted">
          <span className={stepIndex >= 0 ? "text-primary" : ""}>{t("checkStep")}</span>
          <span className={stepIndex >= 1 ? "text-primary" : ""}>{t("confirmStep")}</span>
          <span className={stepIndex >= 2 ? "text-primary" : ""}>{t("doneStep")}</span>
        </div>

        {step === "check" && (
          <form onSubmit={check} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">{t("fullName")}</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" required />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{t("admissionNumber")}</label>
              <input value={admissionNumber} onChange={(e) => setAdmissionNumber(e.target.value)} className="input" required />
            </div>
            {error && <p className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"><AlertCircle size={15} /> {error}</p>}
            <button type="submit" disabled={loading} className="btn btn-primary w-full py-3">{loading ? "…" : t("submit")}</button>
          </form>
        )}

        {step === "confirm" && student && (
          <form onSubmit={confirm} className="space-y-4">
            <div className="card-soft p-4">
              <p className="text-sm font-medium">{t("isThisYou")}</p>
              <p className="mt-1 font-display text-lg font-semibold">{student.firstName} {student.lastName}</p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{t("chooseUsername")}</label>
              <input value={username} onChange={(e) => setUsername(e.target.value)} className="input" required />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{t("choosePassword")}</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" required minLength={4} />
            </div>
            {error && <p className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-sm text-error"><AlertCircle size={15} /> {error}</p>}
            <button type="submit" disabled={loading} className="btn btn-primary w-full py-3">{loading ? "…" : t("register")}</button>
          </form>
        )}

        {step === "done" && (
          <div className="card-soft flex flex-col items-center gap-2 p-6 text-center">
            <CheckCircle2 size={32} className="text-primary" />
            <p className="font-medium text-primary">Registered. Redirecting…</p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between text-sm">
          <Link href="/login" className="inline-flex items-center gap-1 text-primary hover:underline"><ArrowLeft size={14} /> {t("login")}</Link>
        </div>
      </div>
    </main>
  );
}