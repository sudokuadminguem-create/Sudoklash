# Sudoklash

Jeu de sudoku en ligne, gratuit, en français et en anglais : grilles solo de six niveaux et
trois variantes (mini 6×6, diagonal, killer), défis quotidiens et hebdomadaires, parties
classées, duels entre amis, salons privés et tournois. Application web installable (PWA),
jouable hors connexion en mode entraînement.

## Technique

- [vinext](https://github.com/cloudflare/vinext) (API Next.js sur Vite), React 19, TypeScript
- Cloudflare Workers et D1 (SQLite) avec Drizzle ; SQLite local en auto-hébergement
- Supabase pour les comptes, Stripe Checkout pour les paiements
- Vitest (tests unitaires et d'API), Playwright (bout en bout), ESLint, Prettier

## Démarrer

Node.js 22.13 ou plus récent et pnpm (version fixée dans `package.json`).

```sh
pnpm install
pnpm dev          # http://localhost:5173
```

Le mode solo invité fonctionne sans base ni compte. Pour une base locale, appliquer les
migrations `drizzle/` (voir « Base de données »).

| Commande                | Rôle                                                          |
| ----------------------- | ------------------------------------------------------------- |
| `pnpm dev`              | serveur de développement                                      |
| `pnpm build`            | build de production (Worker Cloudflare)                       |
| `pnpm start`            | sert le build localement avec Wrangler                        |
| `pnpm build:standalone` | build Node.js autonome (utilisé par le Dockerfile)            |
| `pnpm check`            | types, lint et tests                                          |
| `pnpm test:coverage`    | tests avec couverture                                         |
| `pnpm test:e2e`         | tests de bout en bout                                         |
| `pnpm format`           | formate le code (vérifié en CI par `pnpm format:check`)       |
| `pnpm db:generate`      | génère une migration après une modification de `db/schema.ts` |

## Organisation

```
app/
  _components/     interface du jeu (home-app.tsx : l'application)
  _site/           pages publiques : guides, niveaux, pages légales, pages d'erreur
  [slug]/, en/     pages publiques en français (/regles-du-sudoku…) et en anglais (/en/…)
  api/             routes serveur
  admin/           panneau d'administration (grilles, défis cachés, erreurs)
  lib/             code partagé côté client (i18n, réglages, pages publiques)
db/schema.ts       schéma de la base ; drizzle/ : migrations
lib/               règles du jeu, solveur, générateur, paiement, limitation de débit…
tests/, e2e/       tests Vitest et Playwright
```

## Avant l'ouverture au public

- **Informations légales** : renseigner `app/lib/legal-info.ts` (éditeur, SIRET, adresse,
  hébergeur, contact). Tant qu'un champ est vide, les pages légales affichent « à compléter ».
  Indiquer aussi le médiateur de la consommation dans les CGV (`app/_site/content/legal.tsx`),
  ajuster la liste des sous-traitants (`processors`) à l'hébergement réel, et faire relire les
  textes : ce sont des modèles, pas un avis juridique.
- **Secrets** sur l'hébergement (jamais dans le dépôt) : `STRIPE_SECRET_KEY`,
  `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (suppression de compte, voir
  `docs/account-deletion.md`).
- **Supabase** : configurer l'URL du site et les adresses de redirection autorisées sur le
  nouveau domaine, ainsi qu'un serveur d'envoi d'emails (SMTP) à son nom.

## Domaine et langues

Le site n'a pas d'adresse écrite dans le code : sitemap, `robots.txt`, liens canoniques et
`hreflang`, retours de paiement Stripe sont construits à partir du domaine de la requête. Le
même build sert donc n'importe quel domaine.

Le français est à la racine (`/`, `/regles-du-sudoku`…), l'anglais sous `/en`. Les textes du jeu
sont dans `app/lib/messages/` (mêmes clés en français et en anglais, vérifié par les tests) ; les
pages publiques et leurs adresses dans `app/lib/site-pages.ts` et `app/_site/content/`. Les
liens `/?jouer=easy`, `/?jouer=daily`, `/?jouer=killer`… ouvrent directement un mode ou un niveau.

## Exploitation

- **Erreurs** : les erreurs serveur non interceptées (`instrumentation.ts`) et celles des
  navigateurs (`/api/errors`) sont écrites en JSON dans les logs et enregistrées dans la base,
  regroupées et gardées 30 jours. Elles sont consultables dans le panneau d'administration
  (`/admin`, onglet « Erreurs »).
- **Limitation de débit** : `lib/rate-limit.ts`, compteurs dans la base par compte ou par adresse
  IP hachée (paiement, demandes d'amis, duels, salons, pseudo, photo, suppression de compte).
  Ajuster les seuils dans `limits`. Une route dépassée répond `429` avec `Retry-After`.
- **Santé** : `/api/health` vérifie que l'application et la base répondent.
- **Administration** : réservée au compte dont l'email est défini dans `app/admin/auth.ts`.

## Base de données

Après une modification de `db/schema.ts`, `pnpm db:generate` crée la migration dans `drizzle/`.
En production, l'hébergement applique les migrations ; en auto-hébergement, le conteneur les
applique au démarrage. Pour une base de développement locale, construire une fois
(`pnpm build`) puis appliquer chaque migration :

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB \
  --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_loving_mole_man.sql
```

## Plateforme d'hébergement

Le site est publié sur une plateforme qui construit le Worker avec vinext et fournit la base D1
(`.openai/hosting.json`). En développement local, `/signin-with-chatgpt?return_to=/` simule une
connexion (désactivé en production). La connexion des joueurs passe par Supabase
(`app/supabase-auth.ts`) ; `app/chatgpt-auth.ts` gère la connexion facultative fournie par la
plateforme.

## Auto-hébergement (Docker)

```sh
cp .env.example .env        # facultatif : port, adresse d'écoute, projet Supabase
docker compose up -d --build
```

L'application écoute sur `127.0.0.1:3000` ; placez un reverse proxy TLS devant (Caddy, Traefik,
nginx). Dans ce mode :

- la base D1 est remplacée par un fichier SQLite dans le volume `data` (migrations `drizzle/`
  appliquées au démarrage) ; sauvegardez ce volume ;
- le reverse proxy doit transmettre `X-Forwarded-For` en y **ajoutant** l'adresse du visiteur :
  l'entrée ajoutée par votre proxy (la dernière, ou l'avant-dernière avec `TRUSTED_PROXY_COUNT=2`,
  etc.) sert à la limitation de débit ; `CF-Connecting-IP` est ignoré, car un visiteur pourrait
  l'envoyer lui-même ;
