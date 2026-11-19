"use server";

import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";
import type { ProjectSummary } from "./projects";

export type ProjectDetail = {
  id: number;
  titleTh: string;
  titleEn: string | null;
  abstract: string;
  keywords: string;
  academicYear: number;
  semester: number;
  major: "CS" | "IT";
  advisor: string | null;
  downloadCount: number;
  createdAt: number;
  authors: string[];
  files: { id: number; kind: string; originalName: string; size: number; mime: string }[];
};

export async function getProjectDetail(projectId: number): Promise<ProjectDetail | null> {
  const db = getDb();
  const project = db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.status, "approved")))
    .get();
  if (!project) return null;

  return {
    id: project.id,
    titleTh: project.titleTh,
    titleEn: project.titleEn,
    abstract: project.abstract,
    keywords: project.keywords,
    academicYear: project.academicYear,
    semester: project.semester,
    major: project.major,
    advisor: project.advisor,
    downloadCount: project.downloadCount,
    createdAt: project.createdAt,
    authors: db
      .select()
      .from(projectAuthors)
      .where(eq(projectAuthors.projectId, project.id))
      .orderBy(asc(projectAuthors.position))
      .all()
      .map((author) => author.name),
    files: db
      .select({
        id: files.id,
        kind: files.kind,
        originalName: files.originalName,
        size: files.size,
        mime: files.mime,
      })
      .from(files)
      .where(eq(files.projectId, project.id))
      .all(),
  };
}

export async function listPopularProjects(limit = 12): Promise<ProjectSummary[]> {
  return getDb()
    .select({
      id: projects.id,
      titleTh: projects.titleTh,
      titleEn: projects.titleEn,
      academicYear: projects.academicYear,
      semester: projects.semester,
      major: projects.major,
      downloadCount: projects.downloadCount,
      createdAt: projects.createdAt,
    })
    .from(projects)
    .where(eq(projects.status, "approved"))
    .orderBy(desc(projects.downloadCount), desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .all();
}