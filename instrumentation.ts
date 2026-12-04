// Server errors that no route caught: logged and stored for the admin panel.
import { recordError } from "@/lib/error-reports";

export function register() {}

type ErrorRequest = {
  path: string;
  method: string;
  headers: Record<string, string | string[] | undefined>;
};

export async function onRequestError(error: unknown, request: ErrorRequest) {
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
