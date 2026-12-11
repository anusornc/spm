"use server";

import { and, eq, sql } from "drizzle-orm";
import { getCurrentUser, requireUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { projectStars, projects } from "@/lib/db/schema";

export type EngagementResult = { ok: true } | { ok: false; error: string };

/**
 * Increment view count for a project (called when viewing project detail)
 */
export async function incrementViewCount(projectId: number): Promise<void> {
  const db = getDb();
  db.update(projects)
    .set({ viewCount: sql`${projects.viewCount} + 1` })
    .where(eq(projects.id, projectId))
    .run();
}

/**
 * Check if current user has starred a project
 */
export async function hasStarred(projectId: number): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;

  const db = getDb();
  const star = db
    .select()
    .from(projectStars)
    .where(and(eq(projectStars.projectId, projectId), eq(projectStars.userId, user.id)))
    .get();

  return !!star;
}

/**
 * Toggle star for a project (star if not starred, unstar if already starred)
 */
export async function toggleStar(projectId: number): Promise<EngagementResult> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { ok: false, error: "กรุณาเข้าสู่ระบบเพื่อกดดาว" };
  }

  const db = getDb();

  // Check if project exists and is approved
  const project = db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.status, "approved")))
    .get();

  if (!project) {
    return { ok: false, error: "ไม่พบโครงงาน" };
  }

  // Check if already starred
  const existingStar = db
    .select()
    .from(projectStars)
    .where(and(eq(projectStars.projectId, projectId), eq(projectStars.userId, user.id)))
    .get();

  if (existingStar) {
    // Unstar
    db.transaction((tx) => {
      tx.delete(projectStars).where(eq(projectStars.id, existingStar.id)).run();
      tx.update(projects)
        .set({ starCount: sql`MAX(0, ${projects.starCount} - 1)` })
        .where(eq(projects.id, projectId))
        .run();
    });
  } else {
    // Star
    db.transaction((tx) => {
      tx.insert(projectStars).values({ userId: user.id, projectId }).run();
      tx.update(projects)
        .set({ starCount: sql`${projects.starCount} + 1` })
        .where(eq(projects.id, projectId))
        .run();
    });
  }

  return { ok: true };
}
