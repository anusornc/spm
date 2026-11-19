import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  adminUpdateProject,
  getProjectForAdminEdit,
} from "@/lib/actions/admin-projects";
import type { EditableProject } from "@/lib/actions/project-edit";
import { STATUS_LABEL } from "@/lib/labels";
import { EditForm } from "@/app/dashboard/edit/[id]/edit-form";

export const instant = false;

export default async function AdminEditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const { id } = await params;
  const projectId = Number.parseInt(id, 10);

  let project: EditableProject;
  try {
    project = await getProjectForAdminEdit(projectId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง";
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
        <h1 className="text-2xl font-bold">แก้ไขโครงงาน (admin)</h1>
        <p className="mt-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{message}</p>
        <Link
          href="/admin/projects"
          className="btn btn-secondary mt-4"
        >
          ← กลับไปรายการโครงงาน
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">แก้ไขโครงงาน (admin)</h1>
      <p className="mt-2 text-sm text-muted">
        {project.titleTh} · สถานะปัจจุบัน: {STATUS_LABEL[project.status]} — การแก้ของ admin
        มีผลทันทีโดยไม่เปลี่ยนสถานะ
      </p>
      <EditForm
        project={project}
        onSave={adminUpdateProject}
        redirectAfterSave="/admin/projects"
        warnReapproval={false}
        showConsent={false}
      />
    </main>
  );
}