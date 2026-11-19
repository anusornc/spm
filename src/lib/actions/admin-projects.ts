"use server";

import { and, desc, eq } from "drizzle-orm";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects, users } from "@/lib/db/schema";
import { parseMetadata } from "@/lib/projects/form-data";
import {
  saveUpload,
  removeStoredFiles,
  type StoredFile,
} from "@/lib/projects/storage";
import {
  FILE_KINDS,
  validateFiles,
  validateMetadata,
  type UploadEntry,
} from "@/lib/projects/validation";
import {
  loadEditableProject,
  type EditableProject,
  type UpdateProjectResult,
} from "./project-edit";
import type { AdminResult } from "./admin";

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

function findProject(projectId: number) {
  if (!Number.isInteger(projectId) || projectId <= 0) return null;
  return getDb().select().from(projects).where(eq(projects.id, projectId)).get() ?? null;
}

function authError(error: unknown): string {
  return error instanceof AuthError ? error.message : "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง";
}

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
  const project = findProject(projectId);
  if (!project) throw new Error(NOT_FOUND);
  return loadEditableProject(project);
}

/**
 * Admin แก้โครงงานใด ๆ — สถานะ/เหตุผลปฏิเสธ/consent เดิมคงอยู่ (มีผลทันที)
 * ไฟล์: kind ที่แนบมาทับไฟล์เดิม, kind ที่ไม่แนบมาคงไว้, ต้องมี thesis เหลือเสมอ
 */
export async function adminUpdateProject(
  projectId: number,
  formData: FormData,
): Promise<UpdateProjectResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, errors: [authError(error)] };
  }
  const project = findProject(projectId);
  if (!project) return { ok: false, errors: [NOT_FOUND] };

  const meta = parseMetadata(formData);
  const errors = validateMetadata(meta);

  const entries: UploadEntry[] = [];
  for (const kind of FILE_KINDS) {
    const value = formData.get(`file_${kind}`);
    if (value instanceof File && value.size > 0) entries.push({ kind, file: value });
  }

  const db = getDb();
  const existingFiles = db.select().from(files).where(eq(files.projectId, project.id)).all();
  const replacedKinds = new Set(entries.map((entry) => entry.kind));
  const keptEntries: UploadEntry[] = existingFiles
    .filter((row) => !replacedKinds.has(row.kind))
    .map((row) => ({
      kind: row.kind,
      file: new File([], row.originalName, { type: row.mime }),
    }));
  errors.push(...validateFiles([...entries, ...keptEntries]));
  if (errors.length > 0) return { ok: false, errors };

  const oldStoredNames = existingFiles
    .filter((row) => replacedKinds.has(row.kind))
    .map((row) => row.storedName);

  const stored: StoredFile[] = [];
  try {
    for (const { kind, file } of entries) {
      stored.push(await saveUpload(file, kind));
    }
    db.transaction((tx) => {
      tx.update(projects)
        .set({
          titleTh: meta.titleTh,
          titleEn: meta.titleEn,
          abstract: meta.abstract,
          keywords: meta.keywords,
          academicYear: meta.academicYear,
          semester: meta.semester,
          major: meta.major,
          advisor: meta.advisor,
          updatedAt: Date.now(),
        })
        .where(eq(projects.id, project.id))
        .run();
      tx.delete(projectAuthors).where(eq(projectAuthors.projectId, project.id)).run();
      meta.authors.forEach((name, position) => {
        tx.insert(projectAuthors).values({ projectId: project.id, name, position }).run();
      });
      for (const file of stored) {
        tx.delete(files)
          .where(and(eq(files.projectId, project.id), eq(files.kind, file.kind)))
          .run();
        tx.insert(files)
          .values({
            projectId: project.id,
            kind: file.kind,
            originalName: file.originalName,
            storedName: file.storedName,
            size: file.size,
            mime: file.mime,
          })
          .run();
      }
    });
  } catch {
    await removeStoredFiles(stored.map((file) => file.storedName));
    return { ok: false, errors: ["บันทึกการแก้ไขไม่สำเร็จ กรุณาลองอีกครั้ง"] };
  }

  await removeStoredFiles(oldStoredNames);
  return { ok: true };
}

export async function adminDeleteProject(projectId: number): Promise<AdminResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, error: authError(error) };
  }
  const project = findProject(projectId);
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