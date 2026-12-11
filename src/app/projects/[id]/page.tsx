import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectDetail } from "@/lib/actions/public";
import { getCurrentUser } from "@/lib/auth/guards";
import { fileKindLabel } from "@/lib/labels";
import { incrementViewCount, hasStarred } from "@/lib/actions/engagement";
import {
  ArchiveIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  GitHubIcon,
  PresentationIcon,
  VideoIcon,
} from "@/components/icons";
import { StarButton } from "@/components/star-button";

export const instant = false;

function FileIcon({ kind }: { kind: string }) {
  const className = "size-5";
  if (kind === "source") return <ArchiveIcon className={className} />;
  if (kind === "slides") return <PresentationIcon className={className} />;
  if (kind === "video") return <VideoIcon className={className} />;
  return <FileTextIcon className={className} />;
}

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  await connection();
  const { id } = await params;
  const projectId = Number.parseInt(id, 10);
  const project = Number.isInteger(projectId) ? await getProjectDetail(projectId) : null;
  if (!project) notFound();

  const viewer = await getCurrentUser();
  const inline = (kind: string) => kind === "thesis" || kind === "manual";

  // Increment view count
  await incrementViewCount(projectId);

  // Check if current user has starred
  const userHasStarred = await hasStarred(projectId);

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

      <div className="mt-6 flex flex-wrap gap-2">
        <span className="chip">สาขา {project.major}</span>
        <span className="chip">
          ปีการศึกษา {project.academicYear}/{project.semester}
        </span>
        <span className="chip">
          <EyeIcon className="size-3.5" />
          {project.viewCount + 1} ครั้ง
        </span>
        <span className="chip">
          <DownloadIcon className="size-3.5" />
          {project.downloadCount} ครั้ง
        </span>
      </div>
      <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {project.titleTh}
      </h1>
      {project.titleEn && <p className="mt-2 text-lg text-muted">{project.titleEn}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <StarButton
          projectId={project.id}
          initialStarCount={project.starCount}
          initialHasStarred={userHasStarred}
        />
        {project.githubUrl && (
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
          >
            <GitHubIcon className="size-4" />
            ดูโค้ดบน GitHub
          </a>
        )}
      </div>

      <div className="card mt-7 p-5 sm:p-6">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">ผู้จัดทำ</dt>
            <dd className="mt-0.5 font-medium">{project.authors.join(", ")}</dd>
          </div>
          <div>
            <dt className="text-muted">อาจารย์ที่ปรึกษา</dt>
            <dd className="mt-0.5 font-medium">{project.advisor ?? "—"}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-muted">keywords: {project.keywords}</p>
      </div>

      <section className="mt-9">
        <h2 className="text-xl font-semibold">บทคัดย่อ</h2>
        <p className="mt-2 whitespace-pre-line leading-relaxed">{project.abstract}</p>
      </section>

      <section className="mt-9">
        <h2 className="text-xl font-semibold">ไฟล์เอกสาร</h2>
        <ul className="mt-3 flex flex-col gap-2.5">
          {project.files.map((file) => {
            const isFromGitHub =
              file.kind === "source" && file.originalName.endsWith(".zip") && project.githubUrl;
            return (
              <li
                key={file.id}
                className="card card-hover flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <span className="flex items-center gap-3 text-sm">
                  <span className="icon-tile">
                    <FileIcon kind={file.kind} />
                  </span>
                  <span>
                    <span className="block font-medium">
                      {fileKindLabel(file.kind)}
                      {isFromGitHub && (
                        <span className="ml-2 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-normal text-brand">
                          จาก GitHub
                        </span>
                      )}
                    </span>
                    <span className="text-muted">
                      {file.originalName} · {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </span>
                </span>
                <a
                  href={`/api/download/${file.id}`}
                  target={inline(file.kind) ? "_blank" : undefined}
                  rel="noopener"
                  className="btn btn-primary"
                >
                  <DownloadIcon className="size-4" />
                  {inline(file.kind) ? "เปิดอ่าน" : "ดาวน์โหลด"}
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}