import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { credentialError } from "./validate";

export async function ensureAdmin(
  email: string,
  password: string,
): Promise<"created" | "exists"> {
  const normalized = email.trim().toLowerCase();
  const invalid = credentialError(normalized, password);
  if (invalid) throw new Error(invalid);

  const db = getDb();
  const existing = db.select().from(users).where(eq(users.email, normalized)).get();
  if (existing) return "exists";

  const passwordHash = await bcrypt.hash(password, 10);
  db.insert(users).values({ email: normalized, passwordHash, role: "admin" }).run();
  return "created";
}