- renseignez `SITE_URL` (par exemple `https://www.example.com`) : sinon le domaine du site est
  déduit de `Host` ou `X-Forwarded-Host`, que le proxy doit alors réécrire ;
- seule la connexion Supabase est acceptée : les en-têtes d'identité de la plateforme
  (`oai-authenticated-*`) sont ignorés, car n'importe qui pourrait les envoyer ;
- la configuration propre à Docker (`next.config.ts`) ne s'active qu'avec
  `SUDOKLASH_SELF_HOSTED=1`, posé par le script `build:standalone` qu'appelle le Dockerfile : la
  plateforme, qui lit aussi ce fichier, garde D1, sa connexion ChatGPT et ses propres en-têtes ;
- le conteneur tourne sans root, en lecture seule, sans capacités Linux, sans npm ni apk, avec des
  en-têtes de sécurité (CSP, HSTS, anti-framing) et une sonde `/api/health`.

### Image Docker Hub

La CI (`.github/workflows/docker-image.yml`) construit l'image, la bloque si Trivy y trouve une
faille critique ou haute corrigeable (exceptions justifiées dans `.trivyignore.yaml`), puis
vérifie qu'elle démarre durcie et répond à `/api/health`. Elle publie ensuite sur
`docker.io/gambijul/sudoklash`, avec SBOM, attestation de provenance et signature cosign :

| Déclencheur            | Étiquettes publiées                        |
| ---------------------- | ------------------------------------------ |
| demande de fusion      | aucune (construction et analyse seulement) |
| push sur `main`        | `edge`, `sha-<commit>`                     |
| étiquette git `vX.Y.Z` | `X.Y.Z`, `X.Y`, `X` (dès 1.0.0), `latest`  |

Pour utiliser l'image publiée plutôt que la construire, remplacez `build:` par
`image: docker.io/gambijul/sudoklash:latest` dans `docker-compose.yml`, et vérifiez sa
signature (cosign 3 ou plus récent) :

```sh
cosign verify --key cosign.pub --new-bundle-format --insecure-ignore-tlog=true docker.io/gambijul/sudoklash:latest
```

## Tests de bout en bout

`pnpm test:e2e` pilote la vraie application dans Chromium (formats ordinateur et mobile) avec
Playwright. Il démarre `pnpm dev` lui-même, ou réutilise un serveur déjà lancé sur le port 5173, et
utilise le mode solo invité : ni compte ni base nécessaires. La première fois, lancer
`pnpm exec playwright install chromium`.
