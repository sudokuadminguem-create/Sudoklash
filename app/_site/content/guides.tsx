import type { ReactNode } from "react";
import type { Locale } from "@/app/lib/i18n-core";
import { legalInfo } from "@/app/lib/legal-info";
import { pagePath, playPath, sitePages } from "@/app/lib/site-pages";
import { PrintGrid, parisDay, printableGrid } from "../print-grid";
import { Todo } from "./todo";

function Play({ locale, play, label }: Readonly<{ locale: Locale; play?: string; label: string }>) {
  return (
    <a className="site-button" href={playPath(locale, play)}>
      {label}
    </a>
  );
}

function LevelCards({ locale }: Readonly<{ locale: Locale }>) {
  return (
    <ul className="site-cards">
      {sitePages
        .filter((page) => page.kind === "level")
        .map((page) => (
          <li key={page.id}>
            <a href={pagePath(page.id, locale)}>
              {page[locale].title}
              <small>{page[locale].description}</small>
            </a>
          </li>
        ))}
    </ul>
  );
}

function Rules({ locale }: Readonly<{ locale: Locale }>) {
  if (locale === "en")
    return (
      <>
        <h1>Sudoku rules and how to get started</h1>
        <p className="site-lead">
          Sudoku is a logic puzzle: no maths and no guessing, just deduction. Every grid on
          Sudoklash has exactly one solution that can be reached by reasoning.
        </p>
        <div className="site-actions">
          <Play locale={locale} play="beginner" label="Try a beginner grid" />
          <Play locale={locale} play="daily" label="Today’s puzzle" />
        </div>
        <h2>The rules</h2>
        <p>
          A classic grid has 9 rows, 9 columns and 9 boxes of 3×3 cells. Fill in the empty cells so
          that:
        </p>
        <ul>
          <li>each row contains every digit from 1 to 9 exactly once;</li>
          <li>each column contains every digit from 1 to 9 exactly once;</li>
          <li>each 3×3 box contains every digit from 1 to 9 exactly once.</li>
        </ul>
        <p>
          The digits already in the grid (the clues) cannot be changed. On Sudoklash, a grid is lost
          after 3 mistakes.
        </p>
        <h2>Basic techniques</h2>
        <h3>Naked single</h3>
        <p>
          Look at one cell and remove every digit already present in its row, column and box. If
          only one digit is left, it is the answer for that cell.
        </p>
        <h3>Hidden single</h3>
        <p>
          Take one digit and one row, column or box. If that digit can only go in one cell of the
          group, place it there, even if the cell has other candidates.
        </p>
        <h3>Pencil marks</h3>
        <p>
          Write the possible digits (candidates) in small print in each cell. Sudoklash has a notes
          mode for that, and can clean up notes automatically as you place digits.
        </p>
        <h2>Advanced techniques</h2>
        <h3>Locked candidates</h3>
        <p>
          When a digit’s candidates in a box all sit on the same row (or column), that digit can be
          removed from the rest of that row (or column) outside the box.
        </p>
        <h3>Pairs and triples</h3>
        <p>
          If two cells of a group can only hold the same two digits, those digits are taken: remove
          them from the other cells of the group. The same works with three cells and three digits.
        </p>
        <h3>X-Wing</h3>
        <p>
          If a digit can only go in two cells in each of two rows, and those cells line up in the
          same two columns, the digit can be removed from the rest of those two columns.
        </p>
        <p className="site-note">
          Stuck? The hint button in the game shows the next logical step and names the technique it
          uses.
        </p>
        <h2>Pick your level</h2>
        <LevelCards locale={locale} />
      </>
    );
  return (
    <>
      <h1>Règles du sudoku et méthodes pour débuter</h1>
      <p className="site-lead">
        Le sudoku est un jeu de logique : pas de calcul ni de hasard, seulement de la déduction.
        Chaque grille de Sudoklash a une solution unique, que l’on peut trouver en raisonnant.
      </p>
      <div className="site-actions">
        <Play locale={locale} play="beginner" label="Essayer une grille débutant" />
        <Play locale={locale} play="daily" label="La grille du jour" />
      </div>
      <h2>Les règles</h2>
      <p>
        Une grille classique compte 9 lignes, 9 colonnes et 9 blocs de 3×3 cases. Il faut remplir
        les cases vides pour que :
      </p>
      <ul>
        <li>chaque ligne contienne une seule fois chaque chiffre de 1 à 9 ;</li>
        <li>chaque colonne contienne une seule fois chaque chiffre de 1 à 9 ;</li>
        <li>chaque bloc de 3×3 contienne une seule fois chaque chiffre de 1 à 9.</li>
      </ul>
      <p>
        Les chiffres déjà présents (les indices) ne se modifient pas. Sur Sudoklash, une grille est
        perdue au bout de 3 erreurs.
      </p>
      <h2>Les techniques de base</h2>
      <h3>Le singleton nu</h3>
      <p>
        Regardez une case et éliminez tous les chiffres déjà présents dans sa ligne, sa colonne et
        son bloc. S’il ne reste qu’un chiffre possible, c’est la réponse.
      </p>
      <h3>Le singleton caché</h3>
      <p>
        Prenez un chiffre et une ligne, une colonne ou un bloc. Si ce chiffre ne peut aller que dans
        une seule case du groupe, placez-le, même si la case accepte d’autres candidats.
      </p>
      <h3>Les annotations</h3>
      <p>
        Notez en petit les chiffres possibles (les candidats) dans chaque case. Sudoklash propose un
        mode notes, et peut nettoyer les notes automatiquement à chaque chiffre placé.
      </p>
      <h2>Les techniques avancées</h2>
      <h3>Les candidats verrouillés</h3>
      <p>
        Quand, dans un bloc, tous les candidats d’un chiffre sont sur la même ligne (ou colonne), ce
        chiffre peut être retiré du reste de cette ligne (ou colonne) hors du bloc.
      </p>
      <h3>Les paires et les triplets</h3>
      <p>
        Si deux cases d’un groupe ne peuvent contenir que les deux mêmes chiffres, ces chiffres leur
        sont réservés : retirez-les des autres cases du groupe. Le principe marche aussi avec trois
        cases et trois chiffres.
      </p>
      <h3>Le X-Wing</h3>
      <p>
        Si un chiffre n’a que deux places possibles dans deux lignes, et que ces places sont dans
        les deux mêmes colonnes, ce chiffre peut être retiré du reste de ces deux colonnes.
      </p>
      <p className="site-note">
        Bloqué ? Le bouton d’indice du jeu montre la prochaine étape logique et nomme la technique
        utilisée.
      </p>
      <h2>Choisir son niveau</h2>
      <LevelCards locale={locale} />
    </>
  );
}

