"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { searchProjects } from "@/lib/actions/search";
import type { ProjectSummary } from "@/lib/actions/projects";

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
          aria-label="คำค้นหา"
          className="input"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            value={year}
            onChange={(event) => setYear(event.target.value)}
            type="number"
            placeholder="ปีการศึกษา (พ.ศ.)"
            aria-label="กรองตามปีการศึกษา"
            className="input"
          />
          <select
            value={major}
            onChange={(event) => setMajor(event.target.value)}
            aria-label="กรองตามสาขา"
            className="input"
          >
            <option value="">ทุกสาขา</option>
            <option value="CS">CS</option>
            <option value="IT">IT</option>
          </select>
          <input
            value={advisor}
            onChange={(event) => setAdvisor(event.target.value)}
            placeholder="อาจารย์ที่ปรึกษา"
            aria-label="กรองตามอาจารย์ที่ปรึกษา"
            className="input"
          />
        </div>
        <button type="submit" disabled={pending} className="btn btn-primary self-start">
          {pending ? "กำลังค้นหา…" : "ค้นหา"}
        </button>
      </form>

      {results !== null && (
        <div className="mt-5">
          <p className="text-sm text-muted">พบ {results.length} โครงงาน</p>
          {results.length === 0 ? (
            <p className="empty-state mt-3">ไม่พบโครงงานที่ตรงกับคำค้น</p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {results.map((project) => (
                <li key={project.id} className="card card-link p-4">
                  <Link href={`/projects/${project.id}`} className="font-medium hover:text-brand">
                    {project.titleTh}
                  </Link>
                  <p className="mt-2 text-sm text-muted">
                    ปี {project.academicYear}/{project.semester} · สาขา {project.major} ·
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