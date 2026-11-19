"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { searchProjects } from "@/lib/actions/search";
import type { ProjectSummary } from "@/lib/actions/projects";

const inputClass =
  "rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function SearchProjects() {
  const [q, setQ] = useState("");
  const [year, setYear] = useState("");
  const [major, setMajor] = useState("");
  const [advisor, setAdvisor] = useState("");
  const [results, setResults] = useState<ProjectSummary[] | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const found = await searchProjects({
      q,
      year: year ? Number.parseInt(year, 10) : undefined,
      major: major || undefined,
      advisor,
    });
    setResults(found);
    setPending(false);
  }

  return (
    <div>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="ค้นหาชื่อโครงงาน บทคัดย่อ keywords ผู้จัดทำ (ไทย/อังกฤษ)"
          className={inputClass}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            value={year}
            onChange={(event) => setYear(event.target.value)}
            type="number"
            placeholder="ปีการศึกษา (พ.ศ.)"
            className={inputClass}
          />
          <select value={major} onChange={(event) => setMajor(event.target.value)} className={inputClass}>
            <option value="">ทุกสาขา</option>
            <option value="CS">CS</option>
            <option value="IT">IT</option>
          </select>
          <input
            value={advisor}
            onChange={(event) => setAdvisor(event.target.value)}
            placeholder="อาจารย์ที่ปรึกษา"
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {pending ? "กำลังค้นหา…" : "ค้นหา"}
        </button>
      </form>

      {results !== null && (
        <div className="mt-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            พบ {results.length} โครงงาน
          </p>
          {results.length === 0 ? (
            <p className="mt-2 rounded-lg border border-dashed border-zinc-300 p-6 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
              ไม่พบโครงงานที่ตรงกับคำค้น
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-3">
              {results.map((project) => (
                <li
                  key={project.id}
                  className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
                >
                  <Link href={`/projects/${project.id}`} className="font-medium underline">
                    {project.titleTh}
                  </Link>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    ปีการศึกษา {project.academicYear}/{project.semester} · สาขา {project.major} ·
                    ดาวน์โหลด {project.downloadCount} ครั้ง
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}