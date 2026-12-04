import { headers } from "next/headers";
import type { Locale } from "@/app/lib/i18n-core";
import { homePath } from "@/app/lib/site-pages";
import { siteOrigin } from "@/lib/site-origin";

/** Structured data for search engines: Sudoklash is a free web game. */
export async function HomeJsonLd({ locale }: Readonly<{ locale: Locale }>) {
  const origin = siteOrigin(await headers());
  const data = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Sudoklash",
    url: `${origin}${homePath(locale)}`,
    applicationCategory: "GameApplication",
    operatingSystem: "Web, Android, iOS, Windows, macOS",
    inLanguage: locale,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    description:
      locale === "en"
        ? "Free online Sudoku: solo grids, daily challenges, ranked duels and tournaments."
        : "Sudoku gratuit en ligne : grilles solo, défis quotidiens, duels classés et tournois.",
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, String.raw`\u003c`) }}
    />
  );
}
