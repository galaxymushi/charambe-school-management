import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/DashboardShell";
import { MarksClient } from "./MarksClient";

export const dynamic = "force-dynamic";

export default async function MarksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "teacher" && session.role !== "headmaster") redirect("/dashboard");

  let name = session.role === "headmaster" ? "Headmaster" : "Teacher";
  try {
    const rows = await db.select().from(profiles).where(eq(profiles.id, session.userId)).limit(1);
    name = rows[0]?.fullName ?? name;
  } catch {}

  const sp = await searchParams;
  const one = (key: string) => {
    const value = sp[key];
    return typeof value === "string" && value.trim() ? value : undefined;
  };
  const seqRaw = Number(one("seq") ?? "");
  const initial = {
    termId: one("termId"),
    classId: one("classId"),
    subjectId: one("subjectId"),
    examTypeId: one("examTypeId"),
    seq: Number.isFinite(seqRaw) && seqRaw >= 1 ? Math.floor(seqRaw) : undefined,
  };

  return (
    <DashboardShell
      role={session.role}
      name={name}
      active="marks"
      title="Mark entry"
      subtitle="Record exam scores for a class and subject. Live analytics show completion, averages and grade spread as you type."
    >
      <MarksClient initial={initial} />
    </DashboardShell>
  );
}
