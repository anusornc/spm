import { describe, expect, it } from "vitest";
import { listApprovedProjects } from "@/lib/actions/projects";
import { getDb, getSqlite } from "@/lib/db";
import { projects, users } from "@/lib/db/schema";

function seedUser() {
  return getDb()
    .insert(users)
    .values({ email: "student@example.com", passwordHash: "hash" })
    .returning()
    .get();
}

function seedProject(ownerId: number, overrides: Partial<typeof projects.$inferInsert> = {}) {
  return getDb()
    .insert(projects)
    .values({
      ownerId,
      titleTh: "ระบบจัดการคลังสินค้า",
      abstract: "บทคัดย่อทดสอบ",
      keywords: "คลังสินค้า",
      academicYear: 2568,
      semester: 1,
      major: "CS",
      ...overrides,
    })
    .returning()
    .get();
}

describe("listApprovedProjects", () => {
  it("returns an empty list on an empty database", async () => {
    expect(await listApprovedProjects()).toEqual([]);
  });

  it("returns only approved projects, newest first", async () => {
    const user = seedUser();
    seedProject(user.id, { status: "pending", titleTh: "รอตรวจ" });
    seedProject(user.id, { status: "rejected", titleTh: "ถูกปฏิเสธ" });
    const older = seedProject(user.id, { status: "approved", titleTh: "เก่ากว่า", createdAt: 1000 });
    const newer = seedProject(user.id, { status: "approved", titleTh: "ใหม่กว่า", createdAt: 2000 });

    const result = await listApprovedProjects();

    expect(result.map((p) => p.id)).toEqual([newer.id, older.id]);
    expect(result.every((p) => p.titleTh !== "รอตรวจ" && p.titleTh !== "ถูกปฏิเสธ")).toBe(true);
  });
});

describe("FTS5 trigram tokenizer", () => {
  it("matches a Thai substring without word segmentation", () => {
    const sqlite = getSqlite();
    sqlite.exec("CREATE VIRTUAL TABLE fts_probe USING fts5(content, tokenize='trigram')");
    sqlite.prepare("INSERT INTO fts_probe VALUES (?)").run("ระบบจัดการคลังสินค้า");

    const hit = sqlite
      .prepare("SELECT count(*) AS c FROM fts_probe WHERE fts_probe MATCH 'ระบบจัด'")
      .get() as { c: number };

    expect(hit.c).toBe(1);
  });
});