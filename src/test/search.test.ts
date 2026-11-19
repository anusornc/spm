import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { approveProject, rejectProject } from "@/lib/actions/admin";
import { login, register } from "@/lib/actions/auth";
import { createProject } from "@/lib/actions/projects";
import { updateProject } from "@/lib/actions/project-edit";
import { searchProjects } from "@/lib/actions/search";
import { ensureAdmin } from "@/lib/auth/seed";
import { getDb } from "@/lib/db";
import { projectAuthors, projects } from "@/lib/db/schema";

const ADMIN = { email: "admin@example.com", password: "adminpass123" };
const STUDENT = { email: "student@example.com", password: "password123" };

function formData(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  data.append("titleTh", overrides.titleTh ?? "ระบบจัดการคลังสินค้า");
  data.append("titleEn", overrides.titleEn ?? "Inventory System");
  data.append("abstract", overrides.abstract ?? "บทคัดย่อเกี่ยวกับการจัดการคลัง");
  data.append("keywords", overrides.keywords ?? "คลังสินค้า, การจัดการ");
  data.append("academicYear", overrides.academicYear ?? "2568");
  data.append("semester", "1");
  data.append("major", overrides.major ?? "CS");
  data.append("advisor", overrides.advisor ?? "อ.สมชาย");
  data.append("authors", overrides.authors ?? "นาย ก");
  data.append("consent", "on");
  data.append("file_thesis", new File([Buffer.from("pdf")], "thesis.pdf", { type: "application/pdf" }));
  return data;
}

async function seedApproved(overrides: Record<string, string> = {}): Promise<number> {
  await register(STUDENT);
  const created = await createProject(formData(overrides));
  expect(created.ok).toBe(true);
  if (!created.ok) throw new Error("setup failed");
  await ensureAdmin(ADMIN.email, ADMIN.password);
  await login(ADMIN);
  expect(await approveProject(created.projectId)).toEqual({ ok: true });
  return created.projectId;
}

describe("searchProjects — Thai/English substring", () => {
  it("finds a Thai substring without word segmentation", async () => {
    const id = await seedApproved();
    const found = await searchProjects({ q: "ระบบจัด" });
    expect(found.map((p) => p.id)).toContain(id);
  });

  it("matches English case-insensitively", async () => {
    const id = await seedApproved();
    expect((await searchProjects({ q: "inventory" })).map((p) => p.id)).toContain(id);
    expect((await searchProjects({ q: "INVENTORY" })).map((p) => p.id)).toContain(id);
  });

  it("searches abstract, keywords, and author names", async () => {
    const id = await seedApproved({ authors: "สมหญิง ใจดี" });
    expect((await searchProjects({ q: "การจัดการคลัง" })).map((p) => p.id)).toContain(id);
    expect((await searchProjects({ q: "คลังสินค้า" })).map((p) => p.id)).toContain(id);
    expect((await searchProjects({ q: "สมหญิง" })).map((p) => p.id)).toContain(id);
  });

  it("falls back to LIKE for queries shorter than 3 characters", async () => {
    const id = await seedApproved();
    expect((await searchProjects({ q: "คล" })).map((p) => p.id)).toContain(id);
  });
});

describe("searchProjects — filters", () => {
  it("filters by year, major, and advisor, alone and combined with q", async () => {
    const cs2568 = await seedApproved({ titleTh: "โครงงาน CS ปี 68", major: "CS", academicYear: "2568", advisor: "อ.สมชาย" });
    const it2567 = await seedApproved({ titleTh: "โครงงาน IT ปี 67", major: "IT", academicYear: "2567", advisor: "อ.สมหญิง" });

    expect((await searchProjects({ year: 2567 })).map((p) => p.id)).toEqual([it2567]);
    expect((await searchProjects({ major: "CS" })).map((p) => p.id)).toEqual([cs2568]);
    expect((await searchProjects({ advisor: "สมหญิง" })).map((p) => p.id)).toEqual([it2567]);
    expect((await searchProjects({ q: "โครงงาน", major: "IT", year: 2567 })).map((p) => p.id)).toEqual([it2567]);
    expect((await searchProjects({ q: "โครงงาน", major: "CS", year: 2567 })).map((p) => p.id)).toEqual([]);
  });

  it("returns only approved projects", async () => {
    const approvedId = await seedApproved({ titleTh: "โครงงานอนุมัติ ค้นหาเจอ" });
    await register(STUDENT);
    const pending = await createProject(formData({ titleTh: "โครงงานรออนุมัติ ค้นหาไม่เจอ" }));
    expect(pending.ok).toBe(true);
    if (!pending.ok) return;
    await login(ADMIN);
    await rejectProject(pending.projectId, "ไม่ผ่าน");

    const found = await searchProjects({ q: "ค้นหา" });
    expect(found.map((p) => p.id)).toEqual([approvedId]);
  });
});

describe("searchProjects — trigger sync", () => {
  it("reflects project updates immediately", async () => {
    const id = await seedApproved();
    getDb().update(projects).set({ titleTh: "ชื่อใหม่ล่าสุด" }).where(eq(projects.id, id)).run();
    expect((await searchProjects({ q: "ชื่อใหม่ล่าสุด" })).map((p) => p.id)).toContain(id);
    expect((await searchProjects({ q: "ระบบจัดการคลังสินค้า" })).map((p) => p.id)).not.toContain(id);
  });

  it("reflects author changes immediately", async () => {
    const id = await seedApproved();
    getDb().insert(projectAuthors).values({ projectId: id, name: "ผู้จัดทำใหม่", position: 1 }).run();
    expect((await searchProjects({ q: "ผู้จัดทำใหม่" })).map((p) => p.id)).toContain(id);
  });

  it("removes deleted projects from the index", async () => {
    const id = await seedApproved();
    getDb().delete(projects).where(eq(projects.id, id)).run();
    expect((await searchProjects({ q: "ระบบจัด" })).map((p) => p.id)).not.toContain(id);
  });

  it("owner edit → re-approval cycle stays consistent with search visibility (06+07)", async () => {
    const id = await seedApproved();
    await login(STUDENT);
    const result = await updateProject(id, formData({ titleTh: "ชื่อหลังแก้ไขโดยเจ้าของ" }));
    expect(result.ok).toBe(true);

    // แก้แล้วกลับ pending → ต้องไม่โผล่ในผลค้นของ guest จนกว่าจะอนุมัติใหม่
    expect((await searchProjects({ q: "ชื่อหลังแก้ไขโดยเจ้าของ" })).map((p) => p.id)).not.toContain(id);

    await login(ADMIN);
    await approveProject(id);
    expect((await searchProjects({ q: "ชื่อหลังแก้ไขโดยเจ้าของ" })).map((p) => p.id)).toContain(id);
    expect((await searchProjects({ q: "ระบบจัดการคลังสินค้า" })).map((p) => p.id)).not.toContain(id);
  });
});