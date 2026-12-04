import type { Metadata } from "next";
import { HomeApp } from "./_components/home-app";
import { HomeJsonLd } from "./_site/home-json-ld";
import { languageAlternates } from "./lib/site-pages";

export const metadata: Metadata = {
  alternates: languageAlternates({ fr: "/", en: "/en" }, "fr"),
};

export default function Page() {
  return (
    <>
      <HomeApp locale="fr" />
      <HomeJsonLd locale="fr" />
    </>
  );
}
