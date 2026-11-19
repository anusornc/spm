import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { register, login, me } from "@/lib/actions/auth";
import { createProject, listMyProjects } from "@/lib/actions/projects";
import { AuthError } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { files, projectAuthors, projects } from "@/lib/db/schema";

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
  return data;
}

async function registerStudent(email: string) {
  const result = await register({ email, password: "password123" });
  expect(result.ok).toBe(true);
}

describe("createProject", () => {
  it("creates a pending project with ordered authors and stores the file on disk", async () => {
    await registerStudent("owner@example.com");
    const result = await createProject(baseFormData());
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const db = getDb();
    const project = db.select().from(projects).where(eq(projects.id, result.projectId)).get();
    const owner = await me();
    expect(project?.status).toBe("pending");
    expect(project?.ownerId).toBe(owner?.id);
    expect(project?.consentAt).toBeGreaterThan(0);
    expect(project?.titleEn).toBe("Inventory Management System");

    const authors = db
      .select()
      .from(projectAuthors)
      .where(eq(projectAuthors.projectId, result.projectId))
      .all();
    expect(authors.map((a) => a.name)).toEqual(["นาย ก", "นางสาว ข"]);

    const fileRows = db.select().from(files).where(eq(files.projectId, result.projectId)).all();
    expect(fileRows).toHaveLength(1);
    expect(fileRows[0]).toMatchObject({
      kind: "thesis",
      originalName: "thesis.pdf",
      mime: "application/pdf",
      size: 9,
    });
    expect(fileRows[0].storedName).not.toBe("thesis.pdf");

    const storedPath = path.join(process.env.UPLOADS_DIR!, fileRows[0].storedName);
    expect(fs.readFileSync(storedPath, "utf8")).toBe("pdf-bytes");
  });

  it("accepts all optional file kinds", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    data.append("file_manual", pdfFile("manual.pdf"));
    data.append(
      "file_source",
      new File([Buffer.from("zip")], "code.zip", { type: "application/zip" }),
    );
    data.append(
      "file_slides",
      new File([Buffer.from("pptx")], "slides.pptx", {
        type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      }),
    );
    data.append("file_video", new File([Buffer.from("mp4")], "demo.mp4", { type: "video/mp4" }));

    const result = await createProject(data);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const kinds = getDb()
      .select()
      .from(files)
      .where(eq(files.projectId, result.projectId))
      .all()
      .map((f) => f.kind)
      .sort();
    expect(kinds).toEqual(["manual", "slides", "source", "thesis", "video"]);
  });

  it("requires the thesis file", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    data.delete("file_thesis");
    const result = await createProject(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("กรุณาแนบไฟล์ Thesis (PDF)");
  });

  it("reports missing required metadata", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    data.set("titleTh", "");
    data.delete("authors");
    data.set("semester", "3");
    data.set("major", "XX");
    const result = await createProject(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("กรุณากรอกชื่อโครงงานภาษาไทย");
    expect(result.errors).toContain("กรุณาระบุผู้จัดทำอย่างน้อย 1 คน");
    expect(result.errors).toContain("ภาคเรียนต้องเป็น 1 หรือ 2");
    expect(result.errors).toContain("สาขาต้องเป็น CS หรือ IT");
  });

  it("requires the consent checkbox", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    data.delete("consent");
    const result = await createProject(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("กรุณาติ๊กยินยอมให้เผยแพร่เอกสาร");
  });

  it("rejects a wrong extension", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    data.set("file_thesis", pdfFile("thesis.exe"));
    const result = await createProject(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("ต้องเป็น .pdf เท่านั้น"))).toBe(true);
  });

  it("rejects a mismatched MIME type", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    data.set("file_thesis", pdfFile("thesis.pdf", "bytes", "application/x-msdownload"));
    const result = await createProject(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("MIME"))).toBe(true);
  });

  it("rejects an oversized PDF (> 50MB)", async () => {
    await registerStudent("owner@example.com");
    const data = baseFormData();
    const big = new File([Buffer.alloc(50 * 1024 * 1024 + 1)], "big.pdf", {
      type: "application/pdf",
    });
    data.set("file_thesis", big);
    const result = await createProject(data);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("เกิน 50MB"))).toBe(true);
    expect(fs.readdirSync(process.env.UPLOADS_DIR!)).toHaveLength(0);
  });

  it("rejects guests", async () => {
    const result = await createProject(baseFormData());
    expect(result).toEqual({ ok: false, errors: ["กรุณาเข้าสู่ระบบ"] });
  });
});

describe("listMyProjects", () => {
  it("returns only the caller's projects with status", async () => {
    await registerStudent("a@example.com");
    await createProject(baseFormData());
    await registerStudent("b@example.com");
    const dataB = baseFormData();
    dataB.set("titleTh", "โครงงานของ ข");
    await createProject(dataB);

    const mineB = await listMyProjects();
    expect(mineB.map((p) => p.titleTh)).toEqual(["โครงงานของ ข"]);
    expect(mineB[0].status).toBe("pending");

    await login({ email: "a@example.com", password: "password123" });
    const mineA = await listMyProjects();
    expect(mineA.map((p) => p.titleTh)).toEqual(["ระบบจัดการคลังสินค้า"]);
  });

  it("rejects guests", async () => {
    await expect(listMyProjects()).rejects.toThrow(AuthError);
  });
});