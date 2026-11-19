"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { EditableProject, UpdateProjectResult } from "@/lib/actions/project-edit";

const FILE_INPUTS = [
  { kind: "thesis", label: "Thesis (PDF, ≤ 50MB) *", accept: ".pdf" },
  { kind: "manual", label: "คู่มือโครงงาน (PDF, ≤ 50MB)", accept: ".pdf" },
  { kind: "source", label: "Source code (ZIP, ≤ 200MB)", accept: ".zip" },
  { kind: "slides", label: "Slides (PPTX, ≤ 100MB)", accept: ".pptx" },
  { kind: "video", label: "Demo video (MP4, ≤ 100MB)", accept: ".mp4" },
] as const;

const inputClass =
  "rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";

function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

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
    const form = event.currentTarget;
    const data = new FormData(form);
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

      <label className="flex flex-col gap-1 text-sm">
        ชื่อโครงงาน (ภาษาไทย) *
        <input name="titleTh" required defaultValue={project.titleTh} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        ชื่อโครงงาน (ภาษาอังกฤษ)
        <input name="titleEn" defaultValue={project.titleEn ?? ""} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        บทคัดย่อ *
        <textarea name="abstract" required rows={5} defaultValue={project.abstract} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Keywords (คั่นด้วยจุลภาค) *
        <input name="keywords" required defaultValue={project.keywords} className={inputClass} />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          ปีการศึกษา (พ.ศ.) *
          <input
            name="academicYear"
            type="number"
            required
            min={2500}
            max={2600}
            defaultValue={project.academicYear}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          ภาคเรียน *
          <select name="semester" required defaultValue={String(project.semester)} className={inputClass}>
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          สาขา *
          <select name="major" required defaultValue={project.major} className={inputClass}>
            <option value="CS">CS</option>
            <option value="IT">IT</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        อาจารย์ที่ปรึกษา
        <input name="advisor" defaultValue={project.advisor ?? ""} className={inputClass} />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">ผู้จัดทำ * (เพิ่มได้หลายคน)</legend>
        {authors.map((author, index) => (
          <div key={index} className="flex gap-2">
            <input
              value={author}
              onChange={(event) =>
                setAuthors((prev) => prev.map((a, i) => (i === index ? event.target.value : a)))
              }
              placeholder={`ชื่อ-สกุล ผู้จัดทำคนที่ ${index + 1}`}
              className={`${inputClass} flex-1`}
            />
            {authors.length > 1 && (
              <button
                type="button"
                onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== index))}
                className="rounded-md border border-zinc-300 px-3 text-sm dark:border-zinc-700"
              >
                ลบ
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setAuthors((prev) => [...prev, ""])}
          className="self-start rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
        >
          + เพิ่มผู้จัดทำ
        </button>
      </fieldset>

      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        ไฟล์: เลือกไฟล์ใหม่เฉพาะชนิดที่ต้องการเปลี่ยน — ไฟล์ใหม่จะทับไฟล์เดิมทันที
        (ไม่มีประวัติเวอร์ชัน) ชนิดที่ไม่เลือกจะคงไฟล์เดิมไว้
      </p>
      {FILE_INPUTS.map(({ kind, label, accept }) => {
        const current = currentFiles.get(kind);
        return (
          <label key={kind} className="flex flex-col gap-1 text-sm">
            {label}
            {current && (
              <span className="text-zinc-500 dark:text-zinc-400">
                ไฟล์ปัจจุบัน: {current.originalName} ({formatSize(current.size)})
              </span>
            )}
            <input
              name={`file_${kind}`}
              type="file"
              accept={accept}
              onChange={(event) =>
                setSelectedFiles((prev) => ({
                  ...prev,
                  [kind]: event.target.files?.[0]?.name ?? "",
                }))
              }
              className="text-sm"
            />
            {selectedFiles[kind] && (
              <span className="text-zinc-500 dark:text-zinc-400">
                ไฟล์ใหม่ที่จะทับ: {selectedFiles[kind]}
              </span>
            )}
          </label>
        );
      })}

      {showConsent && (
        <label className="flex items-start gap-2 text-sm">
          <input name="consent" type="checkbox" required defaultChecked className="mt-1" />
          <span>
            ข้าพเจ้ายินยอมให้เผยแพร่เอกสารและไฟล์ทั้งหมดของโครงงานนี้ต่อสาธารณะ
            เพื่อการศึกษาและใช้งานต่อ *
          </span>
        </label>
      )}

      {errors.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-md border border-red-300 p-3 text-sm text-red-600">
          {errors.map((error) => (
            <li key={error}>• {error}</li>
          ))}
        </ul>
      )}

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
