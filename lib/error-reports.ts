// Production errors, kept in the app's own database and listed in the admin panel: enough to
// notice and fix bugs without an outside monitoring service. Errors are grouped by
// fingerprint (one row per distinct error, with a counter) and kept 30 days.

import { env } from "cloudflare:workers";

export type ErrorSource = "server" | "client";

export type ErrorReport = {
  source: ErrorSource;
  message: string;
  stack?: string | null;
  path?: string | null;
  userAgent?: string | null;
  userId?: string | null;
};

export type StoredError = Required<ErrorReport> & {
  fingerprint: string;
  count: number;
  firstSeen: number;
  lastSeen: number;
};

export const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

const clip = (value: string | null | undefined, max: number) =>
  value ? value.slice(0, max) : null;

/** Path without query string or fragment: they may hold tokens or session IDs. */
export function cleanPath(path: string | null | undefined) {
  if (!path) return null;
  try {
    return new URL(path, "https://x").pathname.slice(0, 300);
  } catch {
    return null;
  }
}

/** Same error, same fingerprint: the message without numbers, and the first stack frames. */
export async function fingerprint(report: ErrorReport) {
  const frames = (report.stack ?? "")
    .split("\n")
    .slice(1, 4)
    .map((line) => line.replace(/:\d+:\d+\)?$/, "").trim())
    .join("|");
  const text = `${report.source}|${report.message.replace(/\d+/g, "#")}|${frames}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/** Logs the error (visible in the platform or container logs) and stores it. Never throws. */
export async function recordError(report: ErrorReport, now = Date.now()) {
  const entry = {
    source: report.source,
    message: clip(report.message, 500) || "Unknown error",
    stack: clip(report.stack, 4000),
    path: cleanPath(report.path),
    userAgent: clip(report.userAgent, 300),
    userId: clip(report.userId, 100),
  };
  console.error(JSON.stringify({ level: "error", at: new Date(now).toISOString(), ...entry }));
  const db = env.DB;
  if (!db) return;
  try {
    await db
      .prepare(
        `INSERT INTO error_reports
           (fingerprint, source, message, stack, path, user_agent, user_id, count, first_seen, last_seen)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8, ?8)
         ON CONFLICT(fingerprint) DO UPDATE SET
           count = count + 1, last_seen = ?8, message = ?3, stack = ?4, path = ?5,
           user_agent = ?6, user_id = ?7`,
      )
      .bind(
        await fingerprint(entry),
        entry.source,
        entry.message,
        entry.stack,
        entry.path,
        entry.userAgent,
        entry.userId,
        now,
      )
      .run();
    if (Math.random() < 0.05)
      await db
        .prepare("DELETE FROM error_reports WHERE last_seen < ?")
        .bind(now - RETENTION_MS)
        .run();
  } catch {
    // The error log must never cause an error of its own.
  }
}

type Row = {
  fingerprint: string;
  source: ErrorSource;
  message: string;
  stack: string | null;
  path: string | null;
  user_agent: string | null;
  user_id: string | null;
  count: number;
  first_seen: number;
  last_seen: number;
};

/** Most recent errors first. */
export async function listErrors(limit = 100): Promise<StoredError[]> {
  const db = env.DB;
  if (!db) return [];
  const { results } = await db
    .prepare("SELECT * FROM error_reports WHERE last_seen >= ? ORDER BY last_seen DESC LIMIT ?")
    .bind(Date.now() - RETENTION_MS, limit)
    .all<Row>();
  return results.map((r) => ({
    fingerprint: r.fingerprint,
    source: r.source,
    message: r.message,
    stack: r.stack,
    path: r.path,
    userAgent: r.user_agent,
    userId: r.user_id,
    count: r.count,
    firstSeen: r.first_seen,
    lastSeen: r.last_seen,
  }));
}

/** Deletes one error group (fixed), or all of them. */
export async function clearErrors(fingerprint?: string) {
  const db = env.DB;
  if (!db) return;
  if (fingerprint)
    await db.prepare("DELETE FROM error_reports WHERE fingerprint = ?").bind(fingerprint).run();
  else await db.prepare("DELETE FROM error_reports").run();
}
