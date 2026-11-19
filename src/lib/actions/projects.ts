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
import {
  FILE_KINDS,
  validateFiles,
  validateMetadata,
  type ProjectMetadata,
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
  createdAt: number;
};

export type MyProject = {
  id: number;
  titleTh: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  downloadCount: number;
  createdAt: number;
};

export type CreateProjectResult =
  | { ok: true; projectId: number }
  | { ok: false; errors: string[] };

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

export async function listMyProjects(): Promise<MyProject[]> {
  const user = await requireUser();
  return getDb()
    .select({
      id: projects.id,
      titleTh: projects.titleTh,
      status: projects.status,
      rejectionReason: projects.rejectionReason,
      downloadCount: projects.downloadCount,
      createdAt: projects.createdAt,
    })
    .from(projects)
    .where(eq(projects.ownerId, user.id))
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .all();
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
  errors.push(...validateFiles(entries));

  if (errors.length > 0) return { ok: false, errors };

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
          major: meta.major,
          advisor: meta.advisor,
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
    return { ok: true, projectId };
  } catch {
    await removeStoredFiles(stored.map((file) => file.storedName));
    return { ok: false, errors: ["บันทึกโครงงานไม่สำเร็จ กรุณาลองอีกครั้ง"] };
  }
}