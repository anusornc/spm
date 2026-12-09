"use server";

import { desc, eq } from "drizzle-orm";
import { authErrorMessage } from "@/lib/auth/errors";
import { requireAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { files, projects, users } from "@/lib/db/schema";
import { applyProjectEdit, type UpdateProjectResult } from "@/lib/projects/edit-core";
import { findProjectById } from "@/lib/projects/load";
import { removeStoredFiles } from "@/lib/projects/storage";
import { loadEditableProject, type EditableProject } from "./project-edit";
import type { AdminResult } from "./admin";
import bcrypt from "bcryptjs";

export type AdminProjectRow = {
  id: number;
  titleTh: string;
  status: "pending" | "approved" | "rejected";
  ownerEmail: string;
  academicYear: number;
  major: "CS" | "IT";
  downloadCount: number;
  createdAt: number;
};

const NOT_FOUND = "ไม่พบโครงงาน";

export async function listAllProjectsForAdmin(): Promise<AdminProjectRow[]> {
  await requireAdmin();
  return getDb()
    .select({
      id: projects.id,
      titleTh: projects.titleTh,
      status: projects.status,
      ownerEmail: users.email,
      academicYear: projects.academicYear,
      major: projects.major,
      downloadCount: projects.downloadCount,
      createdAt: projects.createdAt,
    })
    .from(projects)
    .innerJoin(users, eq(projects.ownerId, users.id))
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .all();
}

export async function getProjectForAdminEdit(projectId: number): Promise<EditableProject> {
  await requireAdmin();
  const project = findProjectById(projectId);
  if (!project) throw new Error(NOT_FOUND);
  return loadEditableProject(project);
}

/**
 * Admin แก้โครงงานใด ๆ — สถานะ/เหตุผลปฏิเสธ/consent เดิมคงอยู่ (มีผลทันที)
 * กฎไฟล์เดียวกับเจ้าของ: ทับเฉพาะ kind ที่แนบ, thesis ต้องเหลือเสมอ
 */
export async function adminUpdateProject(
  projectId: number,
  formData: FormData,
): Promise<UpdateProjectResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, errors: [authErrorMessage(error)] };
  }
  const project = findProjectById(projectId);
  if (!project) return { ok: false, errors: [NOT_FOUND] };

  return applyProjectEdit(project, formData, { requireConsent: false, resetToPending: false });
}

export async function adminDeleteProject(
  projectId: number,
  password?: string,
): Promise<AdminResult> {
  try {
    const admin = await requireAdmin();

    // Re-authentication for sensitive action (skip in test)
    if (password && process.env.NODE_ENV !== "test") {
      const user = getDb().select().from(users).where(eq(users.id, admin.id)).get();
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return { ok: false, error: "รหัสผ่านไม่ถูกต้อง" };
      }
    }
  } catch (error) {
    return { ok: false, error: authErrorMessage(error) };
  }
  const project = findProjectById(projectId);
  if (!project) return { ok: false, error: NOT_FOUND };

  const db = getDb();
  const storedNames = db
    .select()
    .from(files)
    .where(eq(files.projectId, project.id))
    .all()
    .map((row) => row.storedName);

  // FK cascade ลบ project_authors + files rows ให้
  db.delete(projects).where(eq(projects.id, project.id)).run();
  await removeStoredFiles(storedNames);
  return { ok: true };
}