"use client";

import { FILE_INPUTS } from "@/lib/labels";

export const inputClass =
  "rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";

export type MetadataDefaults = {
  titleTh?: string;
  titleEn?: string | null;
  abstract?: string;
  keywords?: string;
  academicYear?: number;
  semester?: number;
  major?: string;
  advisor?: string | null;
};

export function MetadataFields({ defaults = {} }: { defaults?: MetadataDefaults }) {
  return (
    <>
      <label className="flex flex-col gap-1 text-sm">
        ชื่อโครงงาน (ภาษาไทย) *
        <input name="titleTh" required defaultValue={defaults.titleTh} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        ชื่อโครงงาน (ภาษาอังกฤษ)
        <input name="titleEn" defaultValue={defaults.titleEn ?? ""} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        บทคัดย่อ *
        <textarea
          name="abstract"
          required
          rows={5}
          defaultValue={defaults.abstract}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Keywords (คั่นด้วยจุลภาค) *
        <input name="keywords" required defaultValue={defaults.keywords} className={inputClass} />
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
            placeholder="2568"
            defaultValue={defaults.academicYear}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          ภาคเรียน *
          <select
            name="semester"
            required
            defaultValue={String(defaults.semester ?? 1)}
            className={inputClass}
          >
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          สาขา *
          <select
            name="major"
            required
            defaultValue={defaults.major ?? "CS"}
            className={inputClass}
          >
            <option value="CS">CS</option>
            <option value="IT">IT</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        อาจารย์ที่ปรึกษา
        <input name="advisor" defaultValue={defaults.advisor ?? ""} className={inputClass} />
      </label>
    </>
  );
}

export function AuthorsFieldset({
  authors,
  onChange,
}: {
  authors: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">ผู้จัดทำ * (เพิ่มได้หลายคน)</legend>
      {authors.map((author, index) => (
        <div key={index} className="flex gap-2">
          <input
            value={author}
            onChange={(event) =>
              onChange(authors.map((a, i) => (i === index ? event.target.value : a)))
            }
            placeholder={`ชื่อ-สกุล ผู้จัดทำคนที่ ${index + 1}`}
            className={`${inputClass} flex-1`}
          />
          {authors.length > 1 && (
            <button
              type="button"
              onClick={() => onChange(authors.filter((_, i) => i !== index))}
              className="rounded-md border border-zinc-300 px-3 text-sm dark:border-zinc-700"
            >
              ลบ
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...authors, ""])}
        className="self-start rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
      >
        + เพิ่มผู้จัดทำ
      </button>
    </fieldset>
  );
}

function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileInputs({
  mode,
  currentFiles,
  selectedFiles,
  onSelect,
}: {
  mode: "upload" | "edit";
  currentFiles?: Map<string, { originalName: string; size: number }>;
  selectedFiles: Record<string, string>;
  onSelect: (kind: string, name: string) => void;
}) {
  return (
    <>
      {mode === "edit" && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          ไฟล์: เลือกไฟล์ใหม่เฉพาะชนิดที่ต้องการเปลี่ยน — ไฟล์ใหม่จะทับไฟล์เดิมทันที
          (ไม่มีประวัติเวอร์ชัน) ชนิดที่ไม่เลือกจะคงไฟล์เดิมไว้
        </p>
      )}
      {FILE_INPUTS.map(({ kind, label, accept, required }) => {
        const current = currentFiles?.get(kind);
        return (
          <label key={kind} className="flex flex-col gap-1 text-sm">
            {label}
            {mode === "upload" && required ? " *" : ""}
            {current && (
              <span className="text-zinc-500 dark:text-zinc-400">
                ไฟล์ปัจจุบัน: {current.originalName} ({formatSize(current.size)})
              </span>
            )}
            <input
              name={`file_${kind}`}
              type="file"
              accept={accept}
              required={mode === "upload" && required}
              onChange={(event) => onSelect(kind, event.target.files?.[0]?.name ?? "")}
              className="text-sm"
            />
            {selectedFiles[kind] && (
              <span className="text-zinc-500 dark:text-zinc-400">
                {mode === "edit" ? "ไฟล์ใหม่ที่จะทับ: " : "เลือกแล้ว: "}
                {selectedFiles[kind]}
              </span>
            )}
          </label>
        );
      })}
    </>
  );
}

export function ConsentCheckbox() {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input name="consent" type="checkbox" required defaultChecked className="mt-1" />
      <span>
        ข้าพเจ้ายินยอมให้เผยแพร่เอกสารและไฟล์ทั้งหมดของโครงงานนี้ต่อสาธารณะ
        เพื่อการศึกษาและใช้งานต่อ *
      </span>
    </label>
  );
}

export function FormErrors({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 rounded-md border border-red-300 p-3 text-sm text-red-600">
      {errors.map((error) => (
        <li key={error}>• {error}</li>
      ))}
    </ul>
  );
}