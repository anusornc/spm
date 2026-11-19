"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createProject } from "@/lib/actions/projects";

const FILE_INPUTS = [
  { kind: "thesis", label: "Thesis (PDF, ≤ 50MB) *", accept: ".pdf" },
  { kind: "manual", label: "คู่มือโครงงาน (PDF, ≤ 50MB)", accept: ".pdf" },
  { kind: "source", label: "Source code (ZIP, ≤ 200MB)", accept: ".zip" },
  { kind: "slides", label: "Slides (PPTX, ≤ 100MB)", accept: ".pptx" },
  { kind: "video", label: "Demo video (MP4, ≤ 100MB)", accept: ".mp4" },
] as const;

const inputClass =
  "rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";

export function UploadForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [authors, setAuthors] = useState<string[]>([""]);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, string>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    data.delete("authors");
    for (const author of authors) {
      if (author.trim()) data.append("authors", author.trim());
    }
    setPending(true);
    setErrors([]);
    const result = await createProject(data);
    setPending(false);
    if (result.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setErrors(result.errors);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        ชื่อโครงงาน (ภาษาไทย) *
        <input name="titleTh" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        ชื่อโครงงาน (ภาษาอังกฤษ)
        <input name="titleEn" className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        บทคัดย่อ *
        <textarea name="abstract" required rows={5} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Keywords (คั่นด้วยจุลภาค) *
        <input name="keywords" required className={inputClass} />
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
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          ภาคเรียน *
          <select name="semester" required defaultValue="1" className={inputClass}>
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          สาขา *
          <select name="major" required defaultValue="CS" className={inputClass}>
            <option value="CS">CS</option>
            <option value="IT">IT</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        อาจารย์ที่ปรึกษา
        <input name="advisor" className={inputClass} />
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

      {FILE_INPUTS.map(({ kind, label, accept }) => (
        <label key={kind} className="flex flex-col gap-1 text-sm">
          {label}
          <input
            name={`file_${kind}`}
            type="file"
            accept={accept}
            required={kind === "thesis"}
            onChange={(event) =>
              setSelectedFiles((prev) => ({
                ...prev,
                [kind]: event.target.files?.[0]?.name ?? "",
              }))
            }
            className="text-sm"
          />
          {selectedFiles[kind] && (
            <span className="text-zinc-500 dark:text-zinc-400">เลือกแล้ว: {selectedFiles[kind]}</span>
          )}
        </label>
      ))}

      <label className="flex items-start gap-2 text-sm">
        <input name="consent" type="checkbox" required className="mt-1" />
        <span>
          ข้าพเจ้ายินยอมให้เผยแพร่เอกสารและไฟล์ทั้งหมดของโครงงานนี้ต่อสาธารณะ
          เพื่อการศึกษาและใช้งานต่อ *
        </span>
      </label>

      {errors.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-md border border-red-300 p-3 text-sm text-red-600">
          {errors.map((error) => (
            <li key={error}>• {error}</li>
          ))}
        </ul>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "กำลังอัปโหลด…" : "อัปโหลดโครงงาน"}
      </button>
    </form>
  );
}