import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { approveProject, listPendingProjects, rejectProject } from "@/lib/actions/admin";
import { login, logout, me, register } from "@/lib/actions/auth";
import { getProjectForEdit, updateProject } from "@/lib/actions/project-edit";
import { createProject, listApprovedProjects } from "@/lib/actions/projects";
import { AuthError } from "@/lib/auth/guards";
import { ensureAdmin } from "@/lib/auth/seed";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";

const ADMIN = { email: "admin@example.com", password: "adminpass123" };
const OWNER = { email: "owner@example.com", password: "password123" };
const OTHER = { email: "other@example.com", password: "password123" };

function pdfFile(name = "thesis.pdf", content = "pdf-bytes", type = "application/pdf") {
  return new File([Buffer.from(content)], name, { type });
}

function baseFormData(): FormData {
  const data = new FormData();
  data.append("titleTh", "ระบบจัดการคลังสินค้า");
  data.append("titleEn", "Inventory Management System");
  data.append("abstract", "บทคัดย่อทดสอบ");
  data.append("keywords", "คลังสินค้า, Next.js");
  data.append("academicYear", "2568");
  data.append("semester", "1");
  data.append("major", "CS");
  data.append("advisor", "อ.ทดสอบ");
  data.append("authors", "นาย ก");
  data.append("authors", "นางสาว ข");
  data.append("consent", "on");
  data.append("file_thesis", pdfFile());
  data.append("file_manual", pdfFile("manual.pdf", "manual-bytes"));
  return data;
}

async function seedProject(): Promise<number> {
  expect(await register(OWNER)).toEqual({ ok: true });
  const result = await createProject(baseFormData());
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("setup failed");
  return result.projectId;
}

async function loginAdmin() {
  await ensureAdmin(ADMIN.email, ADMIN.password);
  expect(await login(ADMIN)).toEqual({ ok: true });
}

function projectRow(projectId: number) {
  return getDb().select().from(projects).where(eq(projects.id, projectId)).get();
}

function fileRows(projectId: number) {
  return getDb().select().from(files).where(eq(files.projectId, projectId)).all();
}

function uploadsDirContents(): string[] {
  return fs.readdirSync(process.env.UPLOADS_DIR!).sort();
}

describe("getProjectForEdit", () => {
  it("returns full prefill data for the owner regardless of status", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    expect(await approveProject(projectId)).toEqual({ ok: true });
    await login(OWNER);

    const project = await getProjectForEdit(projectId);
    expect(project).toMatchObject({
      id: projectId,
      titleTh: "ระบบจัดการคลังสินค้า",
      titleEn: "Inventory Management System",
      abstract: "บทคัดย่อทดสอบ",
      keywords: "คลังสินค้า, Next.js",
      academicYear: 2568,
      semester: 1,
      major: "CS",
      advisor: "อ.ทดสอบ",
      status: "approved",
    });
    expect(project.authors).toEqual(["นาย ก", "นางสาว ข"]);
    expect(project.files.map((f) => f.kind).sort()).toEqual(["manual", "thesis"]);
    expect(project.files.find((f) => f.kind === "thesis")?.originalName).toBe("thesis.pdf");
  });

  it("throws AuthError for guests", async () => {
    const projectId = await seedProject();
    await logout();
    await expect(getProjectForEdit(projectId)).rejects.toThrow(AuthError);
    await expect(getProjectForEdit(projectId)).rejects.toThrow("กรุณาเข้าสู่ระบบ");
  });

  it("throws a Thai ownership error for non-owners", async () => {
    const projectId = await seedProject();
    expect(await register(OTHER)).toEqual({ ok: true });
    await expect(getProjectForEdit(projectId)).rejects.toThrow("คุณไม่มีสิทธิ์แก้ไขโครงงานนี้");
  });

  it("reports a missing project", async () => {
    await seedProject();
    await expect(getProjectForEdit(9999)).rejects.toThrow("ไม่พบโครงงาน");
  });
});

