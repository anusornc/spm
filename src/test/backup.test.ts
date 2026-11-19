import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";

const scriptPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../scripts/backup.mjs",
);

function envPath(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set by the test harness`);
  return value;
}

function runBackup(backupDir: string) {
  return spawnSync(process.execPath, [scriptPath], {
    env: { ...process.env, BACKUP_DIR: backupDir },
    encoding: "utf8",
  });
}

function backupRunDirs(backupDir: string): string[] {
  return fs
    .readdirSync(backupDir)
    .filter((name) => fs.statSync(path.join(backupDir, name)).isDirectory());
}

describe("backup script", () => {
  it("backs up a live WAL database and the uploads directory", () => {
    const dbPath = envPath("DATABASE_PATH");
    const uploadsDir = envPath("UPLOADS_DIR");
    const backupDir = path.join(path.dirname(dbPath), "backups");

    // Fixture: WAL-mode DB with committed data. The writer connection stays
    // open while the script runs, proving the online backup API copes with a
    // live database instead of requiring the app to stop.
    const live = new Database(dbPath);
    live.pragma("journal_mode = WAL");
    live.exec("CREATE TABLE probe (id INTEGER PRIMARY KEY, note TEXT)");
    live.prepare("INSERT INTO probe (note) VALUES (?)").run("ก่อน backup");
    fs.writeFileSync(path.join(uploadsDir, "thesis.pdf"), "pdf-bytes");
    fs.mkdirSync(path.join(uploadsDir, "nested"));
    fs.writeFileSync(path.join(uploadsDir, "nested", "source.zip"), "zip-bytes");

    try {
      const result = runBackup(backupDir);
      expect(result.status).toBe(0);

      const runs = backupRunDirs(backupDir);
      expect(runs).toHaveLength(1);
      const runDir = path.join(backupDir, runs[0]);

      // Uploads copied byte-for-byte, including nested directories.
      expect(fs.readFileSync(path.join(runDir, "uploads", "thesis.pdf"), "utf8")).toBe("pdf-bytes");
      expect(fs.readFileSync(path.join(runDir, "uploads", "nested", "source.zip"), "utf8")).toBe(
        "zip-bytes",
      );

      // The backed-up DB is readable and contains the committed rows.
      const restored = new Database(path.join(runDir, path.basename(dbPath)), { readonly: true });
      try {
        expect(restored.pragma("integrity_check", { simple: true })).toBe("ok");
        const rows = restored.prepare("SELECT note FROM probe ORDER BY id").all() as {
          note: string;
        }[];
        expect(rows.map((row) => row.note)).toEqual(["ก่อน backup"]);
      } finally {
        restored.close();
      }
    } finally {
      live.close();
    }
  });

  it("still backs up the database when the uploads directory is missing", () => {
    const dbPath = envPath("DATABASE_PATH");
    const backupDir = path.join(path.dirname(dbPath), "backups");
    fs.rmSync(envPath("UPLOADS_DIR"), { recursive: true, force: true });

    const live = new Database(dbPath);
    live.exec("CREATE TABLE probe (id INTEGER PRIMARY KEY)");
    try {
      const result = runBackup(backupDir);
      expect(result.status).toBe(0);

      const runs = backupRunDirs(backupDir);
      expect(runs).toHaveLength(1);
      const runDir = path.join(backupDir, runs[0]);
      expect(fs.existsSync(path.join(runDir, path.basename(dbPath)))).toBe(true);
      expect(fs.readdirSync(path.join(runDir, "uploads"))).toEqual([]);
    } finally {
      live.close();
    }
  });
});
