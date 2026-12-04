// The public content pages (guides, levels, legal), in French at the root and in English under
// /en. Each page has one slug per language, so the two versions can point to each other
// (hreflang) and the sitemap can list them all.

import type { Difficulty } from "@/lib/difficulties";
import type { Locale } from "./i18n-core";

export type PageKind = "guide" | "level" | "legal";

type Localized = { slug: string; title: string; description: string };

export type SitePage = {
  id: string;
  kind: PageKind;
  /** For level pages: the solo difficulty the page is about. */
  level?: Difficulty;
  fr: Localized;
  en: Localized;
};

const level = (
  id: string,
  difficulty: Difficulty,
  fr: [slug: string, name: string, description: string],
  en: [slug: string, name: string, description: string],
): SitePage => ({
  id,
  kind: "level",
  level: difficulty,
  fr: { slug: fr[0], title: `Sudoku ${fr[1]} gratuit en ligne`, description: fr[2] },
  en: { slug: en[0], title: `Free ${en[1]} Sudoku online`, description: en[2] },
});

export const sitePages: readonly SitePage[] = [
  {
    id: "rules",
    kind: "guide",
    fr: {
      slug: "regles-du-sudoku",
      title: "Règles du sudoku et méthodes pour débuter",
      description:
        "Les règles du sudoku expliquées simplement, avec les techniques de base pour résoudre une grille 9×9 pas à pas.",
    },
    en: {
      slug: "sudoku-rules",
      title: "Sudoku rules and how to get started",
      description:
        "Sudoku rules explained simply, with the basic techniques to solve a 9×9 grid step by step.",
    },
  },
  {
    id: "daily",
    kind: "guide",
    fr: {
      slug: "sudoku-du-jour",
      title: "Sudoku du jour : une nouvelle grille chaque jour",
      description:
        "Le défi sudoku quotidien de Sudoklash : la même grille pour tous les joueurs, un classement du jour et une grille imprimable.",
    },
    en: {
      slug: "daily-sudoku",
      title: "Daily Sudoku: a new puzzle every day",
      description:
        "The Sudoklash daily Sudoku challenge: the same puzzle for every player, a daily ranking and a printable grid.",
    },
  },
  {
    id: "killer",
    kind: "guide",
    fr: {
      slug: "sudoku-killer",
      title: "Sudoku killer : règles et grilles en ligne",
      description:
        "Comment jouer au sudoku killer (sommes dans les cages), au sudoku diagonal et au mini sudoku 6×6 sur Sudoklash.",
    },
    en: {
      slug: "killer-sudoku",
      title: "Killer Sudoku: rules and online puzzles",
      description:
        "How to play Killer Sudoku (cage sums), Diagonal Sudoku and 6×6 Mini Sudoku on Sudoklash.",
    },
  },
  level(
    "beginner",
    "Débutant",
    [
      "sudoku-debutant",
      "débutant",
      "Des grilles de sudoku pour débutants, très guidées, à jouer gratuitement en ligne ou à imprimer.",
    ],
    [
      "beginner-sudoku",
      "beginner",
      "Beginner Sudoku puzzles with plenty of clues, free to play online or to print.",
    ],
  ),
  level(
    "easy",
    "Facile",
    [
      "sudoku-facile",
      "facile",
      "Des grilles de sudoku faciles à jouer gratuitement en ligne, sans compte, ou à imprimer.",
    ],
    [
      "easy-sudoku",
      "easy",
      "Easy Sudoku puzzles to play free online, no account needed, or to print.",
    ],
  ),
  level(
    "medium",
    "Intermédiaire",
    [
      "sudoku-moyen",
      "moyen",
      "Des grilles de sudoku de niveau moyen (intermédiaire) à jouer en ligne ou à imprimer.",
    ],
    ["medium-sudoku", "medium", "Medium (intermediate) Sudoku puzzles to play online or to print."],
  ),
  level(
    "hard",
    "Difficile",
    [
      "sudoku-difficile",
      "difficile",
      "Des grilles de sudoku difficiles qui demandent des paires et des techniques avancées.",
    ],
    ["hard-sudoku", "hard", "Hard Sudoku puzzles that call for pairs and advanced techniques."],
  ),
  level(
    "expert",
    "Expert",
    [
      "sudoku-expert",
      "expert",
      "Des grilles de sudoku expert : triplets, X-Wing et peu d’indices. À jouer en ligne ou à imprimer.",
    ],
    [
      "expert-sudoku",
      "expert",
      "Expert Sudoku puzzles: triples, X-Wing and few clues. Play online or print.",
    ],
  ),
  level(
    "master",
    "Maître",
    [
      "sudoku-maitre",
      "maître",
      "Les grilles de sudoku les plus difficiles de Sudoklash, jusqu’à 17 indices seulement.",
    ],
    ["master-sudoku", "master", "The hardest Sudoku puzzles on Sudoklash, down to just 17 clues."],
  ),
  {
    id: "faq",
    kind: "guide",
    fr: {
      slug: "faq",
      title: "Questions fréquentes",
      description:
        "Compte, progression, duels classés, Sudogemmes, application mobile : les réponses aux questions sur Sudoklash.",
    },
    en: {
      slug: "faq",
      title: "Frequently asked questions",
      description:
        "Accounts, progress, ranked duels, Sudogems, mobile app: answers to common questions about Sudoklash.",
    },
  },
  {
    id: "about",
    kind: "guide",
    fr: {
      slug: "a-propos",
      title: "À propos de Sudoklash",
      description: "Qui fait Sudoklash, pourquoi, et comment nous contacter.",
    },
    en: {
      slug: "about",
      title: "About Sudoklash",
      description: "Who makes Sudoklash, why, and how to get in touch.",
    },
  },
  {
    id: "legal",
    kind: "legal",
    fr: {
      slug: "mentions-legales",
      title: "Mentions légales",
      description: "Éditeur, hébergeur et informations légales du site Sudoklash.",
    },
    en: {
      slug: "legal-notice",
      title: "Legal notice",
      description: "Publisher, host and legal information for the Sudoklash website.",
    },
  },
  {
    id: "terms",
    kind: "legal",
    fr: {
      slug: "cgu",
      title: "Conditions générales d’utilisation",
      description: "Les règles d’utilisation du site et des services en ligne de Sudoklash.",
    },
    en: {
      slug: "terms",
      title: "Terms of use",
      description: "The rules for using the Sudoklash website and online services.",
    },
  },
  {
    id: "sales",
    kind: "legal",
    fr: {
      slug: "cgv",
      title: "Conditions générales de vente",
      description: "Conditions d’achat des Sudogemmes et des dons de soutien sur Sudoklash.",
    },
    en: {
      slug: "terms-of-sale",
      title: "Terms of sale",
      description: "Purchase terms for Sudogems and support donations on Sudoklash.",
    },
  },
  {
    id: "privacy",
    kind: "legal",
    fr: {
      slug: "confidentialite",
      title: "Politique de confidentialité",
      description:
        "Quelles données Sudoklash collecte, pourquoi, combien de temps, et comment exercer vos droits (RGPD).",
    },
    en: {
      slug: "privacy",
      title: "Privacy policy",
      description:
        "What data Sudoklash collects, why, for how long, and how to exercise your rights (GDPR).",
    },
  },
];

