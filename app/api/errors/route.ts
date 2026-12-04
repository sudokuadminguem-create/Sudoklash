import { recordError } from "@/lib/error-reports";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_BODY = 8_000;
const text = (value: unknown) => (typeof value === "string" ? value : null);

/** Errors reported by browsers (see app/lib/report-error.ts). Always answers 204. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  const raw = await request.text().catch(() => "");
  if (!raw || raw.length > MAX_BODY) return done;
  // Keyed on the address: reports come without credentials (sent with sendBeacon).
  const limited = await rateLimit(request, "errorReport");
  if (limited) return limited;
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return done;
  }
  const message = text(body.message);
  if (!message) return done;
  await recordError({
    source: "client",
    message,
    stack: text(body.stack),
    path: text(body.path),
    userAgent: request.headers.get("user-agent"),
  });
  return done;
}
