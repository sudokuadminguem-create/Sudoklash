// Fixed-window rate limiting in the database, so it works the same on the hosted platform
// (D1) and self-hosted (SQLite) without another service. Counters live a few hours at most.

import { env } from "cloudflare:workers";
import { clientIp, hashed } from "./client-ip";

export type Limit = { max: number; windowMs: number };

const MINUTE = 60_000;

/** Limits per action. Generous for real players, tight enough to stop scripts and spam. */
export const limits = {
  checkout: { max: 10, windowMs: 10 * MINUTE },
  friendRequest: { max: 30, windowMs: 60 * MINUTE },
  duelCreate: { max: 30, windowMs: 10 * MINUTE },
  roomCreate: { max: 20, windowMs: 10 * MINUTE },
  avatarUpload: { max: 10, windowMs: 60 * MINUTE },
  profileUpdate: { max: 20, windowMs: 10 * MINUTE },
  accountDelete: { max: 5, windowMs: 60 * MINUTE },
  errorReport: { max: 20, windowMs: 10 * MINUTE },
  // Each saved solo game earns XP and coins: this caps what a script can farm.
  soloStart: { max: 60, windowMs: 60 * MINUTE },
  // New tabs counted as online, per address: heartbeats of known tabs are not limited, and
  // several players may share one address (school, office).
  presenceTab: { max: 60, windowMs: 10 * MINUTE },
} satisfies Record<string, Limit>;

export type LimitName = keyof typeof limits;

/**
 * Counts one hit for `key` and tells whether it is still within the limit. Fails open: if
 * the database is missing or errors, the request goes through rather than locking players out.
 */
export async function hit(key: string, limit: Limit, now = Date.now()) {
  const db = env.DB;
  if (!db) return { ok: true, retryAfter: 0 };
  try {
    const row = await db
      .prepare(
        `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
           reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
         RETURNING count, reset_at`,
      )
      .bind(key, now + limit.windowMs, now)
      .first<{ count: number; reset_at: number }>();
    // Now and then, drop expired counters so the table stays small.
    if (Math.random() < 0.05)
      await db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").bind(now).run();
    if (!row || row.count <= limit.max) return { ok: true, retryAfter: 0 };
    return { ok: false, retryAfter: Math.max(1, Math.ceil((row.reset_at - now) / 1000)) };
  } catch {
    return { ok: true, retryAfter: 0 };
  }
}

/** 429 response with the delay before the next allowed attempt. */
export const tooManyRequests = (retryAfter: number) =>
  Response.json(
    { error: "rate_limited", retryAfter },
    { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } },
  );

/**
 * Applies a named limit to a request, keyed on the signed-in user when there is one, else on
 * the (hashed) IP address. Returns a 429 response to send back, or null to carry on.
 */
export async function rateLimit(request: Request, name: LimitName, userId?: string | null) {
  const who = userId ? `u:${userId}` : `ip:${await hashed(clientIp(request))}`;
  const result = await hit(`${name}:${who}`, limits[name]);
  return result.ok ? null : tooManyRequests(result.retryAfter);
}
