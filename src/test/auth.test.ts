import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { login, logout, me, register } from "@/lib/actions/auth";
import { AuthError, requireAdmin, requireUser } from "@/lib/auth/guards";
import { ensureAdmin } from "@/lib/auth/seed";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { signSession, writeSessionToken } from "@/lib/session";

const student = { email: "student@example.com", password: "password123" };

describe("register", () => {
  it("creates a student account and signs in", async () => {
    expect(await register(student)).toEqual({ ok: true });
    expect(await me()).toMatchObject({ email: student.email, role: "student" });
  });

  it("rejects duplicate email", async () => {
    await register(student);
    const result = await register(student);
    expect(result.ok).toBe(false);
  });

  it("rejects invalid email and short password", async () => {
    expect((await register({ email: "not-an-email", password: "password123" })).ok).toBe(false);
    expect((await register({ email: "a@b.com", password: "short" })).ok).toBe(false);
  });

  it("stores a bcrypt hash, not the plaintext", async () => {
    await register(student);
    const row = getDb().select().from(users).where(eq(users.email, student.email)).get();
    expect(row?.passwordHash).not.toBe(student.password);
    expect(row?.passwordHash.startsWith("$2")).toBe(true);
  });
});

describe("login / logout", () => {
  it("logs in with correct credentials; logout clears the session", async () => {
    await register(student);
    await logout();
    expect(await me()).toBeNull();
    expect(await login(student)).toEqual({ ok: true });
    expect(await me()).toMatchObject({ email: student.email });
    await logout();
    expect(await me()).toBeNull();
  });

  it("rejects wrong password", async () => {
    await register(student);
    await logout();
    expect((await login({ ...student, password: "wrongpass" })).ok).toBe(false);
  });

  it("blocks suspended accounts at login", async () => {
    await register(student);
    getDb().update(users).set({ status: "suspended" }).where(eq(users.email, student.email)).run();
    await logout();
    expect((await login(student)).ok).toBe(false);
  });

  it("invalidates an existing session when the account is suspended", async () => {
    await register(student);
    getDb().update(users).set({ status: "suspended" }).where(eq(users.email, student.email)).run();
    expect(await me()).toBeNull();
    await expect(requireUser()).rejects.toThrow(AuthError);
  });
});

describe("session integrity", () => {
  it("rejects tampered tokens", async () => {
    await writeSessionToken("garbage.token");
    expect(await me()).toBeNull();
  });

  it("rejects expired tokens", async () => {
    await writeSessionToken(signSession({ userId: 1, role: "student", exp: Date.now() - 1000 }));
    expect(await me()).toBeNull();
  });
});

describe("role guards", () => {
  it("requireUser rejects guests", async () => {
    await expect(requireUser()).rejects.toThrow(AuthError);
  });

  it("requireAdmin rejects students", async () => {
    await register(student);
    await expect(requireAdmin()).rejects.toThrow(AuthError);
  });

  it("requireAdmin accepts the seeded admin", async () => {
    await ensureAdmin("admin@example.com", "adminpass123");
    expect(await login({ email: "admin@example.com", password: "adminpass123" })).toEqual({
      ok: true,
    });
    expect(await requireAdmin()).toMatchObject({ role: "admin" });
  });
});

describe("ensureAdmin (seed)", () => {
  it("is idempotent and creates exactly one admin", async () => {
    expect(await ensureAdmin("admin@example.com", "adminpass123")).toBe("created");
    expect(await ensureAdmin("admin@example.com", "adminpass123")).toBe("exists");
    const rows = getDb().select().from(users).where(eq(users.email, "admin@example.com")).all();
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe("admin");
  });
});