function Daily({ locale }: Readonly<{ locale: Locale }>) {
  const day = parisDay();
  const date = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
  const grid = <PrintGrid puzzle={printableGrid("Intermédiaire", day)} label={date} />;
  if (locale === "en")
    return (
      <>
        <h1>Daily Sudoku: a new puzzle every day</h1>
        <p className="site-lead">
          Every day at midnight (Paris time), Sudoklash offers the same puzzle to every player.
          Solve it as fast as you can and climb the daily ranking.
        </p>
        <div className="site-actions">
          <Play locale={locale} play="daily" label="Play today’s challenge" />
          <Play locale={locale} play="weekly" label="Weekly puzzle" />
        </div>
        <h2>How it works</h2>
        <ul>
          <li>One grid per day, identical for everyone, with a ranking by time.</li>
          <li>You can try it without an account; sign in to save your result and earn rewards.</li>
          <li>A harder weekly puzzle runs from Monday to Sunday evening.</li>
        </ul>
        <h2>Printable grid for {date}</h2>
        <p>
          Prefer paper? Here is a medium grid of the day, ready to print (it is not the challenge
          grid).
        </p>
        {grid}
      </>
    );
  return (
    <>
      <h1>Sudoku du jour : une nouvelle grille chaque jour</h1>
      <p className="site-lead">
        Chaque jour à minuit (heure de Paris), Sudoklash propose la même grille à tous les joueurs.
        Résolvez-la le plus vite possible et grimpez dans le classement du jour.
      </p>
      <div className="site-actions">
        <Play locale={locale} play="daily" label="Jouer le défi du jour" />
        <Play locale={locale} play="weekly" label="Grille de la semaine" />
      </div>
      <h2>Comment ça marche</h2>
      <ul>
        <li>Une grille par jour, identique pour tous, avec un classement au temps.</li>
        <li>
          Vous pouvez l’essayer sans compte ; connectez-vous pour enregistrer votre résultat et
          gagner des récompenses.
        </li>
        <li>Une grille hebdomadaire, plus difficile, court du lundi au dimanche soir.</li>
      </ul>
      <h2>Grille à imprimer du {date}</h2>
      <p>
        Vous préférez le papier ? Voici une grille de niveau moyen du jour, prête à imprimer (ce
        n’est pas la grille du défi).
      </p>
      {grid}
    </>
  );
}

