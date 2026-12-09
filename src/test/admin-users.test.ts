import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { approveProject, rejectProject } from "@/lib/actions/admin";
import {
  adminResetPassword,
  getStats,
  listUsers,
  suspendUser,
  unsuspendUser,
} from "@/lib/actions/admin-users";
import { login, logout, me, register } from "@/lib/actions/auth";
import { createProject, listMyProjects } from "@/lib/actions/projects";
import { AuthError, requireUser } from "@/lib/auth/guards";
import { ensureAdmin } from "@/lib/auth/seed";
import { getDb } from "@/lib/db";
import { projects, users } from "@/lib/db/schema";
import { readSessionToken, writeSessionToken } from "@/lib/session";

const ADMIN = { email: "admin@example.com", password: "adminpass123" };
const STUDENT = { email: "student@example.com", password: "password123" };
const STUDENT2 = { email: "student2@example.com", password: "password123" };

function baseFormData(): FormData {
  const data = new FormData();
  data.append("titleTh", "ระบบจัดการคลังสินค้า");
  data.append("abstract", "บทคัดย่อทดสอบ");
  data.append("keywords", "คลังสินค้า");
  data.append("academicYear", "2568");
  data.append("semester", "1");
  data.append("major", "CS");
  data.append("authors", "นาย ก");
  data.append("consent", "on");
  data.append("file_thesis", new File([Buffer.from("pdf")], "thesis.pdf", { type: "application/pdf" }));
  return data;
}

async function seedProject(titleTh: string): Promise<number> {
  const data = baseFormData();
  data.set("titleTh", titleTh);
  const result = await createProject(data);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("setup failed");
  return result.projectId;
}

async function loginAdmin() {
  await ensureAdmin(ADMIN.email, ADMIN.password);
  expect(await login(ADMIN)).toEqual({ ok: true });
}

function userIdByEmail(email: string): number {
  const row = getDb().select().from(users).where(eq(users.email, email)).get();
  if (!row) throw new Error(`setup: user ${email} not found`);
  return row.id;
}

function userStatus(userId: number): string | undefined {
  return getDb().select().from(users).where(eq(users.id, userId)).get()?.status;
}

describe("listUsers", () => {
  it("lists all users newest first with per-user project counts", async () => {
    await register(STUDENT);
    await seedProject("ระบบจัดการคลังสินค้า");
    await register(STUDENT2);
    await loginAdmin();

    const rows = await listUsers();
    expect(rows.map((row) => row.email)).toEqual([
      ADMIN.email,
      STUDENT2.email,
      STUDENT.email,
    ]);
    expect(rows.map((row) => row.projectCount)).toEqual([0, 0, 1]);
    expect(rows[0]).toMatchObject({ role: "admin", status: "active" });
    expect(rows[2]).toMatchObject({ role: "student", status: "active" });
    for (const row of rows) {
      expect(row.id).toBeGreaterThan(0);
      expect(row.createdAt).toBeGreaterThan(0);
    }
  });

  it("rejects guests and students", async () => {
    await logout();
    await expect(listUsers()).rejects.toThrow("กรุณาเข้าสู่ระบบ");
    await register(STUDENT);
    await expect(listUsers()).rejects.toThrow("เฉพาะผู้ดูแลระบบเท่านั้น");
  });
});

describe("suspendUser / unsuspendUser", () => {
  it("blocks login and cuts off an already-logged-in session from uploading", async () => {
    await register(STUDENT);
    const studentToken = await readSessionToken();
    if (!studentToken) throw new Error("setup: no session token");
    const studentId = userIdByEmail(STUDENT.email);

    await loginAdmin();
    expect(await suspendUser(studentId)).toEqual({ ok: true });
    expect(userStatus(studentId)).toBe("suspended");

    // Fresh login is refused with a Thai error.
    expect(await login(STUDENT)).toEqual({
      ok: false,
      error: "บัญชีนี้ถูกระงับการใช้งาน",
    });

    // Restore the student's pre-suspension session (their still-open browser).
    await writeSessionToken(studentToken);
    expect(await me()).toBeNull();
    await expect(requireUser()).rejects.toThrow("กรุณาเข้าสู่ระบบ");
    await expect(listMyProjects()).rejects.toThrow(AuthError);
    expect(await createProject(baseFormData())).toEqual({
      ok: false,
      errors: ["กรุณาเข้าสู่ระบบ"],
    });
    expect(getDb().select().from(projects).all()).toHaveLength(0);
  });

  it("unsuspend restores login and uploading", async () => {
    await register(STUDENT);
    const studentId = userIdByEmail(STUDENT.email);
    await loginAdmin();
    expect(await suspendUser(studentId)).toEqual({ ok: true });
    expect(await unsuspendUser(studentId)).toEqual({ ok: true });
    expect(userStatus(studentId)).toBe("active");

    expect(await login(STUDENT)).toEqual({ ok: true });
    expect(await me()).toMatchObject({ email: STUDENT.email });
    const created = await createProject(baseFormData());
    expect(created.ok).toBe(true);
  });

  it("is idempotent for repeated suspend and unsuspend", async () => {
    await register(STUDENT);
    const studentId = userIdByEmail(STUDENT.email);
    await loginAdmin();
    expect(await suspendUser(studentId)).toEqual({ ok: true });
    expect(await suspendUser(studentId)).toEqual({ ok: true });
    expect(userStatus(studentId)).toBe("suspended");
    expect(await unsuspendUser(studentId)).toEqual({ ok: true });
    expect(await unsuspendUser(studentId)).toEqual({ ok: true });
    expect(userStatus(studentId)).toBe("active");
  });

  it("refuses suspending the admin's own account", async () => {
    await loginAdmin();
    const adminId = userIdByEmail(ADMIN.email);
    expect(await suspendUser(adminId)).toEqual({
      ok: false,
      error: "ไม่สามารถระงับบัญชีของตัวเองได้",
    });
    expect(userStatus(adminId)).toBe("active");
    // The admin session keeps working.
    expect((await listUsers()).length).toBeGreaterThan(0);
  });

  it("reports missing users", async () => {
    await loginAdmin();
    expect(await suspendUser(9999)).toEqual({ ok: false, error: "ไม่พบผู้ใช้" });
    expect(await unsuspendUser(9999)).toEqual({ ok: false, error: "ไม่พบผู้ใช้" });
  });

  it("blocks guests and students without changing status", async () => {
    await register(STUDENT);
    const studentId = userIdByEmail(STUDENT.email);
    await logout();
    expect(await suspendUser(studentId)).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบ",
    });
    expect(await unsuspendUser(studentId)).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบ",
    });
    await login(STUDENT);
    expect(await suspendUser(studentId)).toEqual({
      ok: false,
      error: "เฉพาะผู้ดูแลระบบเท่านั้น",
    });
    expect(await unsuspendUser(studentId)).toEqual({
      ok: false,
      error: "เฉพาะผู้ดูแลระบบเท่านั้น",
    });
    expect(userStatus(studentId)).toBe("active");
  });
});