const byId = new Map(sitePages.map((page) => [page.id, page]));

export function sitePage(id: string): SitePage {
  const page = byId.get(id);
  if (!page) throw new Error(`unknown_page:${id}`);
  return page;
}

/** Home page path in a language. */
export const homePath = (locale: Locale) => (locale === "en" ? "/en" : "/");

/** Path of a content page in a language. */
export function pagePath(id: string, locale: Locale) {
  const { slug } = sitePage(id)[locale];
  return locale === "en" ? `/en/${slug}` : `/${slug}`;
}

export const findPage = (slug: string, locale: Locale) =>
  sitePages.find((page) => page[locale].slug === slug);

/** Every path of the site with its language versions, for the sitemap and hreflang links. */
export function allPaths(): { fr: string; en: string }[] {
  return [
    { fr: "/", en: "/en" },
    ...sitePages.map((page) => ({ fr: pagePath(page.id, "fr"), en: pagePath(page.id, "en") })),
  ];
}

/** `alternates` metadata: canonical URL and the other language. */
export function languageAlternates(paths: { fr: string; en: string }, locale: Locale) {
  return {
    canonical: paths[locale],
    languages: { fr: paths.fr, en: paths.en, "x-default": paths.fr },
  };
}

/** Deep link into the game: opens a mode or a solo difficulty straight away. */
export function playPath(locale: Locale, play?: string) {
  const query = play ? `?jouer=${encodeURIComponent(play)}` : "";
  return `${homePath(locale)}${query}`;
}
