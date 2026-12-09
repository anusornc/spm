"use server";

import { desc, eq, sql } from "drizzle-orm";
import { authErrorMessage } from "@/lib/auth/errors";
import { requireAdmin } from "@/lib/auth/guards";
import { credentialError } from "@/lib/auth/validate";
import { getDb } from "@/lib/db";
import { projects, users } from "@/lib/db/schema";
import type { AdminResult } from "./admin";
import bcrypt from "bcryptjs";

export type AdminUser = {
  id: number;
  email: string;
  role: "student" | "admin";
  status: "active" | "suspended";
  createdAt: number;
  projectCount: number;
};

export type AdminStats = {
  totalProjects: number;
  pendingProjects: number;
  approvedProjects: number;
  rejectedProjects: number;
  totalDownloads: number;
  totalUsers: number;
  studentUsers: number;
  adminUsers: number;
};

function authErrorResult(error: unknown): AdminResult {
  return { ok: false, error: authErrorMessage(error) };
}

export async function listUsers(): Promise<AdminUser[]> {
  await requireAdmin();
  return getDb()
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
      projectCount: sql<number>`count(${projects.id})`,
    })
    .from(users)
    .leftJoin(projects, eq(projects.ownerId, users.id))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt), desc(users.id))
    .all();
}

export async function suspendUser(
  userId: number,
  password?: string,
): Promise<AdminResult> {
  let admin;
  try {
    admin = await requireAdmin();

    // Re-authentication for sensitive action (skip in test)
    if (password && process.env.NODE_ENV !== "test") {
      const user = getDb().select().from(users).where(eq(users.id, admin.id)).get();
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return { ok: false, error: "รหัสผ่านไม่ถูกต้อง" };
      }
    }
  } catch (error) {
    return authErrorResult(error);
  }
  const db = getDb();
  const target = db.select().from(users).where(eq(users.id, userId)).get();
  if (!target) return { ok: false, error: "ไม่พบผู้ใช้" };
  if (target.id === admin.id) {
    return { ok: false, error: "ไม่สามารถระงับบัญชีของตัวเองได้" };
  }
  db.update(users).set({ status: "suspended" }).where(eq(users.id, userId)).run();
  return { ok: true };
}

export async function unsuspendUser(userId: number): Promise<AdminResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return authErrorResult(error);
  }
  const db = getDb();
  if (!db.select().from(users).where(eq(users.id, userId)).get()) {
    return { ok: false, error: "ไม่พบผู้ใช้" };
  }
  db.update(users).set({ status: "active" }).where(eq(users.id, userId)).run();
  return { ok: true };
}

export async function adminResetPassword(
  userId: number,
  newPassword: string,
  adminPassword?: string,
): Promise<AdminResult> {
  let admin;
  try {
    admin = await requireAdmin();

    // Re-authentication for sensitive action (skip in test)
    if (adminPassword && process.env.NODE_ENV !== "test") {
      const user = getDb().select().from(users).where(eq(users.id, admin.id)).get();
      if (!user || !(await bcrypt.compare(adminPassword, user.passwordHash))) {
        return { ok: false, error: "รหัสผ่านไม่ถูกต้อง" };
      }
    }
  } catch (error) {
    return authErrorResult(error);
  }

  // Validate new password
  const invalid = credentialError("dummy@email.com", newPassword);
  if (invalid) {
    return { ok: false, error: invalid };
  }

  const db = getDb();
  const target = db.select().from(users).where(eq(users.id, userId)).get();
  if (!target) {
    return { ok: false, error: "ไม่พบผู้ใช้" };
  }

  // Prevent admin from resetting their own password through this function
  if (target.id === admin.id) {
    return { ok: false, error: "ไม่สามารถรีเซ็ตรหัสผ่านของตัวเองได้ กรุณาใช้หน้าเปลี่ยนรหัสผ่าน" };
  }

  // Hash and update password
  const passwordHash = await bcrypt.hash(newPassword, 10);
  db.update(users).set({ passwordHash }).where(eq(users.id, userId)).run();

  return { ok: true };
}

export async function getStats(): Promise<AdminStats> {
  await requireAdmin();
  const db = getDb();
  const projectRow = db
    .select({
      total: sql<number>`count(*)`,
      pending: sql<number>`coalesce(sum(case when ${projects.status} = 'pending' then 1 else 0 end), 0)`,
      approved: sql<number>`coalesce(sum(case when ${projects.status} = 'approved' then 1 else 0 end), 0)`,
      rejected: sql<number>`coalesce(sum(case when ${projects.status} = 'rejected' then 1 else 0 end), 0)`,
      downloads: sql<number>`coalesce(sum(${projects.downloadCount}), 0)`,
    })
    .from(projects)
    .get();
  const userRow = db
    .select({
      total: sql<number>`count(*)`,
      student: sql<number>`coalesce(sum(case when ${users.role} = 'student' then 1 else 0 end), 0)`,
      admin: sql<number>`coalesce(sum(case when ${users.role} = 'admin' then 1 else 0 end), 0)`,
    })
    .from(users)
    .get();

  return {
    totalProjects: projectRow?.total ?? 0,
    pendingProjects: projectRow?.pending ?? 0,
    approvedProjects: projectRow?.approved ?? 0,
    rejectedProjects: projectRow?.rejected ?? 0,
    totalDownloads: projectRow?.downloads ?? 0,
    totalUsers: userRow?.total ?? 0,
    studentUsers: userRow?.student ?? 0,
    adminUsers: userRow?.admin ?? 0,
  };
}
