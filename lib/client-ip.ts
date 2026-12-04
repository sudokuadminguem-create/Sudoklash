/**
 * The visitor's IP address, for rate limiting only. Cloudflare sets CF-Connecting-IP; behind
 * another reverse proxy, the first X-Forwarded-For entry is the client (the self-hosted
 * container must sit behind a proxy that sets it, see docker-compose.yml).
 */
export function clientIp(request: Request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** A short one-way fingerprint, so raw addresses are never stored. */
export async function hashed(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
