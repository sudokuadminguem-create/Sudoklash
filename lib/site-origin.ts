// The site's public address, read from the request instead of being written in the code: the
// same build serves any domain (hosted platform, custom domain, self-hosted behind a proxy).

type HeaderSource = Pick<Headers, "get">;

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
// A host name with an optional port; anything else (spaces, slashes, user info) is refused.
const VALID_HOST = /^[a-z0-9.-]+(:\d{1,5})?$|^\[[0-9a-f:]+\](:\d{1,5})?$/i;

const first = (value: string | null) => value?.split(",")[0]?.trim().toLowerCase() || "";

/**
 * SITE_URL, when set, fixes the public address: the Host and X-Forwarded-Host headers come
 * from the visitor unless a proxy overwrites them, and must not decide the links a cache keeps.
 */
function configuredOrigin() {
  const value = typeof process === "undefined" ? undefined : process.env.SITE_URL;
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

/**
 * `https://host` of the current request. The host comes from `X-Forwarded-Host` (set by a
 * reverse proxy) or `Host`; the scheme is always https except on a local address, so a proxy
 * that terminates TLS without forwarding the scheme still yields public https links.
 */
export function siteOrigin(headers: HeaderSource, fallbackUrl?: string): string {
  const configured = configuredOrigin();
  if (configured) return configured;
  let host = first(headers.get("x-forwarded-host")) || first(headers.get("host"));
  if (!host && fallbackUrl) host = new URL(fallbackUrl).host.toLowerCase();
  if (!VALID_HOST.test(host)) host = "localhost";
  if (LOCAL_HOST.test(host)) {
    const scheme = first(headers.get("x-forwarded-proto")) === "https" ? "https" : "http";
    return `${scheme}://${host}`;
  }
  return `https://${host}`;
}

/** Origin of a Request (route handlers). */
export const requestOrigin = (request: Request) => siteOrigin(request.headers, request.url);
