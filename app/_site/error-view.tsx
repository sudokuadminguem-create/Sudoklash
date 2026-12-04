"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Locale } from "@/app/lib/i18n-core";
import { homePath, pagePath } from "@/app/lib/site-pages";
import { pathLocale } from "@/app/lib/path-locale";
import "./site.css";

const copy = {
  fr: {
    notFoundTitle: "Page introuvable",
    notFoundText: "Cette page n’existe pas ou a été déplacée.",
    errorTitle: "Une erreur est survenue",
    errorText: "Le problème a été signalé. Réessayez, ou revenez à l’accueil.",
    retry: "Réessayer",
    home: "Retour au jeu",
    rules: "Règles du sudoku",
  },
  en: {
    notFoundTitle: "Page not found",
    notFoundText: "This page does not exist or has moved.",
    errorTitle: "Something went wrong",
    errorText: "The problem has been reported. Try again, or go back home.",
    retry: "Try again",
    home: "Back to the game",
    rules: "Sudoku rules",
  },
} satisfies Record<Locale, Record<string, string>>;

/** 404 and error screens, in the language of the address. */
export function ErrorView({
  kind,
  retry,
}: Readonly<{ kind: "notFound" | "error"; retry?: () => void }>) {
  const locale = pathLocale(usePathname() ?? "/");
  const c = copy[locale];
  let actions: ReactNode = (
    <a className="site-button secondary" href={pagePath("rules", locale)}>
      {c.rules}
    </a>
  );
  if (retry)
    actions = (
      <button type="button" className="site-button secondary" onClick={retry}>
        {c.retry}
      </button>
    );
  return (
    <main className="error-page" lang={locale}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/case-decisive-192.png" alt="" width={64} height={64} />
      <p className="error-code">{kind === "notFound" ? "404" : "500"}</p>
      <h1>{kind === "notFound" ? c.notFoundTitle : c.errorTitle}</h1>
      <p>{kind === "notFound" ? c.notFoundText : c.errorText}</p>
      <div className="site-actions">
        <a className="site-button" href={homePath(locale)}>
          {c.home}
        </a>
        {actions}
      </div>
    </main>
  );
}
