#!/usr/bin/env node
/**
 * SPM nightly backup.
 *
 * - SQLite: uses better-sqlite3's ONLINE BACKUP API, which produces a
 *   consistent snapshot even while the app is running and writing in WAL
 *   mode. Never raw-copy a live database file.
 * - Uploads: recursive copy of the uploads directory.
 *
 * Output layout: <BACKUP_DIR>/<UTC timestamp>/<db filename> + uploads/
 *
 * Environment:
 *   DATABASE_PATH  source SQLite file   (default ./data/spm.db)
 *   UPLOADS_DIR    source uploads dir   (default ./uploads)
 *   BACKUP_DIR     backup destination   (default ./backups)
 *
 * Example crontab entry (nightly at 02:00):
 *   0 2 * * * cd /opt/spm && /usr/bin/node scripts/backup.mjs >> /var/log/spm-backup.log 2>&1
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "spm.db");
const uploadsDir = process.env.UPLOADS_DIR ?? path.join(process.cwd(), "uploads");
const backupRoot = process.env.BACKUP_DIR ?? path.join(process.cwd(), "backups");

async function main() {
  if (!fs.existsSync(dbPath)) {
    throw new Error(`database not found: ${dbPath} (set DATABASE_PATH if it lives elsewhere)`);
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const destDir = path.join(backupRoot, stamp);
  fs.mkdirSync(destDir, { recursive: true });

  // 1) Online backup — safe with concurrent readers/writers (WAL).
  const dbFile = path.join(destDir, path.basename(dbPath));
  const source = new Database(dbPath, { readonly: true });
  try {
    await source.backup(dbFile);
  } finally {
    source.close();
  }

  // 2) Make the snapshot self-contained and verify it. The backup API
  // copies the source's WAL journal mode into the destination; switching
  // the snapshot to DELETE mode checkpoints everything into the single
  // .db file so no -wal/-shm sidecars need to travel with the backup.
  const snapshot = new Database(dbFile);
  let integrity;
  try {
    snapshot.pragma("journal_mode = DELETE");
    integrity = snapshot.pragma("integrity_check", { simple: true });
  } finally {
    snapshot.close();
  }
  if (integrity !== "ok") {
    throw new Error(`backup integrity check failed: ${integrity}`);
  }

  // 3) Copy uploaded files (an absent uploads dir yields an empty copy).
  const uploadsDest = path.join(destDir, "uploads");
  if (fs.existsSync(uploadsDir)) {
    fs.cpSync(uploadsDir, uploadsDest, { recursive: true });
  } else {
    fs.mkdirSync(uploadsDest, { recursive: true });
    console.warn(`uploads directory not found (${uploadsDir}); backed up an empty uploads/`);
  }

  console.log(`Backup complete: ${destDir}`);
  console.log(`  DB:      ${dbFile} (integrity_check: ${integrity})`);
  console.log(`  Uploads: ${uploadsDest}`);
}

main().catch((err) => {
  console.error(`Backup failed: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
