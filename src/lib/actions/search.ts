"use server";

import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import type { ProjectSummary } from "./projects";

export type SearchInput = {
  q?: string;
  year?: number;
  major?: string;
  advisor?: string;
};

export async function searchProjects(input: SearchInput): Promise<ProjectSummary[]> {
  const q = (input.q ?? "").trim();
  const conditions = [sql`p.status = 'approved'`];
  let useRank = false;

  if (q.length >= 3) {
    const match = `"${q.replaceAll('"', '""')}"`;
    conditions.push(sql`projects_fts MATCH ${match}`);
    useRank = true;
  } else if (q.length > 0) {
    // trigram needs >= 3 chars; fall back to LIKE for shorter queries
    const like = `%${q}%`;
    conditions.push(
      sql`(projects_fts.title_th LIKE ${like} OR projects_fts.title_en LIKE ${like} OR projects_fts.abstract LIKE ${like} OR projects_fts.keywords LIKE ${like} OR projects_fts.authors LIKE ${like})`,
    );
  }

  if (Number.isInteger(input.year)) conditions.push(sql`p.academic_year = ${input.year}`);
  if (input.major === "CS" || input.major === "IT") conditions.push(sql`p.major = ${input.major}`);
  const advisor = (input.advisor ?? "").trim();
  if (advisor) conditions.push(sql`p.advisor LIKE ${`%${advisor}%`}`);

  const where = sql.join(conditions, sql` AND `);
  const order = useRank ? sql`projects_fts.rank` : sql`p.created_at DESC, p.id DESC`;

  return getDb().all<ProjectSummary>(sql`
    SELECT p.id AS id, p.title_th AS titleTh, p.title_en AS titleEn,
           p.academic_year AS academicYear, p.semester AS semester, p.major AS major,
           p.download_count AS downloadCount, p.created_at AS createdAt
    FROM projects_fts
    JOIN projects p ON p.id = projects_fts.project_id
    WHERE ${where}
    ORDER BY ${order}
    LIMIT 50
  `);
}