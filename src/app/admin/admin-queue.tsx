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
import { fileKindLabel } from "@/lib/labels";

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
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{project.titleTh}</p>
          {project.titleEn && <p className="text-sm text-muted">{project.titleEn}</p>}
        </div>
        <span className="badge badge-pending">รออนุมัติ</span>
      </div>
      <p className="mt-2 text-sm text-muted">
        ผู้ส่ง: {project.ownerEmail} · ปี {project.academicYear}/{project.semester} · สาขา{" "}
        {project.major}
        {project.advisor ? ` · ที่ปรึกษา: ${project.advisor}` : ""}
      </p>
      <p className="mt-1 text-sm text-muted">ผู้จัดทำ: {project.authors.join(", ")}</p>
      <p className="mt-3 text-sm leading-relaxed">{project.abstract}</p>
      <p className="mt-2 text-sm text-muted">keywords: {project.keywords}</p>
      <ul className="mt-2 text-sm text-muted">
        {project.files.map((file) => (
          <li key={file.originalName}>
            • {fileKindLabel(file.kind)}: {file.originalName} (
            {(file.size / (1024 * 1024)).toFixed(2)} MB)
          </li>
        ))}
      </ul>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={onApprove} disabled={pending} className="btn btn-primary">
          อนุมัติ
        </button>
        <button
          onClick={() => setRejecting((value) => !value)}
          disabled={pending}
          className="btn btn-secondary"
        >
          ปฏิเสธ
        </button>
        <Link href={`/admin/projects/${project.id}/edit`} className="btn btn-secondary">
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
            aria-label="เหตุผลที่ปฏิเสธ"
            className="input"
          />
          <button
            onClick={onReject}
            disabled={pending}
            className="btn btn-danger self-start"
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
    return <p className="empty-state mt-6">ไม่มีโครงงานรออนุมัติ</p>;
  }
  return (
    <div className="mt-6">
      <Link href="/admin/projects" className="text-sm font-medium text-brand hover:underline">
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