"use server";

import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { loadAuthorNames, loadPublicFiles, projectSummaryColumns } from "@/lib/projects/load";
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
  githubUrl: string | null;
  downloadCount: number;
  viewCount: number;
  starCount: number;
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
    githubUrl: project.githubUrl,
    downloadCount: project.downloadCount,
    viewCount: project.viewCount,
    starCount: project.starCount,
    createdAt: project.createdAt,
    authors: loadAuthorNames(project.id),
    files: loadPublicFiles(project.id),
  };
}

export async function getPublicStats(): Promise<{ projects: number; downloads: number }> {
  const row = getDb()
    .select({
      projects: sql<number>`count(*)`,
      downloads: sql<number>`coalesce(sum(${projects.downloadCount}), 0)`,
    })
    .from(projects)
    .where(eq(projects.status, "approved"))
    .get();
  return {
    projects: Number(row?.projects ?? 0),
    downloads: Number(row?.downloads ?? 0),
  };
}

export async function listPopularProjects(limit = 12): Promise<ProjectSummary[]> {
  return getDb()
    .select(projectSummaryColumns)
    .from(projects)
    .where(eq(projects.status, "approved"))
    .orderBy(desc(projects.downloadCount), desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .all();
}

export async function listMostViewedProjects(limit = 12): Promise<ProjectSummary[]> {
  return getDb()
    .select(projectSummaryColumns)
    .from(projects)
    .where(eq(projects.status, "approved"))
    .orderBy(desc(projects.viewCount), desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .all();
}

export async function listMostStarredProjects(limit = 12): Promise<ProjectSummary[]> {
  return getDb()
    .select(projectSummaryColumns)
    .from(projects)
    .where(eq(projects.status, "approved"))
    .orderBy(desc(projects.starCount), desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .all();
}