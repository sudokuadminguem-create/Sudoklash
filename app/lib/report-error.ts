// Sends browser errors to /api/errors, where they are stored for the admin panel.

const MAX_PER_PAGE = 5;
let sent = 0;
const seen = new Set<string>();

/** Errors that say nothing about Sudoklash: extensions, cross-origin scripts, browser quirks. */
const NOISE = [
  /^Script error\.?$/m,
  /ResizeObserver loop/,
  /chrome-extension:|moz-extension:|safari-extension:/,
  /Load failed|Failed to fetch|NetworkError/,
  /AbortError|The operation was aborted/,
];

export function reportError(error: unknown, extra?: { digest?: string }) {
  if (typeof window === "undefined" || sent >= MAX_PER_PAGE) return;
  const err = error instanceof Error ? error : new Error(String(error));
  const message = extra?.digest ? `${err.message} (digest ${extra.digest})` : err.message;
  const text = `${message}\n${err.stack ?? ""}`;
  if (NOISE.some((pattern) => pattern.test(text)) || seen.has(message)) return;
  seen.add(message);
  sent++;
  const body = JSON.stringify({
    message: message.slice(0, 500),
    stack: err.stack?.slice(0, 4000),
    path: window.location.pathname,
  });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/errors", blob))
      void fetch("/api/errors", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {
    // Reporting is best effort.
  }
}
