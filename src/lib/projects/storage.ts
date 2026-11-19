import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { resolveUploadsDir } from "@/lib/db";
import { FILE_RULES, type FileKind } from "./validation";

export type StoredFile = {
  kind: FileKind;
  storedName: string;
  originalName: string;
  size: number;
  mime: string;
};

export async function saveUpload(file: File, kind: FileKind): Promise<StoredFile> {
  const dir = resolveUploadsDir();
  await fs.mkdir(dir, { recursive: true });
  const storedName = `${randomUUID()}${FILE_RULES[kind].ext}`;
  await fs.writeFile(path.join(dir, storedName), Buffer.from(await file.arrayBuffer()));
  return {
    kind,
    storedName,
    originalName: file.name,
    size: file.size,
    mime: file.type,
  };
}

export async function removeStoredFiles(storedNames: string[]): Promise<void> {
  const dir = resolveUploadsDir();
  await Promise.all(storedNames.map((name) => fs.rm(path.join(dir, name), { force: true })));
}