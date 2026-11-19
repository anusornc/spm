import { connection } from "next/server";
import Link from "next/link";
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
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/users"
          className="rounded-md border border-zinc-300 px-4 py-1.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          จัดการผู้ใช้
        </Link>
        <Link
          href="/admin/stats"
          className="rounded-md border border-zinc-300 px-4 py-1.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          สถิติ
        </Link>
      </nav>
      <AdminQueue projects={pending} />
    </main>
  );
}