describe("getStats", () => {
  it("matches seeded reality across statuses, downloads and roles", async () => {
    await register(STUDENT);
    const approvedId = await seedProject("โครงงานที่อนุมัติ");
    const rejectedId = await seedProject("โครงงานที่ถูกปฏิเสธ");
    await seedProject("โครงงานที่รออนุมัติ");
    await register(STUDENT2);
    await loginAdmin();

    expect(await approveProject(approvedId)).toEqual({ ok: true });
    expect(await rejectProject(rejectedId, "เอกสารไม่ครบ")).toEqual({ ok: true });
    const db = getDb();
    db.update(projects).set({ downloadCount: 7 }).where(eq(projects.id, approvedId)).run();
    db.update(projects).set({ downloadCount: 2 }).where(eq(projects.id, rejectedId)).run();

    expect(await getStats()).toEqual({
      totalProjects: 3,
      pendingProjects: 1,
      approvedProjects: 1,
      rejectedProjects: 1,
      totalDownloads: 9,
      totalUsers: 3,
      studentUsers: 2,
      adminUsers: 1,
    });
  });

  it("returns zeros for an empty archive", async () => {
    await loginAdmin();
    expect(await getStats()).toEqual({
      totalProjects: 0,
      pendingProjects: 0,
      approvedProjects: 0,
      rejectedProjects: 0,
      totalDownloads: 0,
      totalUsers: 1,
      studentUsers: 0,
      adminUsers: 1,
    });
  });

  it("rejects guests and students", async () => {
    await logout();
    await expect(getStats()).rejects.toThrow("กรุณาเข้าสู่ระบบ");
    await register(STUDENT);
    await expect(getStats()).rejects.toThrow("เฉพาะผู้ดูแลระบบเท่านั้น");
  });
});

describe("adminResetPassword", () => {
  it("resets a user's password and allows login with the new password", async () => {
    await register(STUDENT);
    const studentId = userIdByEmail(STUDENT.email);
    await loginAdmin();

    const result = await adminResetPassword(studentId, "newpassword123");
    expect(result).toEqual({ ok: true });

    // Old password no longer works
    await logout();
    expect((await login(STUDENT)).ok).toBe(false);

    // New password works
    expect(await login({ email: STUDENT.email, password: "newpassword123" })).toEqual({ ok: true });
    expect(await me()).toMatchObject({ email: STUDENT.email });
  });

  it("rejects short passwords", async () => {
    await register(STUDENT);
    const studentId = userIdByEmail(STUDENT.email);
    await loginAdmin();

    const result = await adminResetPassword(studentId, "short");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");
    }

    // Old password still works
    await logout();
    expect(await login(STUDENT)).toEqual({ ok: true });
  });

  it("prevents admin from resetting their own password", async () => {
    await loginAdmin();
    const adminId = userIdByEmail(ADMIN.email);

    const result = await adminResetPassword(adminId, "newpassword123");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("ไม่สามารถรีเซ็ตรหัสผ่านของตัวเองได้ กรุณาใช้หน้าเปลี่ยนรหัสผ่าน");
    }
  });

  it("rejects non-existent users", async () => {
    await loginAdmin();
    const result = await adminResetPassword(99999, "newpassword123");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("ไม่พบผู้ใช้");
    }
  });

  it("rejects guests and students", async () => {
    await register(STUDENT);
    const studentId = userIdByEmail(STUDENT.email);

    await logout();
    expect(await adminResetPassword(studentId, "newpassword123")).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบ",
    });

    await register({ email: "student2@example.com", password: "password123" });
    expect(await adminResetPassword(studentId, "newpassword123")).toEqual({
      ok: false,
      error: "เฉพาะผู้ดูแลระบบเท่านั้น",
    });
  });
});
