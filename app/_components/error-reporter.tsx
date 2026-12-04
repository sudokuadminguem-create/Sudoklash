"use client";
import { useEffect } from "react";
import { reportError } from "@/app/lib/report-error";

/** Reports uncaught errors and rejected promises from this site's own scripts. */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      // Only scripts served by Sudoklash: not extensions or third-party code.
      if (event.filename && !event.filename.startsWith(window.location.origin)) return;
      reportError(event.error ?? event.message);
    };
    const onRejection = (event: PromiseRejectionEvent) => reportError(event.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
