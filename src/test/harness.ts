import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type TempEnv = {
  dir: string;
  dbPath: string;
  uploadsDir: string;
  cleanup: () => void;
};

export function createTempEnv(): TempEnv {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spm-test-"));
  const dbPath = path.join(dir, "test.db");
  const uploadsDir = path.join(dir, "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  process.env.DATABASE_PATH = dbPath;
  process.env.UPLOADS_DIR = uploadsDir;

  return {
    dir,
    dbPath,
    uploadsDir,
    cleanup() {
      delete process.env.DATABASE_PATH;
      delete process.env.UPLOADS_DIR;
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}