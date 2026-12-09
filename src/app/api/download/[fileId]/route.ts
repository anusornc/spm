import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { eq, sql } from "drizzle-orm";
import { getDb, resolveUploadsDir } from "@/lib/db";
import { files, projects } from "@/lib/db/schema";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await params;
  const id = Number.parseInt(fileId, 10);
  if (!Number.isInteger(id)) return new Response("ไม่พบไฟล์", { status: 404 });

  const db = getDb();
  const row = db
    .select({ file: files, status: projects.status })
    .from(files)
    .innerJoin(projects, eq(files.projectId, projects.id))
    .where(eq(files.id, id))
    .get();
  if (!row || row.status !== "approved") {
    return new Response("ไม่พบไฟล์", { status: 404 });
  }

  const uploadsDir = resolveUploadsDir();
  const filePath = path.join(uploadsDir, row.file.storedName);
  const resolved = path.resolve(filePath);
  const uploadsResolved = path.resolve(uploadsDir);

  // Path traversal protection
  if (!resolved.startsWith(uploadsResolved)) {
    return new Response("ไม่พบไฟล์", { status: 404 });
  }

  try {
    await fs.access(filePath);
  } catch {
    return new Response("ไม่พบไฟล์", { status: 404 });
  }

  db.update(projects)
    .set({ downloadCount: sql`${projects.downloadCount} + 1` })
    .where(eq(projects.id, row.file.projectId))
    .run();

  const inline = row.file.kind === "thesis" || row.file.kind === "manual";
  const disposition = `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(row.file.originalName)}`;

  return new Response(Readable.toWeb(createReadStream(filePath)) as ReadableStream<Uint8Array>, {
    headers: {
      "Content-Type": row.file.mime,
      "Content-Disposition": disposition,
      "Content-Length": String(row.file.size),
    },
  });
}