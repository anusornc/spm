import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { listAllProjectsForAdmin } from "@/lib/actions/admin-projects";
import { STATUS_LABEL } from "@/lib/labels";
import { DeleteProjectButton } from "./project-actions";

export const instant = false;

export default async function AdminProjectsPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const all = await listAllProjectsForAdmin();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
      <Link href="/admin" className="text-sm text-muted hover:text-brand">
        ← กลับคิวอนุมัติ
      </Link>
      <h1 className="mt-4 text-2xl font-bold">โครงงานทั้งหมด ({all.length})</h1>
      {all.length === 0 ? (
        <p className="empty-state mt-6">ยังไม่มีโครงงานในระบบ</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {all.map((project) => (
            <li
              key={project.id}
              className="card flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <Link href={`/projects/${project.id}`} className="font-medium hover:text-brand">
                  {project.titleTh}
                </Link>
                <p className="mt-1 text-sm text-muted">
                  {project.ownerEmail} · ปี {project.academicYear} · สาขา {project.major} ·
                  ดาวน์โหลด {project.downloadCount} ครั้ง
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`badge badge-${project.status}`}>
                  {STATUS_LABEL[project.status]}
                </span>
                <Link
                  href={`/admin/projects/${project.id}/edit`}
                  className="btn btn-secondary"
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