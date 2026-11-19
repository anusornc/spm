"use server";

import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { projects } from "@/lib/db/schema";

export type ProjectSummary = {
  id: number;
  titleTh: string;
  titleEn: string | null;
  academicYear: number;
  semester: number;
  major: "CS" | "IT";
  downloadCount: number;
  createdAt: number;
};

export async function listApprovedProjects(limit = 24): Promise<ProjectSummary[]> {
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
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .all();
}