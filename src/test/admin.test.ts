import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  approveProject,
  listPendingProjects,
  rejectProject,
} from "@/lib/actions/admin";
import { listApprovedProjects, listMyProjects, createProject } from "@/lib/actions/projects";
import { AuthError } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { asAdmin, asGuest, asStudent } from "./harness";

const ADMIN = { email: "admin@example.com", password: "adminpass123" };
const STUDENT = { email: "student@example.com", password: "password123" };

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

async function seedPendingProject(): Promise<number> {
  await asStudent(STUDENT);
  const result = await createProject(baseFormData());
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("setup failed");
  return result.projectId;
}

async function loginAdmin() {
  await asAdmin(ADMIN);
}

describe("listPendingProjects", () => {
  it("shows pending projects with owner and review data, oldest first", async () => {
    const firstId = await seedPendingProject();
    const secondData = baseFormData();
    secondData.set("titleTh", "โครงงานที่สอง");
    const second = await createProject(secondData);
    expect(second.ok).toBe(true);

    await loginAdmin();
    const queue = await listPendingProjects();
    expect(queue.map((p) => p.id)).toEqual([firstId, second.ok ? second.projectId : -1]);
    expect(queue[0]).toMatchObject({
      titleTh: "ระบบจัดการคลังสินค้า",
      ownerEmail: STUDENT.email,
      abstract: "บทคัดย่อทดสอบ",
      authors: ["นาย ก"],
    });
    expect(queue[0].files).toEqual([
      { kind: "thesis", originalName: "thesis.pdf", size: 3 },
    ]);
  });

  it("rejects students and guests", async () => {
    await seedPendingProject();
    await asGuest();
    await expect(listPendingProjects()).rejects.toThrow(AuthError);
    await asStudent(STUDENT);
    await expect(listPendingProjects()).rejects.toThrow(AuthError);
  });
});

describe("approveProject", () => {
  it("moves pending → approved and makes it public", async () => {
    const projectId = await seedPendingProject();
    await loginAdmin();
    expect(await approveProject(projectId)).toEqual({ ok: true });

    expect(getDb().select().from(projects).where(eq(projects.id, projectId)).get()?.status).toBe(
      "approved",
    );
    expect((await listPendingProjects()).map((p) => p.id)).not.toContain(projectId);
    expect((await listApprovedProjects()).map((p) => p.id)).toContain(projectId);
  });

  it("clears a previous rejection reason when approved", async () => {
    const projectId = await seedPendingProject();
    await loginAdmin();
    await rejectProject(projectId, "เอกสารไม่ครบ");
    expect(await approveProject(projectId)).toEqual({ ok: true });
    const row = getDb().select().from(projects).where(eq(projects.id, projectId)).get();
    expect(row?.status).toBe("approved");
    expect(row?.rejectionReason).toBeNull();
  });

  it("reports a missing project", async () => {
    await loginAdmin();
    expect(await approveProject(9999)).toEqual({ ok: false, error: "ไม่พบโครงงาน" });
  });

  it("blocks students and guests without changing status", async () => {
    const projectId = await seedPendingProject();
    await asGuest();
    expect(await approveProject(projectId)).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบ",
    });
    await asStudent(STUDENT);
    expect(await approveProject(projectId)).toEqual({
      ok: false,
      error: "เฉพาะผู้ดูแลระบบเท่านั้น",
    });
    expect(getDb().select().from(projects).where(eq(projects.id, projectId)).get()?.status).toBe(
      "pending",
    );
  });
});

describe("rejectProject", () => {
  it("requires a reason and leaves status unchanged when missing", async () => {
    const projectId = await seedPendingProject();
    await loginAdmin();
    expect(await rejectProject(projectId, "   ")).toEqual({
      ok: false,
      error: "กรุณาระบุเหตุผลที่ปฏิเสธ",
    });
    expect(getDb().select().from(projects).where(eq(projects.id, projectId)).get()?.status).toBe(
      "pending",
    );
  });

  it("moves pending → rejected with reason visible to the owner", async () => {
    const projectId = await seedPendingProject();
    await loginAdmin();
    expect(await rejectProject(projectId, "ไฟล์ Thesis เปิดไม่ได้")).toEqual({ ok: true });

    const row = getDb().select().from(projects).where(eq(projects.id, projectId)).get();
    expect(row?.status).toBe("rejected");
    expect(row?.rejectionReason).toBe("ไฟล์ Thesis เปิดไม่ได้");

    expect((await listApprovedProjects()).map((p) => p.id)).not.toContain(projectId);

    await asStudent(STUDENT);
    const mine = await listMyProjects();
    expect(mine[0]).toMatchObject({
      status: "rejected",
      rejectionReason: "ไฟล์ Thesis เปิดไม่ได้",
    });
  });

  it("blocks students and guests", async () => {
    const projectId = await seedPendingProject();
    await asGuest();
    expect(await rejectProject(projectId, "เหตุผล")).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบ",
    });
    await asStudent(STUDENT);
    expect(await rejectProject(projectId, "เหตุผล")).toEqual({
      ok: false,
      error: "เฉพาะผู้ดูแลระบบเท่านั้น",
    });
  });
});