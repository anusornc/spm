import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { listMyProjects } from "@/lib/actions/projects";
import { STATUS_LABEL } from "@/lib/labels";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const myProjects = await listMyProjects();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">โครงงานของฉัน</h1>
          <p className="mt-1 text-sm text-muted">
            {user.email} · {user.role === "admin" ? "ผู้ดูแลระบบ" : "นักศึกษา"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/upload" className="btn btn-primary">
            + อัปโหลดโครงงาน
          </Link>
          {user.role === "admin" && (
            <Link href="/admin" className="btn btn-secondary">
              คิวอนุมัติ
            </Link>
          )}
        </div>
      </div>

      {myProjects.length === 0 ? (
        <p className="empty-state mt-8">
          คุณยังไม่มีโครงงานในระบบ — เริ่มอัปโหลดผลงานแรกของคุณได้เลย
        </p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {myProjects.map((project) => (
            <li key={project.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{project.titleTh}</p>
                <span className={`badge badge-${project.status}`}>
                  {STATUS_LABEL[project.status]}
                </span>
              </div>
              {project.status === "rejected" && project.rejectionReason && (
                <p className="mt-2 text-sm text-danger">เหตุผล: {project.rejectionReason}</p>
              )}
              <div className="mt-3">
                <Link href={`/dashboard/edit/${project.id}`} className="btn btn-secondary">
                  แก้ไข
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}