"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { EditableProject, UpdateProjectResult } from "@/lib/actions/project-edit";
import {
  AuthorsFieldset,
  ConsentCheckbox,
  FileInputs,
  FormErrors,
  MetadataFields,
} from "@/components/project-form-fields";

export function EditForm({
  project,
  onSave,
  redirectAfterSave,
  warnReapproval = true,
  showConsent = true,
}: {
  project: EditableProject;
  onSave: (projectId: number, formData: FormData) => Promise<UpdateProjectResult>;
  redirectAfterSave: string;
  warnReapproval?: boolean;
  showConsent?: boolean;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [authors, setAuthors] = useState<string[]>(
    project.authors.length > 0 ? project.authors : [""],
  );
  const [selectedFiles, setSelectedFiles] = useState<Record<string, string>>({});

  const needsReapproval = warnReapproval && project.status === "approved";
  const currentFiles = new Map(project.files.map((file) => [file.kind, file] as const));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // โครงงาน approved: ต้องยืนยันก่อนบันทึก เพราะจะกลับสถานะรออนุมัติ
    if (needsReapproval && !confirming) {
      setConfirming(true);
      return;
    }
    const data = new FormData(event.currentTarget);
    data.delete("authors");
    for (const author of authors) {
      if (author.trim()) data.append("authors", author.trim());
    }
    setPending(true);
    setErrors([]);
    const result = await onSave(project.id, data);
    setPending(false);
    if (result.ok) {
      router.push(redirectAfterSave);
      router.refresh();
    } else {
      setErrors(result.errors);
      setConfirming(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
      {needsReapproval && (
        <p className="rounded-md border border-amber-400 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          ⚠️ โครงงานนี้ได้รับอนุมัติแล้ว การแก้ไขจะทำให้สถานะกลับเป็น
          &quot;รออนุมัติ&quot; และต้องผ่านการอนุมัติใหม่ก่อนจึงจะแสดงสาธารณะ
        </p>
      )}
      {project.status === "rejected" && project.rejectionReason && (
        <p className="rounded-md border border-red-300 p-3 text-sm text-red-600">
          เหตุผลที่ถูกปฏิเสธ: {project.rejectionReason}
          {warnReapproval && " — แก้ไขแล้วบันทึกเพื่อส่งเข้าคิวใหม่"}
        </p>
      )}

      <MetadataFields defaults={project} />
      <AuthorsFieldset authors={authors} onChange={setAuthors} />
      <FileInputs
        mode="edit"
        currentFiles={currentFiles}
        selectedFiles={selectedFiles}
        onSelect={(kind, name) => setSelectedFiles((prev) => ({ ...prev, [kind]: name }))}
      />
      {showConsent && <ConsentCheckbox />}
      <FormErrors errors={errors} />

      {confirming && (
        <div className="flex flex-col gap-2 rounded-md border border-amber-400 p-3 text-sm">
          <p className="font-medium text-amber-800 dark:text-amber-200">
            ยืนยันการแก้ไข? โครงงานจะกลับสถานะ &quot;รออนุมัติ&quot;
            และจะไม่แสดงสาธารณะจนกว่าผู้ดูแลระบบจะอนุมัติใหม่
          </p>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="self-start rounded-md border border-zinc-300 px-3 py-1.5 dark:border-zinc-700"
          >
            ยกเลิก
          </button>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending
          ? "กำลังบันทึก…"
          : confirming
            ? "ยืนยันการแก้ไข (กลับสถานะรออนุมัติ)"
            : "บันทึกการแก้ไข"}
      </button>
    </form>
  );
}