describe("updateProject status transitions", () => {
  it("owner edits pending → stays pending, updates metadata/authors and updatedAt", async () => {
    const projectId = await seedProject();
    getDb().update(projects).set({ updatedAt: 1000 }).where(eq(projects.id, projectId)).run();

    const data = baseFormData();
    data.set("titleTh", "ระบบจัดการคลังสินค้า (ฉบับแก้)");
    data.set("semester", "2");
    data.set("major", "IT");
    data.delete("authors");
    data.append("authors", "คนใหม่ 1");
    data.append("authors", "คนใหม่ 2");
    data.append("authors", "คนใหม่ 3");

    expect(await updateProject(projectId, data)).toEqual({ ok: true });

    const row = projectRow(projectId);
    expect(row?.status).toBe("pending");
    expect(row?.titleTh).toBe("ระบบจัดการคลังสินค้า (ฉบับแก้)");
    expect(row?.semester).toBe(2);
    expect(row?.major).toBe("IT");
    expect(row?.updatedAt).toBeGreaterThan(1000);

    const authors = getDb()
      .select()
      .from(projectAuthors)
      .where(eq(projectAuthors.projectId, projectId))
      .all();
    expect(authors.map((a) => a.name)).toEqual(["คนใหม่ 1", "คนใหม่ 2", "คนใหม่ 3"]);
  });

  it("owner edits approved → back to pending automatically (re-approval)", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    expect(await approveProject(projectId)).toEqual({ ok: true });
    await login(OWNER);

    const data = baseFormData();
    data.set("abstract", "บทคัดย่อฉบับปรับปรุง");
    expect(await updateProject(projectId, data)).toEqual({ ok: true });

    const row = projectRow(projectId);
    expect(row?.status).toBe("pending");
    expect(row?.rejectionReason).toBeNull();
    expect(row?.abstract).toBe("บทคัดย่อฉบับปรับปรุง");
    expect((await listApprovedProjects()).map((p) => p.id)).not.toContain(projectId);
  });

  it("owner edits rejected → back to pending (resubmit) and clears the reason", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    expect(await rejectProject(projectId, "เอกสารไม่ครบ")).toEqual({ ok: true });
    await login(OWNER);

    expect(await updateProject(projectId, baseFormData())).toEqual({ ok: true });

    const row = projectRow(projectId);
    expect(row?.status).toBe("pending");
    expect(row?.rejectionReason).toBeNull();

    await loginAdmin();
    expect((await listPendingProjects()).map((p) => p.id)).toContain(projectId);
  });

  it("blocks non-owners without changing status, metadata or files", async () => {
    const projectId = await seedProject();
    await loginAdmin();
    expect(await approveProject(projectId)).toEqual({ ok: true });
    const before = uploadsDirContents();
    expect(await register(OTHER)).toEqual({ ok: true });

    const data = baseFormData();
    data.set("titleTh", "ชื่อที่คนอื่นแก้");
    expect(await updateProject(projectId, data)).toEqual({
      ok: false,
      errors: ["คุณไม่มีสิทธิ์แก้ไขโครงงานนี้"],
    });

    const row = projectRow(projectId);
    expect(row?.status).toBe("approved");
    expect(row?.titleTh).toBe("ระบบจัดการคลังสินค้า");
    expect(uploadsDirContents()).toEqual(before);
  });

  it("blocks guests without changing status", async () => {
    const projectId = await seedProject();
    await logout();
    expect(await updateProject(projectId, baseFormData())).toEqual({
      ok: false,
      errors: ["กรุณาเข้าสู่ระบบ"],
    });
    expect(projectRow(projectId)?.status).toBe("pending");
  });

  it("reports a missing project", async () => {
    await seedProject();
    expect(await updateProject(9999, baseFormData())).toEqual({
      ok: false,
      errors: ["ไม่พบโครงงาน"],
    });
  });
});

