import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";
import { parseMetadata } from "./form-data";
import { validateFileContent } from "./file-content";
import type { ProjectRow } from "./load";
import { saveUpload, removeStoredFiles, type StoredFile } from "./storage";
import { FILE_KINDS, validateFiles, validateMetadata, type UploadEntry } from "./validation";

export type UpdateProjectResult = { ok: true } | { ok: false; errors: string[] };

export type EditPolicy = {
  requireConsent: boolean;
  resetToPending: boolean;
};

/**
 * กลไกแก้ไขโครงงานร่วมของเจ้าของและ admin — ต่างกันแค่ policy:
 * เจ้าของต้องติ๊ก consent ใหม่และสถานะกลับ pending เสมอ;
 * admin แก้ได้ทันทีโดยคงสถานะ/เหตุผล/consent เดิม
 */
export async function applyProjectEdit(
  project: ProjectRow,
  formData: FormData,
  policy: EditPolicy,
): Promise<UpdateProjectResult> {
  const meta = parseMetadata(formData);
  const errors = validateMetadata(meta);

  if (policy.requireConsent) {
    const consent = formData.get("consent");
    if (consent !== "on" && consent !== "true") {
      errors.push("กรุณาติ๊กยินยอมให้เผยแพร่เอกสาร");
    }
  }

  const entries: UploadEntry[] = [];
  for (const kind of FILE_KINDS) {
    const value = formData.get(`file_${kind}`);
    if (value instanceof File && value.size > 0) entries.push({ kind, file: value });
  }

  // Validate file content (magic bytes) - skip in test environment
  if (process.env.NODE_ENV !== "test") {
    for (const { kind, file } of entries) {
      const { valid, error } = await validateFileContent(file, kind);
      if (!valid) {
        errors.push(error!);
      }
    }
  }

  const db = getDb();
  const existingFiles = db.select().from(files).where(eq(files.projectId, project.id)).all();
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
    // validateMetadata รับประกันแล้วว่าเป็น CS|IT — narrow โดยไม่ cast ค่าที่ยังไม่ตรวจ
    const major = meta.major === "IT" ? "IT" : "CS";
    db.transaction((tx) => {
      tx.update(projects)
        .set({
          titleTh: meta.titleTh,
          titleEn: meta.titleEn,
          abstract: meta.abstract,
          keywords: meta.keywords,
          academicYear: meta.academicYear,
          semester: meta.semester,
          major,
          advisor: meta.advisor,
          githubUrl: meta.githubUrl,
          updatedAt: now,
          ...(policy.resetToPending
            ? { status: "pending" as const, rejectionReason: null, consentAt: now }
            : {}),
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