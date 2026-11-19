"use server";

import { and, asc, eq } from "drizzle-orm";
import { AuthError, requireUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";
import {
  saveUpload,
  removeStoredFiles,
  type StoredFile,
} from "@/lib/projects/storage";
import {
  FILE_KINDS,
  validateFiles,
  validateMetadata,
  type FileKind,
  type ProjectMetadata,
  type UploadEntry,
} from "@/lib/projects/validation";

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
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  authors: string[];
  files: { kind: FileKind; originalName: string; size: number }[];
};

export type UpdateProjectResult = { ok: true } | { ok: false; errors: string[] };

const NOT_FOUND = "ไม่พบโครงงาน";
const NOT_OWNER = "คุณไม่มีสิทธิ์แก้ไขโครงงานนี้";

function getOwnedProject(projectId: number) {
  if (!Number.isInteger(projectId) || projectId <= 0) return null;
  return getDb().select().from(projects).where(eq(projects.id, projectId)).get() ?? null;
}

/**
 * โหลดข้อมูลโครงงานสำหรับฟอร์มแก้ไข — เฉพาะเจ้าของเท่านั้น
 * 게스트: throw AuthError("กรุณาเข้าสู่ระบบ"), คนอื่น: throw AuthError(NOT_OWNER)
 */
export async function getProjectForEdit(projectId: number): Promise<EditableProject> {
  const user = await requireUser();
  const project = getOwnedProject(projectId);
  if (!project) throw new Error(NOT_FOUND);
  if (project.ownerId !== user.id) throw new AuthError(NOT_OWNER);

  const db = getDb();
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
    status: project.status,
    rejectionReason: project.rejectionReason,
    authors: db
      .select()
      .from(projectAuthors)
      .where(eq(projectAuthors.projectId, project.id))
      .orderBy(asc(projectAuthors.position))
      .all()
      .map((author) => author.name),
    files: db
      .select({ kind: files.kind, originalName: files.originalName, size: files.size })
      .from(files)
      .where(eq(files.projectId, project.id))
      .orderBy(asc(files.id))
      .all(),
  };
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseMetadata(formData: FormData): ProjectMetadata {
  const major = getString(formData, "major");
  return {
    titleTh: getString(formData, "titleTh"),
    titleEn: getString(formData, "titleEn") || null,
    abstract: getString(formData, "abstract"),
    keywords: getString(formData, "keywords"),
    academicYear: Number.parseInt(getString(formData, "academicYear"), 10),
    semester: Number.parseInt(getString(formData, "semester"), 10),
    major: major === "CS" || major === "IT" ? major : (major as "CS" | "IT"),
    advisor: getString(formData, "advisor") || null,
    authors: formData
      .getAll("authors")
      .filter((a): a is string => typeof a === "string")
      .map((a) => a.trim())
      .filter((a) => a.length > 0),
  };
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

  const project = getOwnedProject(projectId);
  if (!project) return { ok: false, errors: [NOT_FOUND] };
  if (project.ownerId !== owner.id) return { ok: false, errors: [NOT_OWNER] };

  const meta = parseMetadata(formData);
  const errors = validateMetadata(meta);

  const consent = formData.get("consent");
  if (consent !== "on" && consent !== "true") {
    errors.push("กรุณาติ๊กยินยอมให้เผยแพร่เอกสาร");
  }

  const entries: UploadEntry[] = [];
  for (const kind of FILE_KINDS) {
    const value = formData.get(`file_${kind}`);
    if (value instanceof File && value.size > 0) entries.push({ kind, file: value });
  }

  const db = getDb();
  const existingFiles = db
    .select()
    .from(files)
    .where(eq(files.projectId, project.id))
    .all();
  const replacedKinds = new Set(entries.map((entry) => entry.kind));

  // ตรวจไฟล์เสมือนรวมไฟล์เดิมที่คงอยู่: ใช้ชื่อเดิม/MIME เดิมที่บันทึกไว้
  // เพื่อให้กฎ extension/MIME และบังคับมี thesis ตรวจบนผลลัพธ์สุดท้ายจริง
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
    const now = Date.now();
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
          status: "pending",
          rejectionReason: null,
          consentAt: now,
          updatedAt: now,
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

  // transaction สำเร็จแล้วค่อยลบไฟล์เก่าจาก disk
  await removeStoredFiles(oldStoredNames);
  return { ok: true };
}
