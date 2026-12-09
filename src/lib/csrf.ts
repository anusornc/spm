import { randomBytes } from "node:crypto";

const csrfTokens = new Map<string, { token: string; expiresAt: number }>();

export function generateCSRFToken(sessionId: string): string {
  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 3600000; // 1 hour
  csrfTokens.set(sessionId, { token, expiresAt });
  return token;
}

export function validateCSRFToken(sessionId: string, token: string): boolean {
  const stored = csrfTokens.get(sessionId);
  if (!stored) return false;
  if (Date.now() > stored.expiresAt) {
    csrfTokens.delete(sessionId);
    return false;
  }
  if (stored.token !== token) return false;
  // Token is valid, remove it (one-time use)
  csrfTokens.delete(sessionId);
  return true;
}

export function cleanupExpiredTokens(): void {
  const now = Date.now();
  for (const [sessionId, data] of csrfTokens.entries()) {
    if (now > data.expiresAt) {
      csrfTokens.delete(sessionId);
    }
  }
}
