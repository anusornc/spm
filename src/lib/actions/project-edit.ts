"use server";

import { AuthError, requireUser } from "@/lib/auth/guards";
import { applyProjectEdit, type UpdateProjectResult } from "@/lib/projects/edit-core";
import {
  findProjectById,
  loadAuthorNames,
  loadFileSummaries,
  type ProjectRow,
} from "@/lib/projects/load";
import type { FileKind } from "@/lib/projects/validation";

export type { UpdateProjectResult };

export type EditableProject = {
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
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  authors: string[];
  files: { kind: FileKind; originalName: string; size: number }[];
};

const NOT_FOUND = "ไม่พบโครงงาน";
const NOT_OWNER = "คุณไม่มีสิทธิ์แก้ไขโครงงานนี้";

export async function loadEditableProject(project: ProjectRow): Promise<EditableProject> {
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
    status: project.status,
    rejectionReason: project.rejectionReason,
    authors: loadAuthorNames(project.id),
    files: loadFileSummaries(project.id),
  };
}

/**
 * โหลดข้อมูลโครงงานสำหรับฟอร์มแก้ไข — เฉพาะเจ้าของเท่านั้น
 * guest: throw AuthError("กรุณาเข้าสู่ระบบ"), คนอื่น: throw AuthError(NOT_OWNER)
 */
export async function getProjectForEdit(projectId: number): Promise<EditableProject> {
  const user = await requireUser();
  const project = findProjectById(projectId);
  if (!project) throw new Error(NOT_FOUND);
  if (project.ownerId !== user.id) throw new AuthError(NOT_OWNER);
  return loadEditableProject(project);
}

/**
 * เจ้าของแก้โครงงานตัวเอง — ไฟล์ที่แนบมาทับไฟล์เดิมของ kind เดียวกัน,
 * kind ที่ไม่แนบมาคงไฟล์เดิม, ต้องมี thesis เหลืออยู่เสมอ
 * สถานะหลังแก้: pending เสมอ (approved → รออนุมัติใหม่, rejected → ส่งใหม่)
 */
export async function updateProject(
  projectId: number,
  formData: FormData,
): Promise<UpdateProjectResult> {
  let owner;
  try {
    owner = await requireUser();
  } catch {
    return { ok: false, errors: ["กรุณาเข้าสู่ระบบ"] };
  }

  const project = findProjectById(projectId);
  if (!project) return { ok: false, errors: [NOT_FOUND] };
  if (project.ownerId !== owner.id) return { ok: false, errors: [NOT_OWNER] };

  return applyProjectEdit(project, formData, { requireConsent: true, resetToPending: true });
}