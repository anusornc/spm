import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/download/[fileId]/route";
import { approveProject } from "@/lib/actions/admin";
import { login, register } from "@/lib/actions/auth";
import { createProject } from "@/lib/actions/projects";
import { getProjectDetail, getPublicStats, listPopularProjects } from "@/lib/actions/public";
import { ensureAdmin } from "@/lib/auth/seed";
import { getDb } from "@/lib/db";
import { files, projects } from "@/lib/db/schema";

const ADMIN = { email: "admin@example.com", password: "adminpass123" };
const STUDENT = { email: "student@example.com", password: "password123" };

function baseFormData(title = "ระบบจัดการคลังสินค้า"): FormData {
  const data = new FormData();
  data.append("titleTh", title);
  data.append("titleEn", "Inventory System");
  data.append("abstract", "บทคัดย่อทดสอบ");
  data.append("keywords", "คลังสินค้า");
  data.append("academicYear", "2568");
  data.append("semester", "1");
  data.append("major", "CS");
  data.append("advisor", "อ.ทดสอบ");
  data.append("authors", "นาย ก");
  data.append("authors", "นางสาว ข");
  data.append("consent", "on");
  data.append("file_thesis", new File([Buffer.from("pdf-bytes")], "thesis.pdf", { type: "application/pdf" }));
  data.append("file_source", new File([Buffer.from("zip-bytes")], "code.zip", { type: "application/zip" }));
  return data;
}

async function seedApprovedProject(title?: string) {
  await register(STUDENT);
  const created = await createProject(baseFormData(title));
  expect(created.ok).toBe(true);
  if (!created.ok) throw new Error("setup failed");
  await ensureAdmin(ADMIN.email, ADMIN.password);
  await login(ADMIN);
  expect(await approveProject(created.projectId)).toEqual({ ok: true });
  const fileRows = getDb().select().from(files).where(eq(files.projectId, created.projectId)).all();
  return {
    projectId: created.projectId,
    thesis: fileRows.find((f) => f.kind === "thesis")!,
    source: fileRows.find((f) => f.kind === "source")!,
  };
}

function download(fileId: number | string) {
  return GET(new Request(`http://localhost/api/download/${fileId}`), {
    params: Promise.resolve({ fileId: String(fileId) }),
  });
}

describe("getProjectDetail", () => {
  it("returns full public data for an approved project", async () => {
    const { projectId } = await seedApprovedProject();
    const detail = await getProjectDetail(projectId);
    expect(detail).toMatchObject({
      titleTh: "ระบบจัดการคลังสินค้า",
      titleEn: "Inventory System",
      abstract: "บทคัดย่อทดสอบ",
      advisor: "อ.ทดสอบ",
      authors: ["นาย ก", "นางสาว ข"],
    });
    expect(detail?.files.map((f) => f.kind).sort()).toEqual(["source", "thesis"]);
  });

  it("returns null for pending, rejected, and missing projects", async () => {
    await register(STUDENT);
    const created = await createProject(baseFormData());
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(await getProjectDetail(created.projectId)).toBeNull();

    await ensureAdmin(ADMIN.email, ADMIN.password);
    await login(ADMIN);
    const { rejectProject } = await import("@/lib/actions/admin");
    await rejectProject(created.projectId, "ไม่ผ่าน");
    expect(await getProjectDetail(created.projectId)).toBeNull();
    expect(await getProjectDetail(9999)).toBeNull();
  });
});

describe("getPublicStats", () => {
  it("returns zeros on an empty archive", async () => {
    expect(await getPublicStats()).toEqual({ projects: 0, downloads: 0 });
  });

  it("counts only approved projects and their downloads", async () => {
    const { thesis } = await seedApprovedProject();
    await download(thesis.id);
    await download(thesis.id);
    await register(STUDENT);
    const pending = await createProject(baseFormData("โครงงานรออนุมัติ"));
    expect(pending.ok).toBe(true);

    expect(await getPublicStats()).toEqual({ projects: 1, downloads: 2 });
  });
});

describe("download route", () => {
  it("serves an approved thesis inline and counts the download", async () => {
    const { projectId, thesis } = await seedApprovedProject();
    const response = await download(thesis.id);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toMatch(/^inline/);
    expect(await response.text()).toBe("pdf-bytes");
    expect(
      getDb().select().from(projects).where(eq(projects.id, projectId)).get()?.downloadCount,
    ).toBe(1);
  });

  it("serves non-PDF files as attachment with the original filename", async () => {
    const { source } = await seedApprovedProject();
    const response = await download(source.id);
    expect(response.status).toBe(200);
    const disposition = response.headers.get("content-disposition") ?? "";
    expect(disposition).toMatch(/^attachment/);
    expect(disposition).toContain(encodeURIComponent("code.zip"));
    expect(await response.text()).toBe("zip-bytes");
  });

  it("accumulates the counter across downloads and drives popularity order", async () => {
    const first = await seedApprovedProject("โครงงานนิยม");
    const second = await seedApprovedProject("โครงงานทั่วไป");
    await download(first.thesis.id);
    await download(first.thesis.id);
    await download(second.thesis.id);

    const popular = await listPopularProjects();
    expect(popular.map((p) => p.id)).toEqual([first.projectId, second.projectId]);
    expect(popular[0].downloadCount).toBe(2);
  });

  it("blocks files of pending projects without counting", async () => {
    await register(STUDENT);
    const created = await createProject(baseFormData());
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const fileRow = getDb().select().from(files).where(eq(files.projectId, created.projectId)).get()!;
    const response = await download(fileRow.id);
    expect(response.status).toBe(404);
    expect(
      getDb().select().from(projects).where(eq(projects.id, created.projectId)).get()?.downloadCount,
    ).toBe(0);
  });

  it("returns 404 for missing or invalid file ids", async () => {
    expect((await download(9999)).status).toBe(404);
    expect((await download("abc")).status).toBe(404);
  });
});