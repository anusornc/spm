import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { getProjectForEdit, updateProject, type EditableProject } from "@/lib/actions/project-edit";
import { EditForm } from "./edit-form";

export const instant = false;

const STATUS_LABEL: Record<string, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกปฏิเสธ",
};

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const projectId = Number.parseInt(id, 10);

  let project: EditableProject;
  try {
    project = await getProjectForEdit(projectId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง";
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
        <h1 className="text-2xl font-bold">แก้ไขโครงงาน</h1>
        <p className="mt-4 rounded-md border border-red-300 p-3 text-sm text-red-600">{message}</p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
        >
          ← กลับไปที่โครงงานของฉัน
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold">แก้ไขโครงงาน</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {project.titleTh} · สถานะปัจจุบัน: {STATUS_LABEL[project.status]}
      </p>
      <EditForm project={project} onSave={updateProject} redirectAfterSave="/dashboard" />
    </main>
  );
}
