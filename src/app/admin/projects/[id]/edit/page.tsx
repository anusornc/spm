import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  adminUpdateProject,
  getProjectForAdminEdit,
} from "@/lib/actions/admin-projects";
import type { EditableProject } from "@/lib/actions/project-edit";
import { EditForm } from "@/app/dashboard/edit/[id]/edit-form";

export const instant = false;

const STATUS_LABEL: Record<string, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกปฏิเสธ",
};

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
        <p className="mt-4 rounded-md border border-red-300 p-3 text-sm text-red-600">{message}</p>
        <Link
          href="/admin/projects"
          className="mt-4 inline-block rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
        >
          ← กลับไปรายการโครงงาน
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">แก้ไขโครงงาน (admin)</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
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