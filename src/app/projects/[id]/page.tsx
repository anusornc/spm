import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectDetail } from "@/lib/actions/public";
import { getCurrentUser } from "@/lib/auth/guards";
import { fileKindLabel } from "@/lib/labels";

export const instant = false;

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  await connection();
  const { id } = await params;
  const projectId = Number.parseInt(id, 10);
  const project = Number.isInteger(projectId) ? await getProjectDetail(projectId) : null;
  if (!project) notFound();

  const viewer = await getCurrentUser();
  const inline = (kind: string) => kind === "thesis" || kind === "manual";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className="text-sm text-muted hover:text-brand">
          ← กลับหน้าแรก
        </Link>
        {viewer?.role === "admin" && (
          <Link href={`/admin/projects/${project.id}/edit`} className="btn btn-secondary">
            แก้ไข (admin)
          </Link>
        )}
      </div>

      <h1 className="mt-6 text-3xl font-bold tracking-tight">{project.titleTh}</h1>
      {project.titleEn && <p className="mt-1 text-lg text-muted">{project.titleEn}</p>}

      <div className="card mt-6 p-5">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">ผู้จัดทำ</dt>
            <dd className="mt-0.5 font-medium">{project.authors.join(", ")}</dd>
          </div>
          <div>
            <dt className="text-muted">อาจารย์ที่ปรึกษา</dt>
            <dd className="mt-0.5 font-medium">{project.advisor ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted">ปีการศึกษา</dt>
            <dd className="mt-0.5 font-medium">
              {project.academicYear}/{project.semester}
            </dd>
          </div>
          <div>
            <dt className="text-muted">สาขา</dt>
            <dd className="mt-0.5 font-medium">{project.major}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted">
          keywords: {project.keywords} · ดาวน์โหลด {project.downloadCount} ครั้ง
        </p>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">บทคัดย่อ</h2>
        <p className="mt-2 whitespace-pre-line leading-relaxed">{project.abstract}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">ไฟล์เอกสาร</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {project.files.map((file) => (
            <li
              key={file.id}
              className="card flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <span className="text-sm">
                <span className="font-medium">{fileKindLabel(file.kind)}</span>
                <span className="text-muted">
                  {" "}
                  · {file.originalName} · {(file.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </span>
              <a
                href={`/api/download/${file.id}`}
                target={inline(file.kind) ? "_blank" : undefined}
                rel="noopener"
                className="btn btn-primary"
              >
                {inline(file.kind) ? "เปิดอ่าน" : "ดาวน์โหลด"}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}