function Variants({ locale }: Readonly<{ locale: Locale }>) {
  if (locale === "en")
    return (
      <>
        <h1>Killer Sudoku: rules and online puzzles</h1>
        <p className="site-lead">
          Besides the classic grid, Sudoklash offers three variants in solo mode: Killer, Diagonal
          and Mini.
        </p>
        <h2>Killer Sudoku</h2>
        <p>
          The usual rules apply, and the grid is also split into cages outlined with dots. The
          digits of a cage add up to the number shown in its corner, and a digit cannot repeat
          inside a cage. Killer grids often start with no digit at all: everything comes from the
          sums.
        </p>
        <p>
          Tip: the digits 1 to 9 add up to 45, so every row, column and box totals 45. Comparing
          that with the cages that stick out of a box often reveals a digit.
        </p>
        <div className="site-actions">
          <Play locale={locale} play="killer" label="Play Killer Sudoku" />
        </div>
        <h2>Diagonal Sudoku</h2>
        <p>Both main diagonals must also contain every digit from 1 to 9 exactly once.</p>
        <div className="site-actions">
          <Play locale={locale} play="diagonal" label="Play Diagonal Sudoku" />
        </div>
        <h2>Mini Sudoku 6×6</h2>
        <p>
          A 6×6 grid with boxes of 2×3 cells and the digits 1 to 6: ideal for learning, or for a
          quick game.
        </p>
        <div className="site-actions">
          <Play locale={locale} play="mini" label="Play Mini Sudoku" />
        </div>
      </>
    );
  return (
    <>
      <h1>Sudoku killer : règles et grilles en ligne</h1>
      <p className="site-lead">
        En plus de la grille classique, Sudoklash propose trois variantes en mode solo : killer,
        diagonal et mini.
      </p>
      <h2>Le sudoku killer</h2>
      <p>
        Les règles habituelles s’appliquent, et la grille est en plus découpée en cages entourées de
        pointillés. Les chiffres d’une cage ont pour somme le nombre indiqué dans son coin, et un
        chiffre ne peut pas se répéter dans une cage. Une grille killer démarre souvent sans aucun
        chiffre : tout vient des sommes.
      </p>
      <p>
        Astuce : les chiffres de 1 à 9 font 45 au total, donc chaque ligne, colonne et bloc vaut 45.
        Comparer ce total aux cages qui dépassent d’un bloc révèle souvent un chiffre.
      </p>
      <div className="site-actions">
        <Play locale={locale} play="killer" label="Jouer au sudoku killer" />
      </div>
      <h2>Le sudoku diagonal</h2>
      <p>
        Les deux grandes diagonales doivent aussi contenir une seule fois chaque chiffre de 1 à 9.
      </p>
      <div className="site-actions">
        <Play locale={locale} play="diagonal" label="Jouer au sudoku diagonal" />
      </div>
      <h2>Le mini sudoku 6×6</h2>
      <p>
        Une grille de 6×6 avec des blocs de 2×3 cases et les chiffres de 1 à 6 : idéale pour
        apprendre, ou pour une partie rapide.
      </p>
      <div className="site-actions">
        <Play locale={locale} play="mini" label="Jouer au mini sudoku" />
      </div>
    </>
  );
}

export type Faq = { q: string; a: string }[];

export const faqs: Record<Locale, Faq> = {
  fr: [
    {
      q: "Sudoklash est-il gratuit ?",
      a: "Oui. Toutes les grilles, les défis, les duels et les tournois sont gratuits. Les Sudogemmes payantes servent uniquement à débloquer des cosmétiques et ne donnent aucun avantage en partie.",
    },
    {
      q: "Faut-il un compte pour jouer ?",
      a: "Non : le mode solo et la grille du jour se jouent sans compte. Un compte gratuit permet d’enregistrer sa progression, de jouer les parties classées, les duels et les tournois, et d’ajouter des amis.",
    },
    {
      q: "Comment fonctionnent les parties classées ?",
      a: "Deux joueurs reçoivent la même grille en même temps. Le premier qui la termine gagne des points de classement ; la difficulté augmente avec votre rang, de Bronze jusqu’à Challenger et Maître.",
    },
    {
      q: "Que se passe-t-il après 3 erreurs ?",
      a: "La grille est perdue. En partie classée ou en duel, la victoire revient à l’adversaire.",
    },
    {
      q: "Puis-je jouer hors connexion ou installer l’application ?",
      a: "Oui. Sudoklash s’installe comme une application sur téléphone et ordinateur (bouton « Installer »). Hors connexion, un mode entraînement reste disponible avec des grilles déjà téléchargées.",
    },
    {
      q: "Comment supprimer mon compte ?",
      a: "Dans Paramètres, section Confidentialité, le bouton de suppression efface votre compte et vos données personnelles. Vous pouvez aussi nous écrire.",
    },
    {
      q: "Les achats sont-ils remboursables ?",
      a: "Les Sudogemmes sont un contenu numérique fourni immédiatement : en achetant, vous renoncez au droit de rétractation. En cas de problème (paiement débité sans crédit, par exemple), contactez-nous et nous trouverons une solution.",
    },
  ],
  en: [
    {
      q: "Is Sudoklash free?",
      a: "Yes. Every puzzle, challenge, duel and tournament is free. Paid Sudogems only unlock cosmetic items and give no advantage in games.",
    },
    {
      q: "Do I need an account to play?",
      a: "No: solo mode and the daily puzzle work without an account. A free account saves your progress and unlocks ranked games, duels, tournaments and friends.",
    },
    {
      q: "How do ranked games work?",
      a: "Two players get the same grid at the same time. The first to finish it wins ranking points; the difficulty rises with your rank, from Bronze up to Challenger and Master.",
    },
    {
      q: "What happens after 3 mistakes?",
      a: "The grid is lost. In a ranked game or a duel, your opponent wins.",
    },
    {
      q: "Can I play offline or install the app?",
      a: "Yes. Sudoklash installs like an app on phones and computers (“Install” button). Offline, a practice mode stays available with grids downloaded in advance.",
    },
    {
      q: "How do I delete my account?",
      a: "In Settings, Privacy section, the delete button erases your account and personal data. You can also write to us.",
    },
    {
      q: "Can purchases be refunded?",
      a: "Sudogems are digital content delivered immediately: by buying them you waive the right of withdrawal. If something goes wrong (charged but not credited, for example), contact us and we will sort it out.",
    },
  ],
};

