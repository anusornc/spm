import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { getStats } from "@/lib/actions/admin-users";

export const instant = false;

const numberFormatter = new Intl.NumberFormat("th-TH");

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-3xl font-bold">{numberFormatter.format(value)}</p>
      {detail && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{detail}</p>
      )}
    </div>
  );
}

export default async function AdminStatsPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const stats = await getStats();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">สถิติการใช้งานคลัง</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        ตัวเลขสรุปจากฐานข้อมูล ณ เวลาที่เปิดหน้านี้
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="โครงงานทั้งหมด" value={stats.totalProjects} />
        <StatCard label="รออนุมัติ" value={stats.pendingProjects} />
        <StatCard label="อนุมัติแล้ว" value={stats.approvedProjects} />
        <StatCard label="ถูกปฏิเสธ" value={stats.rejectedProjects} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <StatCard label="ยอดดาวน์โหลดรวม" value={stats.totalDownloads} />
        <StatCard
          label="ผู้ใช้ทั้งหมด"
          value={stats.totalUsers}
          detail={`นักศึกษา ${numberFormatter.format(stats.studentUsers)} · ผู้ดูแลระบบ ${numberFormatter.format(stats.adminUsers)}`}
        />
      </div>
    </main>
  );
}
