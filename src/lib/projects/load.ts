import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";
import type { FileKind } from "./validation";

export type ProjectRow = typeof projects.$inferSelect;

export function findProjectById(projectId: number): ProjectRow | null {
  if (!Number.isInteger(projectId) || projectId <= 0) return null;
  return getDb().select().from(projects).where(eq(projects.id, projectId)).get() ?? null;
}

export function loadAuthorNames(projectId: number): string[] {
  return getDb()
    .select()
    .from(projectAuthors)
    .where(eq(projectAuthors.projectId, projectId))
    .orderBy(asc(projectAuthors.position))
    .all()
    .map((author) => author.name);
}

export function loadFileSummaries(
  projectId: number,
): { kind: FileKind; originalName: string; size: number }[] {
  return getDb()
    .select({ kind: files.kind, originalName: files.originalName, size: files.size })
    .from(files)
    .where(eq(files.projectId, projectId))
    .orderBy(asc(files.id))
    .all();
}

export function loadPublicFiles(
  projectId: number,
): { id: number; kind: string; originalName: string; size: number; mime: string }[] {
  return getDb()
    .select({
      id: files.id,
      kind: files.kind,
      originalName: files.originalName,
      size: files.size,
      mime: files.mime,
    })
    .from(files)
    .where(eq(files.projectId, projectId))
    .orderBy(asc(files.id))
    .all();
}

export const projectSummaryColumns = {
  id: projects.id,
  titleTh: projects.titleTh,
  titleEn: projects.titleEn,
  academicYear: projects.academicYear,
  semester: projects.semester,
  major: projects.major,
  downloadCount: projects.downloadCount,
  viewCount: projects.viewCount,
  starCount: projects.starCount,
  createdAt: projects.createdAt,
};