import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "spm_session";
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionPayload = {
  userId: number;
  role: "student" | "admin";
  exp: number;
};

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET environment variable is required in production");
  }
  return s ?? "spm-dev-secret-change-in-production";
}

export function signSession(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot === -1) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.userId !== "number" || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

const testJar = new Map<string, string>();

export function clearTestJar(): void {
  testJar.clear();
}

function isTestAdapter(): boolean {
  return process.env.SESSION_ADAPTER === "test";
}

export async function readSessionToken(): Promise<string | undefined> {
  if (isTestAdapter()) return testJar.get(SESSION_COOKIE);
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function writeSessionToken(token: string): Promise<void> {
  if (isTestAdapter()) {
    testJar.set(SESSION_COOKIE, token);
    return;
  }
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_MS / 1000,
    secure: process.env.COOKIE_SECURE === "true",
  });
}

export async function clearSessionToken(): Promise<void> {
  if (isTestAdapter()) {
    testJar.delete(SESSION_COOKIE);
    return;
  }
  (await cookies()).delete(SESSION_COOKIE);
}