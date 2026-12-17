"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Send, AlertCircle, CheckCircle2 } from "lucide-react";

export function AnnouncementForm() {
  const router = useRouter();
  const [titleEn, setTitleEn] = useState("");
  const [titleSw, setTitleSw] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [bodySw, setBodySw] = useState("");
  const [audience, setAudience] = useState("everyone");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titleEn, titleSw, bodyEn, bodySw, audience, isPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not post announcement");
        return;
      }
      setTitleEn(""); setTitleSw(""); setBodyEn(""); setBodySw("");
      setDone(true);
      setTimeout(() => setDone(false), 2500);
      router.refresh();
    } catch {
      setError("Could not post announcement");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mb-6 p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-highlight text-primary"><Megaphone size={17} /></span>
        <h2 className="font-display text-lg font-semibold">Post announcement</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Title (English)" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} required />
        <input className="input" placeholder="Title (Swahili)" value={titleSw} onChange={(e) => setTitleSw(e.target.value)} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <textarea className="input min-h-[90px]" placeholder="Body (English)" value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} required />
        <textarea className="input min-h-[90px]" placeholder="Body (Swahili)" value={bodySw} onChange={(e) => setBodySw(e.target.value)} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <select className="input w-auto" value={audience} onChange={(e) => setAudience(e.target.value)}>
          <option value="everyone">Everyone</option>
          <option value="parents">Parents</option>
          <option value="students">Students</option>
          <option value="teachers">Teachers</option>
        </select>
        <label className="flex items-center gap-2 text-muted">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="h-4 w-4 accent-primary" />
          Show on public landing page
        </label>
      </div>
      {error && <p className="mt-3 flex items-center gap-2 text-sm text-error"><AlertCircle size={15} /> {error}</p>}
      {done && <p className="mt-3 flex items-center gap-2 text-sm text-primary"><CheckCircle2 size={15} /> Announcement posted</p>}
      <button type="submit" disabled={loading} className="btn btn-primary mt-4">
        <Send size={15} /> {loading ? "Posting…" : "Post announcement"}
      </button>
    </form>
  );
}