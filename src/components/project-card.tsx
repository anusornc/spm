import Link from "next/link";
import type { ProjectSummary } from "@/lib/actions/projects";
import { ArrowRightIcon, DownloadIcon } from "@/components/icons";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <li className="card card-hover group flex flex-col p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="chip">
          {project.major} · ปี {project.academicYear}/{project.semester}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <DownloadIcon className="size-3.5" />
          {project.downloadCount}
        </span>
      </div>
      <Link
        href={`/projects/${project.id}`}
        className="mt-3 text-lg font-semibold leading-snug group-hover:text-brand"
      >
        {project.titleTh}
      </Link>
      {project.titleEn && <p className="mt-0.5 text-sm text-muted">{project.titleEn}</p>}
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
        ดูโครงงาน
        <ArrowRightIcon className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
      </span>
    </li>
  );
}