"use client";
import { useEffect } from "react";
import { reportError } from "./lib/report-error";

// Replaces the root layout when it fails itself, so it cannot rely on the site's styles.
const style = {
  body: {
    margin: 0,
    minHeight: "100vh",
    display: "grid",
    placeContent: "center",
    gap: 12,
    padding: 24,
    textAlign: "center" as const,
    background: "#070b16",
    color: "#f5f8ff",
    fontFamily: "system-ui, sans-serif",
  },
  button: {
    padding: "10px 18px",
    borderRadius: 10,
    border: 0,
    background: "#2f7cff",
    color: "#fff",
    font: "inherit",
    fontWeight: 700,
    cursor: "pointer",
  },
};

export default function GlobalError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => reportError(error, { digest: error.digest }), [error]);
  return (
    <html lang="fr">
      <body style={style.body}>
        <h1 style={{ margin: 0 }}>Une erreur est survenue · Something went wrong</h1>
        <p style={{ margin: 0, color: "#c5cee0" }}>
          Le problème a été signalé. · The problem has been reported.
        </p>
        <p>
          <button type="button" style={style.button} onClick={reset}>
            Réessayer · Try again
          </button>
        </p>
      </body>
    </html>
  );
}
