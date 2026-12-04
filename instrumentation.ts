// Server errors that no route caught: logged and stored for the admin panel.

export function register() {}

type ErrorRequest = {
  path: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
};

export async function onRequestError(error: unknown, request: ErrorRequest) {
  // Next.js also builds this file for its Edge runtime, which this app does not use and where
  // the database module cannot load; the condition is resolved at build time.
  if (process.env.NEXT_RUNTIME === "edge") return;
  const { recordError } = await import("@/lib/error-reports");
  const err = error instanceof Error ? error : new Error(String(error));
  const userAgent = request.headers["user-agent"];
  await recordError({
    source: "server",
    message: `${request.method} ${err.message}`,
    stack: err.stack,
    path: request.path,
    userAgent: Array.isArray(userAgent) ? userAgent[0] : userAgent,
  });
}
