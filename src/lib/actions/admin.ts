"use server";

import { asc, eq } from "drizzle-orm";
import { authErrorMessage } from "@/lib/auth/errors";
import { requireAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { projects, users } from "@/lib/db/schema";
import { loadAuthorNames, loadFileSummaries } from "@/lib/projects/load";

export type AdminResult = { ok: true } | { ok: false; error: string };

export type PendingProject = {
  id: number;
  titleTh: string;
  titleEn: string | null;
  abstract: string;
  keywords: string;
  academicYear: number;
  semester: number;
  major: "CS" | "IT";
  advisor: string | null;
  ownerEmail: string;
  createdAt: number;
  authors: string[];
  files: { kind: string; originalName: string; size: number }[];
};

function authErrorResult(error: unknown): AdminResult {
  return { ok: false, error: authErrorMessage(error) };
}

export async function listPendingProjects(): Promise<PendingProject[]> {
  await requireAdmin();
  const db = getDb();
  const rows = db
    .select({ project: projects, ownerEmail: users.email })
    .from(projects)
    .innerJoin(users, eq(projects.ownerId, users.id))
    .where(eq(projects.status, "pending"))
    .orderBy(asc(projects.createdAt), asc(projects.id))
    .all();

  return rows.map(({ project, ownerEmail }) => ({
    id: project.id,
    titleTh: project.titleTh,
    titleEn: project.titleEn,
    abstract: project.abstract,
    keywords: project.keywords,
    academicYear: project.academicYear,
    semester: project.semester,
    major: project.major,
    advisor: project.advisor,
    ownerEmail,
    createdAt: project.createdAt,
    authors: loadAuthorNames(project.id),
    files: loadFileSummaries(project.id),
  }));
}

export async function approveProject(projectId: number): Promise<AdminResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResult(error);
  }
  const db = getDb();
  if (!db.select().from(projects).where(eq(projects.id, projectId)).get()) {
    return { ok: false, error: "ไม่พบโครงงาน" };
  }
  db.update(projects)
    .set({ status: "approved", rejectionReason: null, updatedAt: Date.now() })
    .where(eq(projects.id, projectId))
    .run();
  return { ok: true };
}

export async function rejectProject(
  projectId: number,
  reason: string,
): Promise<AdminResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResult(error);
  }
  const trimmed = reason.trim();
  if (!trimmed) return { ok: false, error: "กรุณาระบุเหตุผลที่ปฏิเสธ" };

  const db = getDb();
  if (!db.select().from(projects).where(eq(projects.id, projectId)).get()) {
    return { ok: false, error: "ไม่พบโครงงาน" };
  }
  db.update(projects)
    .set({ status: "rejected", rejectionReason: trimmed, updatedAt: Date.now() })
    .where(eq(projects.id, projectId))
    .run();
  return { ok: true };
}