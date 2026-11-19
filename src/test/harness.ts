import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { login, register } from "@/lib/actions/auth";
import { ensureAdmin } from "@/lib/auth/seed";
import { clearTestJar } from "@/lib/session";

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

export const TEST_STUDENT = { email: "student@example.com", password: "password123" };
export const TEST_ADMIN = { email: "admin@example.com", password: "adminpass123" };

// Session state is a deliberate act in tests: register() auto-logs-in, so every
// role switch goes through these helpers instead of relying on a lingering jar.
export async function asGuest(): Promise<void> {
  clearTestJar();
}

export async function asStudent(
  creds: { email: string; password: string } = TEST_STUDENT,
): Promise<void> {
  const registered = await register(creds);
  if (!registered.ok) {
    const loggedIn = await login(creds);
    if (!loggedIn.ok) throw new Error(`asStudent failed: ${loggedIn.error}`);
  }
}

export async function asAdmin(
  creds: { email: string; password: string } = TEST_ADMIN,
): Promise<void> {
  await ensureAdmin(creds.email, creds.password);
  const loggedIn = await login(creds);
  if (!loggedIn.ok) throw new Error(`asAdmin failed: ${loggedIn.error}`);
}