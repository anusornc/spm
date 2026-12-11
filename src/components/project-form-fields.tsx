"use client";

import { FILE_INPUTS } from "@/lib/labels";

export type MetadataDefaults = {
  titleTh?: string;
  titleEn?: string | null;
  abstract?: string;
  keywords?: string;
  academicYear?: number;
  semester?: number;
  major?: string;
  advisor?: string | null;
  githubUrl?: string | null;
};

export function MetadataFields({ defaults = {} }: { defaults?: MetadataDefaults }) {
  return (
    <>
      <label className="field-label">
        ชื่อโครงงาน (ภาษาไทย) *
        <input name="titleTh" required defaultValue={defaults.titleTh} className="input" />
      </label>
      <label className="field-label">
        ชื่อโครงงาน (ภาษาอังกฤษ)
        <input name="titleEn" defaultValue={defaults.titleEn ?? ""} className="input" />
      </label>
      <label className="field-label">
        บทคัดย่อ *
        <textarea
          name="abstract"
          required
          rows={5}
          defaultValue={defaults.abstract}
          className="input"
        />
      </label>
      <label className="field-label">
        Keywords (คั่นด้วยจุลภาค) *
        <input name="keywords" required defaultValue={defaults.keywords} className="input" />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="field-label">
          ปีการศึกษา (พ.ศ.) *
          <input
            name="academicYear"
            type="number"
            required
            min={2500}
            max={2600}
            placeholder="2568"
            defaultValue={defaults.academicYear}
            className="input"
          />
        </label>
        <label className="field-label">
          ภาคเรียน *
          <select
            name="semester"
            required
            defaultValue={String(defaults.semester ?? 1)}
            className="input"
          >
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label className="field-label">
          สาขา *
          <select name="major" required defaultValue={defaults.major ?? "CS"} className="input">
            <option value="CS">CS</option>
            <option value="IT">IT</option>
          </select>
        </label>
      </div>
      <label className="field-label">
        อาจารย์ที่ปรึกษา
        <input name="advisor" defaultValue={defaults.advisor ?? ""} className="input" />
      </label>
      <label className="field-label">
        ลิงก์ GitHub (ถ้ามี)
        <span className="hint">แปะลิงก์ repository ของโค้ดแหล่งที่มา (github.com เท่านั้น)</span>
        <input
          name="githubUrl"
          type="url"
          placeholder="https://github.com/username/repo"
          defaultValue={defaults.githubUrl ?? ""}
          className="input"
        />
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
            aria-label={`ผู้จัดทำคนที่ ${index + 1}`}
            className="input flex-1"
          />
          {authors.length > 1 && (
            <button
              type="button"
              onClick={() => onChange(authors.filter((_, i) => i !== index))}
              className="btn btn-secondary"
            >
              ลบ
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...authors, ""])}
        className="btn btn-secondary self-start"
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
        <p className="text-sm text-muted">
          ไฟล์: เลือกไฟล์ใหม่เฉพาะชนิดที่ต้องการเปลี่ยน — ไฟล์ใหม่จะทับไฟล์เดิมทันที
          (ไม่มีประวัติเวอร์ชัน) ชนิดที่ไม่เลือกจะคงไฟล์เดิมไว้
        </p>
      )}
      {FILE_INPUTS.map(({ kind, label, accept, required }) => {
        const current = currentFiles?.get(kind);
        return (
          <label key={kind} className="field-label">
            {label}
            {mode === "upload" && required ? " *" : ""}
            {current && (
              <span className="hint">
                ไฟล์ปัจจุบัน: {current.originalName} ({formatSize(current.size)})
              </span>
            )}
            <input
              name={`file_${kind}`}
              type="file"
              accept={accept}
              required={mode === "upload" && required}
              onChange={(event) => onSelect(kind, event.target.files?.[0]?.name ?? "")}
              className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-subtle file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink hover:file:bg-line"
            />
            {selectedFiles[kind] && (
              <span className="hint">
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
      <input name="consent" type="checkbox" required defaultChecked className="mt-1 size-4" />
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
    <ul className="flex flex-col gap-1 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
      {errors.map((error) => (
        <li key={error}>• {error}</li>
      ))}
    </ul>
  );
}