import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { allPaths, sitePage, sitePages } from "./lib/site-pages";
import { siteOrigin } from "@/lib/site-origin";

const legal = new Set(sitePages.filter((p) => p.kind === "legal").map((p) => p.id));

/** Every public page in both languages, each pointing to its translation. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin(await headers());
  const ids = ["home", ...sitePages.map((p) => p.id)];
  return allPaths().flatMap((paths, index) => {
    const id = ids[index];
    if (legal.has(id)) return [];
    // Home, daily and level pages show a new grid every day.
    const daily = id === "home" || id === "daily" || sitePage(id).kind === "level";
    const languages = { fr: origin + paths.fr, en: origin + paths.en };
    return (["fr", "en"] as const).map((locale) => ({
      url: origin + paths[locale],
      changeFrequency: daily ? ("daily" as const) : ("monthly" as const),
      priority: id === "home" ? 1 : 0.7,
      alternates: { languages },
    }));
  });
}
