import { getDb } from "./db";
import { files, projects } from "./db/schema";
import { eq, sql } from "drizzle-orm";

export interface QuotaInfo {
  fileCount: number;
  totalSize: number;
  remainingFiles: number;
  remainingSize: number;
}

const MAX_FILES_PER_USER = 50;
const MAX_TOTAL_SIZE_PER_USER = 2 * 1024 * 1024 * 1024; // 2GB

export async function getUserQuota(userId: number): Promise<QuotaInfo> {
  const db = getDb();

  const stats = db
    .select({
      fileCount: sql<number>`count(*)`,
      totalSize: sql<number>`coalesce(sum(${files.size}), 0)`,
    })
    .from(files)
    .innerJoin(projects, eq(files.projectId, projects.id))
    .where(eq(projects.ownerId, userId))
    .get();

  const fileCount = stats?.fileCount ?? 0;
  const totalSize = stats?.totalSize ?? 0;

  return {
    fileCount,
    totalSize,
    remainingFiles: MAX_FILES_PER_USER - fileCount,
    remainingSize: MAX_TOTAL_SIZE_PER_USER - totalSize,
  };
}

export function checkQuota(
  quota: QuotaInfo,
  newFilesCount: number,
  newFilesSize: number,
): { allowed: boolean; error?: string } {
  if (quota.fileCount + newFilesCount > MAX_FILES_PER_USER) {
    return {
      allowed: false,
      error: `จำนวนไฟล์เกินโควตา (สูงสุด ${MAX_FILES_PER_USER} ไฟล์)`,
    };
  }

  if (quota.totalSize + newFilesSize > MAX_TOTAL_SIZE_PER_USER) {
    return {
      allowed: false,
      error: `ขนาดไฟล์รวมเกินโควตา (สูงสุด ${MAX_TOTAL_SIZE_PER_USER / (1024 * 1024 * 1024)}GB)`,
    };
  }

  return { allowed: true };
}
