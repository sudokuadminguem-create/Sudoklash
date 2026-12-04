import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/app/lib/i18n-core";
import { findPage, languageAlternates, pagePath } from "@/app/lib/site-pages";
import { guideContent } from "./content/guides";
import { legalContent } from "./content/legal";
import { LevelPage } from "./content/levels";
import { SiteShell } from "./site-shell";

export function pageMetadata(slug: string, locale: Locale): Metadata {
  const page = findPage(slug, locale);
  if (!page) return {};
  const { title, description } = page[locale];
  const paths = { fr: pagePath(page.id, "fr"), en: pagePath(page.id, "en") };
  return {
    title: `${title} | Sudoklash`,
    description,
    alternates: languageAlternates(paths, locale),
    openGraph: {
      title,
      description,
      url: paths[locale],
      locale: locale === "en" ? "en_GB" : "fr_FR",
      siteName: "Sudoklash",
      type: "article",
    },
    // Legal pages are useful to visitors, not to search results.
    robots: page.kind === "legal" ? { index: false, follow: true } : undefined,
  };
}

/** A content page, or a 404 for an unknown slug. */
export function SitePageView({ slug, locale }: Readonly<{ slug: string; locale: Locale }>) {
  const page = findPage(slug, locale);
  if (!page) notFound();
  const other: Locale = locale === "fr" ? "en" : "fr";
  let body;
  if (page.kind === "level") body = <LevelPage page={page} locale={locale} />;
  else body = (guideContent[page.id] ?? legalContent[page.id])(locale);
  return (
    <SiteShell locale={locale} alternate={pagePath(page.id, other)}>
      <article>{body}</article>
    </SiteShell>
  );
}
