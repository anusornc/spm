import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { listApprovedProjects } from "@/lib/actions/projects";
import { listPopularProjects } from "@/lib/actions/public";
import type { ProjectSummary } from "@/lib/actions/projects";
import { SearchProjects } from "./search-projects";

function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  if (projects.length === 0) {
    return <p className="empty-state mt-4">ยังไม่มีโครงงานในคลัง — รอผลงานเข้าสู่ระบบ</p>;
  }
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {projects.map((project) => (
        <li key={project.id} className="card card-link p-4">
          <Link href={`/projects/${project.id}`} className="font-medium hover:text-brand">
            {project.titleTh}
          </Link>
          {project.titleEn && <p className="text-sm text-muted">{project.titleEn}</p>}
          <p className="mt-2 text-sm text-muted">
            ปี {project.academicYear}/{project.semester} · สาขา {project.major} · ดาวน์โหลด{" "}
            {project.downloadCount} ครั้ง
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
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
      <section className="py-6 text-center sm:py-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">คลังโครงงาน CS/IT</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted">
          แหล่งรวมโครงงานที่เสร็จแล้วของนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ —
          สืบค้น เปิดอ่าน และดาวน์โหลดได้โดยไม่ต้องสมัครสมาชิก
        </p>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">ค้นหาโครงงาน</h2>
        <SearchProjects />
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">โครงงานล่าสุด</h2>
        <Suspense fallback={<p className="mt-4 text-muted">กำลังโหลด…</p>}>
          <LatestProjects />
        </Suspense>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">โครงงานยอดนิยม</h2>
        <Suspense fallback={<p className="mt-4 text-muted">กำลังโหลด…</p>}>
          <PopularProjects />
        </Suspense>
      </section>
    </main>
  );
}