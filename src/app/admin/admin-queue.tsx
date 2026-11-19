"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  approveProject,
  rejectProject,
  type PendingProject,
} from "@/lib/actions/admin";
import { DeleteProjectButton } from "./projects/project-actions";

const KIND_LABEL: Record<string, string> = {
  thesis: "Thesis",
  manual: "คู่มือ",
  source: "Source code",
  slides: "Slides",
  video: "Video",
};

function QueueItem({ project }: { project: PendingProject }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onApprove() {
    setPending(true);
    setError(null);
    const result = await approveProject(project.id);
    setPending(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  async function onReject() {
    setPending(true);
    setError(null);
    const result = await rejectProject(project.id, reason);
    setPending(false);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  return (
    <li className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="font-medium">{project.titleTh}</p>
      {project.titleEn && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{project.titleEn}</p>
      )}
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        ผู้ส่ง: {project.ownerEmail} · ปี {project.academicYear}/{project.semester} · สาขา{" "}
        {project.major}
        {project.advisor ? ` · ที่ปรึกษา: ${project.advisor}` : ""}
      </p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        ผู้จัดทำ: {project.authors.join(", ")}
      </p>
      <p className="mt-2 text-sm">{project.abstract}</p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        keywords: {project.keywords}
      </p>
      <ul className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        {project.files.map((file) => (
          <li key={file.originalName}>
            • {KIND_LABEL[file.kind] ?? file.kind}: {file.originalName} (
            {(file.size / (1024 * 1024)).toFixed(2)} MB)
          </li>
        ))}
      </ul>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={onApprove}
          disabled={pending}
          className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          อนุมัติ
        </button>
        <button
          onClick={() => setRejecting((value) => !value)}
          disabled={pending}
          className="rounded-md border border-zinc-300 px-4 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700"
        >
          ปฏิเสธ
        </button>
        <Link
          href={`/admin/projects/${project.id}/edit`}
          className="rounded-md border border-zinc-300 px-4 py-1.5 text-sm dark:border-zinc-700"
        >
          แก้ไข
        </Link>
        <DeleteProjectButton projectId={project.id} />
      </div>

      {rejecting && (
        <div className="mt-3 flex flex-col gap-2">
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            placeholder="เหตุผลที่ปฏิเสธ (ผู้จัดทำจะเห็นข้อความนี้)"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            onClick={onReject}
            disabled={pending}
            className="self-start rounded-md border border-red-300 px-4 py-1.5 text-sm text-red-600 disabled:opacity-50"
          >
            ยืนยันการปฏิเสธ
          </button>
        </div>
      )}
    </li>
  );
}

export function AdminQueue({ projects }: { projects: PendingProject[] }) {
  if (projects.length === 0) {
    return (
      <p className="mt-6 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        ไม่มีโครงงานรออนุมัติ
      </p>
    );
  }
  return (
    <div className="mt-6">
      <Link href="/admin/projects" className="text-sm underline">
        ดูโครงงานทั้งหมด (แก้ไข/ลบทุกสถานะ) →
      </Link>
      <ul className="mt-3 flex flex-col gap-4">
        {projects.map((project) => (
          <QueueItem key={project.id} project={project} />
        ))}
      </ul>
    </div>
  );
}