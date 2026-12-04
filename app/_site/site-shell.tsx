import type { ReactNode } from "react";
import type { Locale } from "@/app/lib/i18n-core";
import { homePath, pagePath, playPath } from "@/app/lib/site-pages";
import { SiteFooter } from "./site-footer";

const copy = {
  fr: {
    rules: "Règles",
    daily: "Sudoku du jour",
    faq: "FAQ",
    play: "Jouer",
    skip: "Aller au contenu",
  },
  en: { rules: "Rules", daily: "Daily Sudoku", faq: "FAQ", play: "Play", skip: "Skip to content" },
} as const;

/** Frame of the content pages: a light header, the page, and the footer with every link. */
export function SiteShell({
  locale,
  alternate,
  children,
}: Readonly<{ locale: Locale; alternate: string; children: ReactNode }>) {
  const c = copy[locale];
  return (
    <div className="site" lang={locale}>
      <a className="skip-link" href="#contenu">
        {c.skip}
      </a>
      <header className="site-header">
        <a className="site-brand" href={homePath(locale)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/case-decisive-192.png" alt="" width={32} height={32} />
          <span>Sudoklash</span>
        </a>
        <nav aria-label="Sudoklash">
          <a href={pagePath("rules", locale)}>{c.rules}</a>
          <a href={pagePath("daily", locale)}>{c.daily}</a>
          <a href={pagePath("faq", locale)}>{c.faq}</a>
          <a
            className="site-lang"
            href={alternate}
            hrefLang={locale === "fr" ? "en" : "fr"}
            lang={locale === "fr" ? "en" : "fr"}
          >
            {locale === "fr" ? "EN" : "FR"}
          </a>
          <a className="site-cta" href={playPath(locale)}>
            {c.play}
          </a>
        </nav>
      </header>
      <main className="site-main" id="contenu" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter locale={locale} alternate={alternate} />
    </div>
  );
}
