"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  SESSION_MAX_AGE_MS,
  clearSessionToken,
  signSession,
  writeSessionToken,
} from "@/lib/session";

export type AuthResult = { ok: true } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "รูปแบบอีเมลไม่ถูกต้อง" };
  if (input.password.length < 8) {
    return { ok: false, error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
  }

  const db = getDb();
  if (db.select().from(users).where(eq(users.email, email)).get()) {
    return { ok: false, error: "อีเมลนี้ถูกใช้แล้ว" };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = db.insert(users).values({ email, passwordHash }).returning().get();
  await writeSessionToken(
    signSession({ userId: user.id, role: user.role, exp: Date.now() + SESSION_MAX_AGE_MS }),
  );
  return { ok: true };
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const user = getDb().select().from(users).where(eq(users.email, email)).get();
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    return { ok: false, error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
  }
  if (user.status !== "active") {
    return { ok: false, error: "บัญชีนี้ถูกระงับการใช้งาน" };
  }
  await writeSessionToken(
    signSession({ userId: user.id, role: user.role, exp: Date.now() + SESSION_MAX_AGE_MS }),
  );
  return { ok: true };
}

export async function logout(): Promise<AuthResult> {
  await clearSessionToken();
  return { ok: true };
}

export async function me(): Promise<CurrentUser | null> {
  return getCurrentUser();
}