// Simple in-memory rate limiter for login/register attempts
const attempts = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfter?: number; // seconds
}

export function checkRateLimit(
  key: string,
  maxAttempts: number = 5,
  windowMs: number = 60000, // 1 minute
): RateLimitResult {
  const now = Date.now();
  const attempt = attempts.get(key);

  // Reset if window expired
  if (!attempt || now > attempt.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  // Check limit
  if (attempt.count >= maxAttempts) {
    const retryAfter = Math.ceil((attempt.resetAt - now) / 1000);
    return { allowed: false, retryAfter };
  }

  // Increment
  attempt.count++;
  return { allowed: true };
}

// Cleanup old entries (call periodically in production)
export function cleanupRateLimits(): void {
  const now = Date.now();
  for (const [key, value] of attempts.entries()) {
    if (now > value.resetAt) {
      attempts.delete(key);
    }
  }
}
