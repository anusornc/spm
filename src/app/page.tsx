import { Suspense } from "react";
import { connection } from "next/server";
import { listApprovedProjects } from "@/lib/actions/projects";
import {
  getPublicStats,
  listMostStarredProjects,
  listMostViewedProjects,
  listPopularProjects,
} from "@/lib/actions/public";
import type { ProjectSummary } from "@/lib/actions/projects";
import { SearchProjects } from "./search-projects";
import { ProjectCard } from "@/components/project-card";
import { DownloadIcon, EyeIcon, FolderIcon, SparklesIcon, StarIcon } from "@/components/icons";

const numberFormatter = new Intl.NumberFormat("th-TH");

function ProjectGrid({ projects, emptyText }: { projects: ProjectSummary[]; emptyText: string }) {
  if (projects.length === 0) {
    return <p className="empty-state mt-4">{emptyText}</p>;
  }
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </ul>
  );
}

async function LatestProjects() {
  await connection();
  const projects = await listApprovedProjects();
  return <ProjectGrid projects={projects} emptyText="ยังไม่มีโครงงานในคลัง — รอผลงานเข้าสู่ระบบ" />;
}

async function PopularProjects() {
  await connection();
  const projects = await listPopularProjects();
  return <ProjectGrid projects={projects} emptyText="ยังไม่มีโครงงานยอดนิยม" />;
}

async function MostViewedProjects() {
  await connection();
  const projects = await listMostViewedProjects();
  return <ProjectGrid projects={projects} emptyText="ยังไม่มีโครงงานที่ถูกดู" />;
}

async function MostStarredProjects() {
  await connection();
  const projects = await listMostStarredProjects();
  return <ProjectGrid projects={projects} emptyText="ยังไม่มีโครงงานที่ได้ดาว" />;
}

async function HeroStats() {
  await connection();
  const stats = await getPublicStats();
  return (
    <dl className="mt-9 flex flex-wrap justify-center gap-3">
      <div className="glass flex items-center gap-3 rounded-2xl px-5 py-3">
        <FolderIcon className="size-5 text-brand" />
        <div className="text-left">
          <dt className="text-xs text-muted">โครงงานในคลัง</dt>
          <dd className="stat-number text-xl">{numberFormatter.format(stats.projects)}</dd>
        </div>
      </div>
      <div className="glass flex items-center gap-3 rounded-2xl px-5 py-3">
        <DownloadIcon className="size-5 text-brand" />
        <div className="text-left">
          <dt className="text-xs text-muted">ยอดดาวน์โหลดรวม</dt>
          <dd className="stat-number text-xl">{numberFormatter.format(stats.downloads)}</dd>
        </div>
      </div>
    </dl>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      <section className="relative overflow-hidden">
        <div className="aurora" aria-hidden>
          <div className="aurora-blob aurora-blob-1" />
          <div className="aurora-blob aurora-blob-2" />
          <div className="aurora-blob aurora-blob-3" />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-16 text-center sm:pt-24">
          <span className="hero-pill">
            <SparklesIcon className="size-4" />
            คลังโครงงานออนไลน์ · CS/IT
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            ผลงานรุ่นพี่
            <br />
            <span className="gradient-text">พร้อมให้ค้นพบ</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted sm:text-lg">
            รวมโครงงานที่เสร็จแล้วของนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ —
            สืบค้น เปิดอ่าน และดาวน์โหลดได้ฟรี ไม่ต้องสมัครสมาชิก
          </p>
          <Suspense fallback={null}>
            <HeroStats />
          </Suspense>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <section className="glass relative z-10 -mt-10 rounded-3xl p-5 shadow-lg sm:p-7">
          <h2 className="text-lg font-semibold">ค้นหาโครงงาน</h2>
          <SearchProjects />
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-bold">โครงงานล่าสุด</h2>
          <Suspense fallback={<p className="mt-4 text-muted">กำลังโหลด…</p>}>
            <LatestProjects />
          </Suspense>
        </section>

        <section className="mt-14">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <DownloadIcon className="size-6 text-brand" />
            โครงงานยอดนิยม
          </h2>
          <Suspense fallback={<p className="mt-4 text-muted">กำลังโหลด…</p>}>
            <PopularProjects />
          </Suspense>
        </section>

        <section className="mt-14">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <EyeIcon className="size-6 text-brand" />
            โครงงานที่ถูกดูมากที่สุด
          </h2>
          <Suspense fallback={<p className="mt-4 text-muted">กำลังโหลด…</p>}>
            <MostViewedProjects />
          </Suspense>
        </section>

        <section className="mt-14">
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <StarIcon className="size-6 text-brand" />
            โครงงานที่ได้ดาวมากที่สุด
          </h2>
          <Suspense fallback={<p className="mt-4 text-muted">กำลังโหลด…</p>}>
            <MostStarredProjects />
          </Suspense>
        </section>
      </div>
    </main>
  );
}