function FaqPage({ locale }: Readonly<{ locale: Locale }>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs[locale].map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
  return (
    <>
      <h1>{locale === "en" ? "Frequently asked questions" : "Questions fréquentes"}</h1>
      <div className="site-faq">
        {faqs[locale].map(({ q, a }) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <p>
        {locale === "en" ? "Another question? " : "Une autre question ? "}
        <a href={pagePath("about", locale)}>
          {locale === "en" ? "Contact us." : "Contactez-nous."}
        </a>
      </p>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, String.raw`\u003c`),
        }}
      />
    </>
  );
}

function Contact({ locale }: Readonly<{ locale: Locale }>) {
  const email = legalInfo.contactEmail;
  return email ? <a href={`mailto:${email}`}>{email}</a> : <Todo locale={locale} what="email" />;
}

function About({ locale }: Readonly<{ locale: Locale }>) {
  if (locale === "en")
    return (
      <>
        <h1>About Sudoklash</h1>
        <p className="site-lead">
          Sudoklash is an independent online Sudoku game, made in France. The idea: keep the calm of
          a good grid, and add the fun of playing against others.
        </p>
        <h2>What we care about</h2>
        <ul>
          <li>Free to play: purchases are cosmetic only, never pay-to-win.</li>
          <li>
            Fair puzzles: every grid has a single solution, graded by the techniques it needs.
          </li>
          <li>Respect for your data: no advertising, no tracking, no data sold.</li>
          <li>Accessible: keyboard play, screen reader announcements, high contrast themes.</li>
        </ul>
        <h2>Contact</h2>
        <p>
          A bug, an idea, a question about your account or your data? Write to us at{" "}
          <Contact locale={locale} />. We usually answer within a few days.
        </p>
      </>
    );
  return (
    <>
      <h1>À propos de Sudoklash</h1>
      <p className="site-lead">
        Sudoklash est un jeu de sudoku en ligne indépendant, fait en France. L’idée : garder le
        calme d’une bonne grille, et y ajouter le plaisir de jouer contre les autres.
      </p>
      <h2>Nos principes</h2>
      <ul>
        <li>Gratuit : les achats sont uniquement cosmétiques, jamais un avantage en partie.</li>
        <li>
          Des grilles justes : chaque grille a une solution unique, classée selon les techniques
          qu’elle demande.
        </li>
        <li>Le respect de vos données : ni publicité, ni pistage, ni revente de données.</li>
        <li>
          Accessible : jeu au clavier, annonces pour lecteurs d’écran, thèmes à fort contraste.
        </li>
      </ul>
      <h2>Contact</h2>
      <p>
        Un bug, une idée, une question sur votre compte ou vos données ? Écrivez-nous à{" "}
        <Contact locale={locale} />. Nous répondons en général sous quelques jours.
      </p>
    </>
  );
}

export const guideContent: Record<string, (locale: Locale) => ReactNode> = {
  rules: (locale) => <Rules locale={locale} />,
  daily: (locale) => <Daily locale={locale} />,
  killer: (locale) => <Variants locale={locale} />,
  faq: (locale) => <FaqPage locale={locale} />,
  about: (locale) => <About locale={locale} />,
};
