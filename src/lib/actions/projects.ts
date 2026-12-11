"use server";

import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";
import {
  saveUpload,
  removeStoredFiles,
  type StoredFile,
} from "@/lib/projects/storage";
import { parseMetadata } from "@/lib/projects/form-data";
import { validateFileContent } from "@/lib/projects/file-content";
import { projectSummaryColumns } from "@/lib/projects/load";
import { getUserQuota, checkQuota } from "@/lib/quota";
import { downloadGitHubRepo } from "@/lib/github";
import {
  FILE_KINDS,
  validateFiles,
  validateMetadata,
  type UploadEntry,
} from "@/lib/projects/validation";

export type ProjectSummary = {
  id: number;
  titleTh: string;
  titleEn: string | null;
  academicYear: number;
  semester: number;
  major: "CS" | "IT";
  downloadCount: number;
  viewCount: number;
  starCount: number;
  createdAt: number;
};

export type MyProject = {
  id: number;
  titleTh: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  downloadCount: number;
  viewCount: number;
  starCount: number;
  createdAt: number;
};

export type CreateProjectResult =
  | { ok: true; projectId: number }
  | { ok: false; errors: string[] };

export async function listApprovedProjects(limit = 24): Promise<ProjectSummary[]> {
  return getDb()
    .select(projectSummaryColumns)
    .from(projects)
    .where(eq(projects.status, "approved"))
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .all();
}

export async function listMyProjects(): Promise<MyProject[]> {
  const user = await requireUser();
  return getDb()
    .select({
      id: projects.id,
      titleTh: projects.titleTh,
      status: projects.status,
      rejectionReason: projects.rejectionReason,
      downloadCount: projects.downloadCount,
      viewCount: projects.viewCount,
      starCount: projects.starCount,
      createdAt: projects.createdAt,
    })
    .from(projects)
    .where(eq(projects.ownerId, user.id))
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .all();
}

export async function createProject(formData: FormData): Promise<CreateProjectResult> {
  let owner;
  try {
    owner = await requireUser();
  } catch {
    return { ok: false, errors: ["กรุณาเข้าสู่ระบบ"] };
  }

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

  // Check quota
  const quota = await getUserQuota(owner.id);
  const totalNewSize = entries.reduce((sum, e) => sum + e.file.size, 0);
  const quotaCheck = checkQuota(quota, entries.length, totalNewSize);
  if (!quotaCheck.allowed) {
    return { ok: false, errors: [quotaCheck.error!] };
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

  errors.push(...validateFiles(entries));

  if (errors.length > 0) return { ok: false, errors };

  // validateMetadata รับประกันแล้วว่าเป็น CS|IT — narrow โดยไม่ cast ค่าที่ยังไม่ตรวจ
  const major = meta.major === "IT" ? "IT" : "CS";
  const stored: StoredFile[] = [];
  try {
    for (const { kind, file } of entries) {
      stored.push(await saveUpload(file, kind));
    }
    const projectId = getDb().transaction((tx) => {
      const project = tx
        .insert(projects)
        .values({
          ownerId: owner.id,
          titleTh: meta.titleTh,
          titleEn: meta.titleEn,
          abstract: meta.abstract,
          keywords: meta.keywords,
          academicYear: meta.academicYear,
          semester: meta.semester,
          major,
          advisor: meta.advisor,
          githubUrl: meta.githubUrl,
          status: "pending",
          consentAt: Date.now(),
        })
        .returning()
        .get();
      meta.authors.forEach((name, position) => {
        tx.insert(projectAuthors).values({ projectId: project.id, name, position }).run();
      });
      for (const file of stored) {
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
      return project.id;
    });

    // Download GitHub repo if URL provided (skip in test environment)
    if (meta.githubUrl && process.env.NODE_ENV !== "test") {
      const githubFile = await downloadGitHubRepo(meta.githubUrl, projectId);
      if (githubFile) {
        getDb()
          .insert(files)
          .values({
            projectId,
            kind: "source",
            originalName: githubFile.originalName,
            storedName: githubFile.storedName,
            size: githubFile.size,
            mime: "application/zip",
          })
          .run();
      }
    }

    return { ok: true, projectId };
  } catch {
    await removeStoredFiles(stored.map((file) => file.storedName));
    return { ok: false, errors: ["บันทึกโครงงานไม่สำเร็จ กรุณาลองอีกครั้ง"] };
  }
}