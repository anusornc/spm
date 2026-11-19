import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { listAllProjectsForAdmin } from "@/lib/actions/admin-projects";
import { DeleteProjectButton } from "./project-actions";

export const instant = false;

const STATUS_LABEL: Record<string, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกปฏิเสธ",
};

export default async function AdminProjectsPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const all = await listAllProjectsForAdmin();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-16">
      <Link href="/admin" className="text-sm underline">
        ← กลับคิวอนุมัติ
      </Link>
      <h1 className="mt-4 text-2xl font-bold">โครงงานทั้งหมด ({all.length})</h1>
      {all.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          ยังไม่มีโครงงานในระบบ
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {all.map((project) => (
            <li
              key={project.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div>
                <Link href={`/projects/${project.id}`} className="font-medium underline">
                  {project.titleTh}
                </Link>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {project.ownerEmail} · ปี {project.academicYear} · สาขา {project.major} ·
                  ดาวน์โหลด {project.downloadCount} ครั้ง · {STATUS_LABEL[project.status]}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/admin/projects/${project.id}/edit`}
                  className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
                >
                  แก้ไข
                </Link>
                <DeleteProjectButton projectId={project.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}