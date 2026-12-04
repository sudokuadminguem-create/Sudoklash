import type { Locale } from "@/app/lib/i18n-core";
import "./site.css";
import { homePath, pagePath, sitePages } from "@/app/lib/site-pages";

const copy = {
  fr: {
    play: "Jouer",
    guides: "Guides",
    legal: "Informations légales",
    home: "Jouer en ligne",
    language: "English",
    rights: "Tous droits réservés.",
  },
  en: {
    play: "Play",
    guides: "Guides",
    legal: "Legal",
    home: "Play online",
    language: "Français",
    rights: "All rights reserved.",
  },
} as const;

/**
 * Links to every public page, shown under the game and under each content page. Plain links
 * (no client code) so search engines and visitors without JavaScript can follow them.
 */
export function SiteFooter({ locale, alternate }: Readonly<{ locale: Locale; alternate: string }>) {
  const c = copy[locale];
  const group = (kind: string) =>
    sitePages
      .filter((page) => page.kind === kind)
      .map((page) => (
        <li key={page.id}>
          <a href={pagePath(page.id, locale)}>{page[locale].title}</a>
        </li>
      ));
  return (
    <footer className="site-footer">
      <nav aria-label={c.play}>
        <h2>{c.play}</h2>
        <ul>
          <li>
            <a href={homePath(locale)}>{c.home}</a>
          </li>
          {group("level")}
        </ul>
      </nav>
      <nav aria-label={c.guides}>
        <h2>{c.guides}</h2>
        <ul>{group("guide")}</ul>
      </nav>
      <nav aria-label={c.legal}>
        <h2>{c.legal}</h2>
        <ul>{group("legal")}</ul>
      </nav>
      <p className="site-footer-bottom">
        <a
          href={alternate}
          hrefLang={locale === "fr" ? "en" : "fr"}
          lang={locale === "fr" ? "en" : "fr"}
        >
          {c.language}
        </a>
        <span>
          © {new Date().getFullYear()} Sudoklash. {c.rights}
        </span>
      </p>
    </footer>
  );
}
