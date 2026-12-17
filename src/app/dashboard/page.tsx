import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function DashboardIndex() {
  const session = await getSession();
  if (!session) redirect("/login");
  const map: Record<string, string> = {
    headmaster: "/dashboard/headmaster",
    office: "/dashboard/office",
    teacher: "/dashboard/teacher",
    student: "/dashboard/student",
    parent: "/dashboard/parent",
  };
  redirect(map[session.role] ?? "/login");
}