import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { listMyProjects } from "@/lib/actions/projects";
import { LogoutButton } from "./logout-button";

export const instant = false;

const STATUS_LABEL: Record<string, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกปฏิเสธ",
};

export default async function DashboardPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const myProjects = await listMyProjects();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">โครงงานของฉัน</h1>
        <LogoutButton />
      </div>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {user.email} · {user.role === "admin" ? "ผู้ดูแลระบบ" : "นักศึกษา"}
      </p>
      <Link
        href="/upload"
        className="mt-6 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
      >
        + อัปโหลดโครงงาน
      </Link>
      {user.role === "admin" && (
        <Link
          href="/admin"
          className="mt-6 ml-3 inline-block rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
        >
          คิวอนุมัติ
        </Link>
      )}
      {myProjects.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          คุณยังไม่มีโครงงานในระบบ
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {myProjects.map((project) => (
            <li
              key={project.id}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{project.titleTh}</p>
                <span className="rounded-full border border-zinc-300 px-3 py-0.5 text-xs dark:border-zinc-700">
                  {STATUS_LABEL[project.status]}
                </span>
              </div>
              {project.status === "rejected" && project.rejectionReason && (
                <p className="mt-2 text-sm text-red-600">เหตุผล: {project.rejectionReason}</p>
              )}
              <div className="mt-3">
                <Link
                  href={`/dashboard/edit/${project.id}`}
                  className="inline-block rounded-md border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700"
                >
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