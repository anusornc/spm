"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/guards";
import { credentialError } from "@/lib/auth/validate";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  SESSION_MAX_AGE_MS,
  clearSessionToken,
  signSession,
  writeSessionToken,
} from "@/lib/session";
import { checkRateLimit } from "@/lib/rate-limit";

export type AuthResult = { ok: true } | { ok: false; error: string };

async function getClientIp(): Promise<string> {
  try {
    const headersList = await headers();
    const forwarded = headersList.get("x-forwarded-for");
    return forwarded?.split(",")[0].trim() ?? "unknown";
  } catch {
    // In test environment, headers() is not available
    return "test";
  }
}

export async function register(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  // Rate limiting (skip in test environment)
  if (process.env.NODE_ENV !== "test") {
    const ip = await getClientIp();
    const rateCheck = checkRateLimit(`register:${ip}`, 3, 60000); // 3 attempts per minute
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `พยายามสมัครสมาชิกมากเกินไป กรุณาลองใหม่ใน ${rateCheck.retryAfter} วินาที`,
      };
    }
  }

  const email = input.email.trim().toLowerCase();
  const invalid = credentialError(email, input.password);
  if (invalid) return { ok: false, error: invalid };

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
  // Rate limiting (skip in test environment)
  if (process.env.NODE_ENV !== "test") {
    const ip = await getClientIp();
    const rateCheck = checkRateLimit(`login:${ip}`, 5, 60000); // 5 attempts per minute
    if (!rateCheck.allowed) {
      return {
        ok: false,
        error: `พยายามเข้าสู่ระบบมากเกินไป กรุณาลองใหม่ใน ${rateCheck.retryAfter} วินาที`,
      };
    }
  }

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

// จุดอ่าน session ที่ client เรียกได้ ('use server' boundary) — เทสต์ใช้ seam นี้ตรวจสถานะ login
export async function me(): Promise<CurrentUser | null> {
  return getCurrentUser();
}