describe("updateProject file semantics", () => {
  it("replacing a kind removes the OLD file from disk and writes the new one", async () => {
    const projectId = await seedProject();
    const oldThesis = fileRows(projectId).find((f) => f.kind === "thesis")!;
    const oldManual = fileRows(projectId).find((f) => f.kind === "manual")!;
    const dir = process.env.UPLOADS_DIR!;
    expect(uploadsDirContents()).toEqual([oldManual.storedName, oldThesis.storedName].sort());

    const data = baseFormData();
    data.delete("file_manual");
    data.set("file_thesis", pdfFile("thesis-v2.pdf", "new-pdf-bytes"));
    expect(await updateProject(projectId, data)).toEqual({ ok: true });

    const newThesis = fileRows(projectId).find((f) => f.kind === "thesis")!;
    expect(newThesis.storedName).not.toBe(oldThesis.storedName);
    expect(newThesis.originalName).toBe("thesis-v2.pdf");
    expect(newThesis.size).toBe(Buffer.from("new-pdf-bytes").length);

    // ไฟล์เก่าถูกลบจาก disk, ไฟล์ใหม่ถูกเขียน, ไฟล์ manual เดิมยังอยู่
    expect(fs.existsSync(path.join(dir, oldThesis.storedName))).toBe(false);
    expect(uploadsDirContents()).toEqual([oldManual.storedName, newThesis.storedName].sort());
    expect(fs.readFileSync(path.join(dir, newThesis.storedName), "utf8")).toBe("new-pdf-bytes");
    expect(projectRow(projectId)?.status).toBe("pending");
  });

  it("omitted kinds keep their existing files (metadata-only edit)", async () => {
    const projectId = await seedProject();
    const before = fileRows(projectId);
    const dirBefore = uploadsDirContents();

    const data = baseFormData();
    data.delete("file_thesis");
    data.delete("file_manual");
    data.set("keywords", "คลังสินค้า, แก้ไข");
    expect(await updateProject(projectId, data)).toEqual({ ok: true });

    expect(fileRows(projectId)).toEqual(before);
    expect(uploadsDirContents()).toEqual(dirBefore);
    expect(projectRow(projectId)?.keywords).toBe("คลังสินค้า, แก้ไข");
  });

  it("keeps the thesis when no new thesis is provided", async () => {
    const projectId = await seedProject();
    const data = baseFormData();
    data.delete("file_thesis");
    data.delete("file_manual");
    expect(await updateProject(projectId, data)).toEqual({ ok: true });
    expect(fileRows(projectId).some((f) => f.kind === "thesis")).toBe(true);
  });

  it("rejects an edit that would leave the project without a thesis", async () => {
    expect(await register(OWNER)).toEqual({ ok: true });
    const owner = await me();
    // โครงงานที่ไม่มีไฟล์ thesis (seed ตรงเข้า DB)
    const project = getDb()
      .insert(projects)
      .values({
        ownerId: owner!.id,
        titleTh: "โครงงานไม่มี thesis",
        abstract: "บทคัดย่อ",
        keywords: "ทดสอบ",
        academicYear: 2568,
        semester: 1,
        major: "CS",
        status: "pending",
      })
      .returning()
      .get();

    const data = baseFormData();
    data.delete("file_thesis");
    data.delete("file_manual");
    const result = await updateProject(project.id, data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("กรุณาแนบไฟล์ Thesis (PDF)");
    expect(projectRow(project.id)?.status).toBe("pending");
    expect(uploadsDirContents()).toHaveLength(0);
  });

  it("rejects an invalid replacement file and leaves the old file intact", async () => {
    const projectId = await seedProject();
    const before = fileRows(projectId);
    const dirBefore = uploadsDirContents();

    const data = baseFormData();
    data.set("file_thesis", pdfFile("thesis.exe"));
    const result = await updateProject(projectId, data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("ต้องเป็น .pdf เท่านั้น"))).toBe(true);

    expect(fileRows(projectId)).toEqual(before);
    expect(uploadsDirContents()).toEqual(dirBefore);
    expect(projectRow(projectId)?.status).toBe("pending");
  });
});

describe("updateProject validation", () => {
  it("surfaces metadata validation errors in Thai and changes nothing", async () => {
    const projectId = await seedProject();
    const dirBefore = uploadsDirContents();

    const data = baseFormData();
    data.set("titleTh", "");
    data.delete("authors");
    data.set("semester", "3");
    const result = await updateProject(projectId, data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("กรุณากรอกชื่อโครงงานภาษาไทย");
    expect(result.errors).toContain("กรุณาระบุผู้จัดทำอย่างน้อย 1 คน");
    expect(result.errors).toContain("ภาคเรียนต้องเป็น 1 หรือ 2");

    expect(projectRow(projectId)?.titleTh).toBe("ระบบจัดการคลังสินค้า");
    expect(projectRow(projectId)?.status).toBe("pending");
    expect(uploadsDirContents()).toEqual(dirBefore);
  });

  it("requires the consent checkbox", async () => {
    const projectId = await seedProject();
    const data = baseFormData();
    data.delete("consent");
    const result = await updateProject(projectId, data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("กรุณาติ๊กยินยอมให้เผยแพร่เอกสาร");
    expect(projectRow(projectId)?.status).toBe("pending");
  });
});
