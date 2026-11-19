import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function ensureAdmin(
  email: string,
  password: string,
): Promise<"created" | "exists"> {
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_RE.test(normalized)) throw new Error("รูปแบบอีเมลไม่ถูกต้อง");
  if (password.length < 8) throw new Error("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");

  const db = getDb();
  const existing = db.select().from(users).where(eq(users.email, normalized)).get();
  if (existing) return "exists";

  const passwordHash = await bcrypt.hash(password, 10);
  db.insert(users).values({ email: normalized, passwordHash, role: "admin" }).run();
  return "created";
}