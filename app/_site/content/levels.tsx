import type { Locale } from "@/app/lib/i18n-core";
import { pagePath, playPath, sitePages, type SitePage } from "@/app/lib/site-pages";
import type { Difficulty } from "@/lib/difficulties";
import { difficultyProfiles } from "@/lib/sudoku-generator";
import { PrintGrid, parisDay, printableGrid } from "../print-grid";

const techniques: Record<Difficulty, Record<Locale, string>> = {
  Débutant: {
    fr: "Les singletons nus suffisent : il reste presque toujours une case où un seul chiffre est possible.",
    en: "Naked singles are enough: there is almost always a cell where only one digit fits.",
  },
  Facile: {
    fr: "Les singletons cachés entrent en jeu : cherchez où un chiffre peut aller dans une ligne, une colonne ou un bloc.",
    en: "Hidden singles come into play: look for where a digit can go in a row, a column or a box.",
  },
  Intermédiaire: {
    fr: "Il faut parfois les candidats verrouillés : un chiffre limité à une ligne d’un bloc se retire du reste de la ligne.",
    en: "Locked candidates are sometimes needed: a digit confined to one row of a box is removed from the rest of that row.",
  },
  Difficile: {
    fr: "Les paires nues et cachées deviennent indispensables, et les annotations aussi.",
    en: "Naked and hidden pairs become essential, and so do pencil marks.",
  },
  Expert: {
    fr: "Triplets et X-Wing : ces grilles demandent de croiser plusieurs lignes et colonnes à la fois.",
    en: "Triples and X-Wing: these grids require crossing several rows and columns at once.",
  },
  Maître: {
    fr: "Au-delà des techniques classiques : chaînes, essais raisonnés et beaucoup de patience.",
    en: "Beyond the classic techniques: chains, careful trial and a lot of patience.",
  },
};

export function LevelPage({ page, locale }: Readonly<{ page: SitePage; locale: Locale }>) {
  const level = page.level!;
  const [minClues, maxClues] = difficultyProfiles[level].clues;
  const day = parisDay();
  const name = page[locale].title;
  const others = sitePages.filter((p) => p.kind === "level" && p.id !== page.id);
  const en = locale === "en";
  return (
    <>
      <h1>{name}</h1>
      <p className="site-lead">{page[locale].description}</p>
      <div className="site-actions">
        <a className="site-button" href={playPath(locale, page.id)}>
          {en ? "Play a grid now" : "Jouer une grille maintenant"}
        </a>
        <a className="site-button secondary" href={pagePath("rules", locale)}>
          {en ? "Rules and techniques" : "Règles et techniques"}
        </a>
      </div>
      <h2>{en ? "What to expect" : "À quoi s’attendre"}</h2>
      <p>
        {en
          ? `Grids at this level start with ${minClues} to ${maxClues} clues. `
          : `Les grilles de ce niveau démarrent avec ${minClues} à ${maxClues} indices. `}
        {techniques[level][locale]}
      </p>
      <p>
        {en
          ? "Online, the game checks every digit, counts your mistakes (3 allowed), gives hints that explain the next step and saves your game so you can resume it later. No account is needed."
          : "En ligne, le jeu vérifie chaque chiffre, compte vos erreurs (3 autorisées), donne des indices qui expliquent l’étape suivante et sauvegarde la partie pour la reprendre plus tard. Aucun compte n’est nécessaire."}
      </p>
      <h2>{en ? "Printable grid of the day" : "Grille du jour à imprimer"}</h2>
      <p>
        {en
          ? "A new grid every day at midnight (Paris time). Print this page to play on paper."
          : "Une nouvelle grille chaque jour à minuit (heure de Paris). Imprimez cette page pour jouer sur papier."}
      </p>
      <PrintGrid puzzle={printableGrid(level, day)} label={`${name} — ${day}`} />
      <h2>{en ? "Other levels" : "Les autres niveaux"}</h2>
      <ul className="site-cards">
        {others.map((p) => (
          <li key={p.id}>
            <a href={pagePath(p.id, locale)}>{p[locale].title}</a>
          </li>
        ))}
      </ul>
    </>
  );
}
