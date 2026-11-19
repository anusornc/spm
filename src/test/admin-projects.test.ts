import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { approveProject, rejectProject } from "@/lib/actions/admin";
import {
  adminDeleteProject,
  adminUpdateProject,
  getProjectForAdminEdit,
  listAllProjectsForAdmin,
} from "@/lib/actions/admin-projects";
import { login, logout, register } from "@/lib/actions/auth";
import { createProject } from "@/lib/actions/projects";
import { getProjectDetail } from "@/lib/actions/public";
import { AuthError } from "@/lib/auth/guards";
import { ensureAdmin } from "@/lib/auth/seed";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";

const ADMIN = { email: "admin@example.com", password: "adminpass123" };
const STUDENT = { email: "student@example.com", password: "password123" };

function formData(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  data.append("titleTh", overrides.titleTh ?? "ระบบจัดการคลังสินค้า");
  data.append("abstract", "บทคัดย่อทดสอบ");
  data.append("keywords", "คลังสินค้า");
  data.append("academicYear", "2568");
  data.append("semester", "1");
  data.append("major", "CS");
  data.append("authors", "นาย ก");
  data.append("consent", "on");
  data.append("file_thesis", new File([Buffer.from("pdf-old")], "thesis.pdf", { type: "application/pdf" }));
  data.append("file_source", new File([Buffer.from("zip-old")], "code.zip", { type: "application/zip" }));
  return data;
}

async function seedProject(): Promise<number> {
  const registered = await register(STUDENT);
  if (!registered.ok) expect(await login(STUDENT)).toEqual({ ok: true });
  const created = await createProject(formData());
  expect(created.ok).toBe(true);
  if (!created.ok) throw new Error("setup failed");
  return created.projectId;
}

async function loginAdmin() {
  await ensureAdmin(ADMIN.email, ADMIN.password);
  expect(await login(ADMIN)).toEqual({ ok: true });
}

describe("listAllProjectsForAdmin / getProjectForAdminEdit", () => {
  it("lists projects in every status with owner email", async () => {
    const pendingId = await seedProject();
    const approvedId = await seedProject();
    const rejectedId = await seedProject();
    await loginAdmin();
    await approveProject(approvedId);
    await rejectProject(rejectedId, "ไม่ผ่าน");

    const all = await listAllProjectsForAdmin();
    expect(all.map((p) => p.id).sort()).toEqual([pendingId, approvedId, rejectedId].sort());
    expect(all.every((p) => p.ownerEmail === STUDENT.email)).toBe(true);
    expect(all.find((p) => p.id === rejectedId)?.status).toBe("rejected");
  });

  it("admin can load any project for editing; students and guests cannot", async () => {
    const projectId = await seedProject();
    await expect(getProjectForAdminEdit(projectId)).rejects.toThrow(AuthError);
    await loginAdmin();
    const project = await getProjectForAdminEdit(projectId);
    expect(project.titleTh).toBe("ระบบจัดการคลังสินค้า");
    await login(STUDENT);
    await expect(getProjectForAdminEdit(projectId)).rejects.toThrow(AuthError);
  });

  it("reports a missing project", async () => {
    await loginAdmin();
    await expect(getProjectForAdminEdit(9999)).rejects.toThrow("ไม่พบโครงงาน");
  });
});

describe("adminUpdateProject", () => {
  it("edits an approved project immediately WITHOUT changing status", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    await approveProject(projectId);

    const result = await adminUpdateProject(projectId, formData({ titleTh: "ชื่อที่ admin แก้" }));
    expect(result.ok).toBe(true);
    const row = getDb().select().from(projects).where(eq(projects.id, projectId)).get();
    expect(row?.status).toBe("approved");
    expect(row?.titleTh).toBe("ชื่อที่ admin แก้");
    expect((await getProjectDetail(projectId))?.titleTh).toBe("ชื่อที่ admin แก้");
  });

  it("keeps rejected status and reason when admin edits", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    await rejectProject(projectId, "เอกสารไม่ครบ");
    expect((await adminUpdateProject(projectId, formData({ titleTh: "แก้แล้ว" }))).ok).toBe(true);
    const row = getDb().select().from(projects).where(eq(projects.id, projectId)).get();
    expect(row?.status).toBe("rejected");
    expect(row?.rejectionReason).toBe("เอกสารไม่ครบ");
  });

  it("replaces a file: old gone from disk, new stored, DB row updated", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    const before = getDb().select().from(files).where(eq(files.projectId, projectId)).all();
    const oldThesis = before.find((f) => f.kind === "thesis")!;

    const data = formData();
    data.set("file_thesis", new File([Buffer.from("pdf-new")], "thesis-v2.pdf", { type: "application/pdf" }));
    expect(await adminUpdateProject(projectId, data)).toEqual({ ok: true });

    const after = getDb().select().from(files).where(eq(files.projectId, projectId)).all();
    const newThesis = after.find((f) => f.kind === "thesis")!;
    expect(newThesis.originalName).toBe("thesis-v2.pdf");
    expect(newThesis.storedName).not.toBe(oldThesis.storedName);
    expect(fs.existsSync(path.join(process.env.UPLOADS_DIR!, oldThesis.storedName))).toBe(false);
    expect(fs.readFileSync(path.join(process.env.UPLOADS_DIR!, newThesis.storedName), "utf8")).toBe("pdf-new");
    expect(after.find((f) => f.kind === "source")?.originalName).toBe("code.zip");
  });

  it("blocks students and guests without changing anything", async () => {
    const projectId = await seedProject();
    expect((await adminUpdateProject(projectId, formData({ titleTh: "แฮ็ก" }))).ok).toBe(false);
    await login(STUDENT);
    const result = await adminUpdateProject(projectId, formData({ titleTh: "แฮ็ก" }));
    expect(result).toEqual({ ok: false, errors: ["เฉพาะผู้ดูแลระบบเท่านั้น"] });
    expect(getDb().select().from(projects).where(eq(projects.id, projectId)).get()?.titleTh).toBe(
      "ระบบจัดการคลังสินค้า",
    );
  });

  it("reports a missing project", async () => {
    await loginAdmin();
    expect(await adminUpdateProject(9999, formData())).toEqual({
      ok: false,
      errors: ["ไม่พบโครงงาน"],
    });
  });
});

describe("adminDeleteProject", () => {
  it("removes DB rows (cascade) and every file on disk", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    const stored = getDb().select().from(files).where(eq(files.projectId, projectId)).all();
    expect(stored.length).toBe(2);

    expect(await adminDeleteProject(projectId)).toEqual({ ok: true });
    expect(getDb().select().from(projects).where(eq(projects.id, projectId)).get()).toBeUndefined();
    expect(getDb().select().from(projectAuthors).where(eq(projectAuthors.projectId, projectId)).all()).toEqual([]);
    expect(getDb().select().from(files).where(eq(files.projectId, projectId)).all()).toEqual([]);
    expect(fs.readdirSync(process.env.UPLOADS_DIR!)).toEqual([]);
  });

  it("blocks students and guests; reports missing project", async () => {
    const projectId = await seedProject();
    await logout();
    expect(await adminDeleteProject(projectId)).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบ",
    });
    await login(STUDENT);
    expect(await adminDeleteProject(projectId)).toEqual({
      ok: false,
      error: "เฉพาะผู้ดูแลระบบเท่านั้น",
    });
    expect(getDb().select().from(projects).where(eq(projects.id, projectId)).get()).toBeDefined();
    await loginAdmin();
    expect(await adminDeleteProject(9999)).toEqual({ ok: false, error: "ไม่พบโครงงาน" });
  });
});