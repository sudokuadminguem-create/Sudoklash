import { env } from "cloudflare:workers";

/**
 * The visitor's IP address, for rate limiting only.
 *
 * On the hosting platform (Cloudflare), CF-Connecting-IP is set by Cloudflare itself. Self-hosted,
 * nobody strips it, so a visitor could send any value: there the address comes from
 * X-Forwarded-For as written by the reverse proxy. Proxies append the address they saw, so the
 * entries a visitor can forge are on the left; the right-most entry added by our own proxy
 * (TRUSTED_PROXY_COUNT proxies, 1 by default) is the real client.
 */
export function clientIp(request: Request) {
  const headers = request.headers;
  if (env.PLATFORM_AUTH_HEADERS !== "untrusted") {
    const cf = headers.get("cf-connecting-ip");
    if (cf) return cf;
  }
  const forwarded = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (forwarded.length) {
    const hops = Math.max(1, Math.floor(Number(process.env.TRUSTED_PROXY_COUNT) || 1));
    return forwarded[Math.max(0, forwarded.length - hops)];
  }
  return headers.get("x-real-ip") || "unknown";
}

/** A short one-way fingerprint, so raw addresses are never stored. */
export async function hashed(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
