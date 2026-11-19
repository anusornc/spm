import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

type Db = BetterSQLite3Database<typeof schema>;

const connections = new Map<string, { sqlite: Database.Database; db: Db }>();

export function resolveDbPath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "spm.db");
}

export function resolveUploadsDir(): string {
  return process.env.UPLOADS_DIR ?? path.join(process.cwd(), "uploads");
}

export function getDb(dbPath = resolveDbPath()): Db {
  return getConnection(dbPath).db;
}

export function getSqlite(dbPath = resolveDbPath()): Database.Database {
  return getConnection(dbPath).sqlite;
}

export function closeAllDbs(): void {
  for (const { sqlite } of connections.values()) sqlite.close();
  connections.clear();
}

function getConnection(dbPath: string) {
  const existing = connections.get(dbPath);
  if (existing) return existing;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });

  const connection = { sqlite, db };
  connections.set(dbPath, connection);
  return connection;
}