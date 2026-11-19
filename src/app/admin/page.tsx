import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { listPendingProjects } from "@/lib/actions/admin";
import { AdminQueue } from "./admin-queue";

export const instant = false;

export default async function AdminPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const pending = await listPendingProjects();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">คิวรออนุมัติ</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        โครงงานที่รอการตรวจสอบ ({pending.length} รายการ) — อนุมัติแล้วจะแสดงสาธารณะทันที
      </p>
      <AdminQueue projects={pending} />
    </main>
  );
}