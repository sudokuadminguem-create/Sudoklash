import type { Metadata } from "next";
import { HomeApp } from "../_components/home-app";
import { HomeJsonLd } from "../_site/home-json-ld";
import { languageAlternates } from "../lib/site-pages";

const title = "Sudoklash — Free online Sudoku";
const description =
  "Play Sudoku for free, no account needed. Pick your level in solo mode, or sign in for daily challenges and ranked duels.";

export const metadata: Metadata = {
  title,
  description,
  alternates: languageAlternates({ fr: "/", en: "/en" }, "en"),
  openGraph: {
    title,
    description: "9×9 grids, daily and weekly challenges, Killer Sudoku and a competitive arena.",
    locale: "en_GB",
    url: "/en",
  },
  twitter: { title, description },
};

export default function Page() {
  return (
    <>
      <HomeApp locale="en" />
      <HomeJsonLd locale="en" />
    </>
  );
}
