import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { pageMetadata, SitePageView } from "@/app/_site/render";
import { PrintGrid, parisDay, printableGrid } from "@/app/_site/print-grid";
import { HomeJsonLd } from "@/app/_site/home-json-ld";
import FrPage, { generateMetadata as frMetadata } from "@/app/[slug]/page";
import EnPage, { generateMetadata as enMetadata } from "@/app/en/[slug]/page";
import EnHome, { metadata as enHomeMetadata } from "@/app/en/page";
import { metadata as frHomeMetadata } from "@/app/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { generateMetadata as rootMetadata } from "@/app/layout";
import { allPaths, pagePath, playPath, sitePage, sitePages } from "@/app/lib/site-pages";
import { pathLocale } from "@/app/lib/path-locale";
import { hasUniqueSolution } from "@/lib/sudoku-solver";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "sudoklash.example" }),
}));
// The home page itself is tested with the game; here only its server wrapper matters.
vi.mock("@/app/_components/home-app", () => ({
  HomeApp: ({ locale }: { locale: string }) => <div data-home={locale} />,
}));

const html = (node: React.ReactNode) => renderToStaticMarkup(node);

describe("content pages", () => {
  it.each(sitePages.flatMap((page) => (["fr", "en"] as const).map((l) => [page.id, l] as const)))(
    "renders %s in %s, with a link to the other language",
    (id, locale) => {
      const page = sitePage(id);
      const markup = html(<SitePageView slug={page[locale].slug} locale={locale} />);
      expect(markup).toContain(`lang="${locale}"`);
      expect(markup).toContain(`<h1>`);
      expect(markup).toContain(`href="${pagePath(id, locale === "fr" ? "en" : "fr")}"`);
      if (page.kind === "level") expect(markup).toContain('class="print-grid"');
      if (page.kind === "legal") expect(markup).toContain("site-todo");
    },
  );

  it("answers 404 for an unknown page", () => {
    expect(() => html(<SitePageView slug="nope" locale="fr" />)).toThrow();
  });

  it("describes each page for search engines, legal pages excepted", () => {
    const rules = pageMetadata("regles-du-sudoku", "fr");
    expect(rules.title).toBe("Règles du sudoku et méthodes pour débuter | Sudoklash");
    expect(rules.alternates).toEqual({
      canonical: "/regles-du-sudoku",
      languages: {
        fr: "/regles-du-sudoku",
        en: "/en/sudoku-rules",
        "x-default": "/regles-du-sudoku",
      },
    });
    expect(rules.robots).toBeUndefined();
    expect(pageMetadata("privacy", "en").robots).toEqual({ index: false, follow: true });
    expect(pageMetadata("nope", "en")).toEqual({});
  });

  it("serves the route files in both languages", async () => {
    const params = (slug: string) => ({ params: Promise.resolve({ slug }) });
    expect(html(await FrPage(params("faq")))).toContain("Questions fréquentes");
    expect(html(await EnPage(params("faq")))).toContain("Frequently asked questions");
    expect((await frMetadata(params("cgv"))).title).toContain("Conditions générales de vente");
    expect((await enMetadata(params("terms-of-sale"))).title).toContain("Terms of sale");
  });

  it("publishes the FAQ as structured data, safe to inline", () => {
    const markup = html(<SitePageView slug="faq" locale="fr" />);
    const json = markup.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1];
    expect(json).not.toContain("<");
    expect(JSON.parse(json)["@type"]).toBe("FAQPage");
  });
});

describe("home pages", () => {
  it("renders the game in the language of the address, with structured data", async () => {
    const page = EnHome() as React.ReactElement<{ children: React.ReactElement[] }>;
    const [app, jsonLd] = page.props.children;
    expect(html(app)).toContain('data-home="en"');
    expect(jsonLd.props).toEqual({ locale: "en" });
    const ld = html(await HomeJsonLd({ locale: "en" }));
    expect(JSON.parse(ld.replace(/<\/?script[^>]*>/g, "")).url).toBe(
      "https://sudoklash.example/en",
    );
    expect(enHomeMetadata.alternates?.canonical).toBe("/en");
    expect(frHomeMetadata.alternates?.canonical).toBe("/");
  });

  it("builds absolute URLs on the domain of the request", async () => {
    const metadata = await rootMetadata();
    expect(String(metadata.metadataBase)).toBe("https://sudoklash.example/");
    expect(metadata.title).toBe("Sudoklash — Sudoku gratuit en ligne");
  });
});

describe("sitemap and robots", () => {
  it("lists every public page in both languages, without the legal pages", async () => {
    const entries = await sitemap();
    expect(entries).toHaveLength((allPaths().length - 4) * 2);
    expect(entries[0]).toMatchObject({ url: "https://sudoklash.example/", priority: 1 });
    expect(entries.map((e) => e.url)).not.toContain("https://sudoklash.example/cgv");
    const easy = entries.find((e) => e.url.endsWith("/sudoku-facile"))!;
    expect(easy.changeFrequency).toBe("daily");
    expect(easy.alternates?.languages).toEqual({
      fr: "https://sudoklash.example/sudoku-facile",
      en: "https://sudoklash.example/en/easy-sudoku",
    });
    expect(entries.find((e) => e.url.endsWith("/a-propos"))?.changeFrequency).toBe("monthly");
  });

  it("points robots to the sitemap of the current domain", async () => {
    expect(await robots()).toMatchObject({
      sitemap: "https://sudoklash.example/sitemap.xml",
      host: "https://sudoklash.example",
    });
  });
});

describe("printable grid", () => {
  it("changes every day, is the same for everyone and prints as a table", () => {
    const today = printableGrid("Facile", "2026-12-04");
    expect(today).toMatch(/^\d{81}$/);
    expect(printableGrid("Facile", "2026-12-04")).toBe(today);
    expect(printableGrid("Facile", "2026-12-05")).not.toBe(today);
    const markup = html(<PrintGrid puzzle={today} label="grille" />);
    expect(markup.match(/<td>/g)).toHaveLength(81);
  });

  it("keeps the puzzle solvable with a single solution", () => {
    expect(hasUniqueSolution(printableGrid("Expert", "2026-12-04"))).toBe(true);
  });

  it("uses the Paris date", () => {
    expect(parisDay(new Date("2026-12-04T23:30:00Z"))).toBe("2026-12-05");
  });
});

describe("links", () => {
  it("opens the game on a mode or level", () => {
    expect(playPath("fr")).toBe("/");
    expect(playPath("en", "easy")).toBe("/en?jouer=easy");
  });
  it("finds the language of a path", () => {
    expect(pathLocale("/en")).toBe("en");
    expect(pathLocale("/en/faq")).toBe("en");
    expect(pathLocale("/english")).toBe("fr");
  });
  it("refuses an unknown page id", () => {
    expect(() => sitePage("nope")).toThrow("unknown_page:nope");
  });
});
