"use client";
import { useEffect } from "react";
import { ErrorView } from "./_site/error-view";
import { reportError } from "./lib/report-error";

export default function ErrorPage({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => reportError(error, { digest: error.digest }), [error]);
  return <ErrorView kind="error" retry={reset} />;
}
