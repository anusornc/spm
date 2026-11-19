import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { listApprovedProjects } from "@/lib/actions/projects";
import { listPopularProjects } from "@/lib/actions/public";
import type { ProjectSummary } from "@/lib/actions/projects";
import { SearchProjects } from "./search-projects";

function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  if (projects.length === 0) {
    return (
      <p className="mt-4 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        ยังไม่มีโครงงานในคลัง — รอผลงานเข้าสู่ระบบ
      </p>
    );
  }
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {projects.map((project) => (
        <li
          key={project.id}
          className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
        >
          <Link href={`/projects/${project.id}`} className="font-medium underline">
            {project.titleTh}
          </Link>
          {project.titleEn && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{project.titleEn}</p>
          )}
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            ปีการศึกษา {project.academicYear}/{project.semester} · สาขา {project.major} ·
            ดาวน์โหลด {project.downloadCount} ครั้ง
          </p>
        </li>
      ))}
    </ul>
  );
}

async function LatestProjects() {
  await connection();
  const projects = await listApprovedProjects();
  return <ProjectList projects={projects} />;
}

async function PopularProjects() {
  await connection();
  const projects = await listPopularProjects();
  return <ProjectList projects={projects} />;
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">SPM — คลังโครงงาน CS/IT</h1>
        <nav className="flex gap-3 text-sm">
          <Link href="/login" className="underline">
            เข้าสู่ระบบ
          </Link>
          <Link href="/register" className="underline">
            สมัครสมาชิก
          </Link>
        </nav>
      </div>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">
        คลังโครงงานที่เสร็จแล้วของนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ
        สืบค้นและดาวน์โหลดเอกสารได้โดยไม่ต้องสมัครสมาชิก
      </p>
      <section className="mt-10">
        <h2 className="text-xl font-semibold">ค้นหาโครงงาน</h2>
        <SearchProjects />
      </section>
      <section className="mt-10">
        <h2 className="text-xl font-semibold">โครงงานล่าสุด</h2>
        <Suspense
          fallback={<p className="mt-4 text-zinc-500 dark:text-zinc-400">กำลังโหลด…</p>}
        >
          <LatestProjects />
        </Suspense>
      </section>
      <section className="mt-10">
        <h2 className="text-xl font-semibold">โครงงานยอดนิยม</h2>
        <Suspense
          fallback={<p className="mt-4 text-zinc-500 dark:text-zinc-400">กำลังโหลด…</p>}
        >
          <PopularProjects />
        </Suspense>
      </section>
    </main>
  );
}