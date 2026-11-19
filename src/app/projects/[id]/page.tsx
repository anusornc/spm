import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectDetail } from "@/lib/actions/public";
import { getCurrentUser } from "@/lib/auth/guards";

export const instant = false;

const KIND_LABEL: Record<string, string> = {
  thesis: "Thesis (PDF)",
  manual: "คู่มือโครงงาน (PDF)",
  source: "Source code (ZIP)",
  slides: "Slides (PPTX)",
  video: "Demo video (MP4)",
};

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  await connection();
  const { id } = await params;
  const projectId = Number.parseInt(id, 10);
  const project = Number.isInteger(projectId) ? await getProjectDetail(projectId) : null;
  if (!project) notFound();

  const viewer = await getCurrentUser();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className="text-sm underline">
          ← กลับหน้าแรก
        </Link>
        {viewer?.role === "admin" && (
          <Link href={`/admin/projects/${project.id}/edit`} className="text-sm underline">
            แก้ไข (admin)
          </Link>
        )}
      </div>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">{project.titleTh}</h1>
      {project.titleEn && (
        <p className="mt-1 text-lg text-zinc-500 dark:text-zinc-400">{project.titleEn}</p>
      )}
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        ผู้จัดทำ: {project.authors.join(", ")}
        {project.advisor ? ` · อาจารย์ที่ปรึกษา: ${project.advisor}` : ""}
      </p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        ปีการศึกษา {project.academicYear}/{project.semester} · สาขา {project.major} ·
        ดาวน์โหลด {project.downloadCount} ครั้ง
      </p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        keywords: {project.keywords}
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">บทคัดย่อ</h2>
        <p className="mt-2 whitespace-pre-line">{project.abstract}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">ไฟล์เอกสาร</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {project.files.map((file) => (
            <li
              key={file.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <span className="text-sm">
                {KIND_LABEL[file.kind] ?? file.kind} · {file.originalName} ·{" "}
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </span>
              <a
                href={`/api/download/${file.id}`}
                target={file.kind === "thesis" || file.kind === "manual" ? "_blank" : undefined}
                rel="noopener"
                className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                {file.kind === "thesis" || file.kind === "manual" ? "เปิดอ่าน" : "ดาวน์โหลด"}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}