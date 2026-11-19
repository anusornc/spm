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
      <p className="mt-2 text-sm text-muted">
        โครงงานที่รอการตรวจสอบ ({pending.length} รายการ) — อนุมัติแล้วจะแสดงสาธารณะทันที
      </p>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/users" className="btn btn-secondary">
          จัดการผู้ใช้
        </Link>
        <Link href="/admin/stats" className="btn btn-secondary">
          สถิติ
        </Link>
      </nav>
      <AdminQueue projects={pending} />
    </main>
  );
}