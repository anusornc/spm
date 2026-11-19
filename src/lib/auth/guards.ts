import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { readSessionToken, verifySession } from "@/lib/session";

export type CurrentUser = {
  id: number;
  email: string;
  role: "student" | "admin";
};

export class AuthError extends Error {}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const payload = verifySession(await readSessionToken());
  if (!payload) return null;
  const user = getDb().select().from(users).where(eq(users.id, payload.userId)).get();
  if (!user || user.status !== "active") return null;
  return { id: user.id, email: user.email, role: user.role };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("กรุณาเข้าสู่ระบบ");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new AuthError("เฉพาะผู้ดูแลระบบเท่านั้น");
  return user;
}