# NF-001 - Scaffold du projet (socle technique, stockage versionné, écran d'accueil)

## Contexte
Aucun code n'existe : F-001 et NF-006 ont besoin d'un socle Vite + React + TypeScript strict
outillé (tests unitaires étanches, e2e Chromium et WebKit, lint, i18n, tokens design) et des
briques partagées que toute l'architecture suppose : ports `Aleatoire` et `Horloge`, stockage
clé-valeur versionné à lecture tolérante (partie stockage de F-001 Req-11).

## Story
En tant que développeur du projet, je veux un socle exécutable, testé et conforme à
l'architecture, afin d'implémenter F-001 en TDD sans redécider l'outillage ni les briques
partagées.

## Critères d'acceptation

Aucune spec dédiée à NF-001 : hormis les blocs `F-001.Req-11`, les critères reprennent le
backlog, `AGENTS.md`, `docs/ARCHITECTURE.md` et les skills `design-system` / `ux-ui` (source
citée sur chaque bloc ; voir Lacunes pour le marqueur de test).

Given le dépôt fraîchement cloné et `npm ci` exécuté
When  on lance `npm run dev`, `npm run build`, `npm run lint`, `npx vitest run` et `npx playwright test`
Then  chaque commande réussit ; TypeScript est en `strict` ; Playwright exécute ses tests sur
      Chromium et WebKit
[source : backlog NF-001, AGENTS.md « Commandes essentielles »]

Given l'application ouverte (viewport portrait 360×640)
When  l'écran d'accueil s'affiche
Then  il présente la topbar (marque + sélecteur de langue FR/EN en groupe pill `aria-pressed` +
      bascule clair/sombre côte à côte), sans sidebar, et aucun texte utilisateur n'est écrit en dur
      (`aria-label` compris, tout passe par `useI18n`)
[source : design-system « Périmètre à instancier » (App shell, thème), ux-ui (i18n, mobile)]

Given l'application ouverte sans partie en cours
When  l'écran d'accueil s'affiche
Then  il propose un bouton « Nouvelle partie » qui ouvre la préparation ; aucune entrée Historique
      ni Classement n'est affichée (elles n'apparaîtront qu'une fois F-003 / F-004 livrées)
[décision utilisateur du 2026-12-02 (contenu de l'accueil) ; la préparation elle-même est livrée par F-001-1]

Given l'application en français
When  l'utilisateur choisit EN dans le sélecteur de langue puis recharge l'application
Then  les textes affichés viennent du catalogue EN (traduit, pas recopié du FR),
      `document.documentElement.lang` vaut `en`, et la langue persiste après rechargement
[source : ux-ui « i18n », skill traduction ; décisions utilisateur du 2026-12-02 (EN traduit au fil de l'eau, préférences persistées)]

Given l'application en thème clair
When  l'utilisateur active la bascule de thème puis recharge l'application
Then  le thème sombre est appliqué (`data-theme` sur `<html>`) et persiste après rechargement
[source : design-system « OBLIGATOIRE : thème sombre dès le scaffold + bouton de bascule persistant »]

Given langue et thème choisis
When  ils sont enregistrés
Then  ils le sont sous la clé versionnée `undercover:preferences` (stockage clé-valeur versionné,
      lecture tolérante : valeur corrompue → mise de côté, préférences par défaut)
[décision utilisateur du 2026-12-02]

Given une valeur stockée sous `undercover:<clé>` conforme et au `schemaVersion` courant (1)
When  elle est lue par le stockage clé-valeur versionné
Then  la donnée est restituée telle qu'écrite
[source : ARCHITECTURE.md, décision « clé préfixée `undercover:` avec `schemaVersion` » ; F-001 Architecture « Stockage »]

Given la valeur `undercover:partieEnCours` illisible (JSON invalide) ou non conforme à son schéma
When  l'application démarre et la lit
Then  l'accueil s'affiche comme si la donnée était absente
And   la valeur est déplacée sous `undercover:corrompu:partieEnCours:<horodatage>`, horodatage ISO 8601
      UTC fourni par le port `Horloge` (ex. `undercover:corrompu:partieEnCours:2026-12-02T10:15:30.000Z`)
And   une erreur indiquant l'opération, la clé et la cause est journalisée par le port `Journal`,
      avec l'identifiant de corrélation (`app` hors partie)
[F-001.Req-11 - scénario « Donnée stockée corrompue » ; TM-11 ; décisions utilisateur du 2026-12-02 (ISO 8601 UTC, port Journal)]

Given une valeur stockée d'un `schemaVersion` inconnu (plus récent que la version courante)
When  elle est lue
Then  elle est mise de côté comme une donnée corrompue (même clé `undercover:corrompu:…`, erreur journalisée)
[F-001.Req-11 - cas limite « version inconnue »]

Given une valeur stockée d'un `schemaVersion` plus ancien que la version courante
When  elle est lue
Then  elle passe par la chaîne de migrations avant d'être restituée
[F-001.Req-11 - cas limite « ancien `schemaVersion` : migrée » ; mécanisme seulement, aucune migration réelle n'existe en version 1]

Given une écriture refusée par le navigateur (`QuotaExceededError`)
When  le stockage écrit une valeur
Then  l'échec est remonté à l'appelant sous une forme typée (pas d'exception non gérée) et journalisé
[source : TM-12 ; prérequis de F-001.Req-10 « Écriture refusée (quota dépassé) », dont l'affichage relève de F-001-5]

Given le code de `src/<contexte>/domain/`
When  `sh scripts/validate_couches_convention.sh` est lancé
Then  il passe : ni React, ni API navigateur, ni `Math.random` / `Date.now` / `new Date()` dans le domaine
[source : ARCHITECTURE.md « Composants et couches », script existant]

Given l'application servie par `npx playwright test`
When  le test smoke ouvre l'accueil sur Chromium et WebKit
Then  l'accueil et sa topbar sont visibles
[source : backlog NF-001, AGENTS.md « Smoke e2e »]

## Notes d'architecture
- Arborescence (ARCHITECTURE.md « Composants et couches ») : `src/{partie,mots,historique,classement}/{domain,application,infrastructure}/`,
  `src/partage/` (identifiants, ports `Horloge` et `Aleatoire`, stockage clé-valeur versionné =
  adaptateur localStorage commun), `src/ui/` (écrans pilotés par un état, **pas de routeur, pas
  d'URL par écran**), `src/i18n/` (catalogues fr / en), `src/main.tsx` = **seul point de câblage**
  (instancie les adaptateurs et les injecte).
- État d'interface : `useReducer` + contexte React, aucune bibliothèque d'état.
- Stockage : localStorage, écriture **synchrone** ; toute clé préfixée `undercover:`, valeur
  enveloppée avec `schemaVersion: 1` et migrations ; lecture tolérante (mise de côté
  `undercover:corrompu:*` + erreur journalisée, app utilisable). Clés prévues par F-001 :
  `partieEnCours`, `joueursMemorises`, `historique` (≤ 200), `pairesRecentes` (≤ 50 ids).
- Conformité des données lues : **gardes de type TypeScript écrites à la main**, sans bibliothèque
  de validation (décision utilisateur du 2026-12-02).
- Port `Journal` (dans `partage/`), adaptateur console câblé dans `main.tsx` ; chaque entrée porte
  l'opération, l'objet (sans donnée personnelle), la cause chaînée et l'identifiant de corrélation :
  l'`id` de la partie en cours, ou `"app"` hors partie (décision utilisateur du 2026-12-02).
- Horodatages : ISO 8601 UTC, produits par le port `Horloge`.
- Domaine pur : `Aleatoire` et `Horloge` sont des ports injectés ; leurs adaptateurs navigateur
  (`Math.random`, `Date`) vivent hors de `domain/` (`partage/` ou infrastructure), câblés dans `main.tsx`.
- Design (skill design-system) : `src/styles/tokens.css` (`--color-*`, `--radius-*`, `--space-*`,
  `--shadow-*`, `--font-sans`, clair + sombre via `prefers-color-scheme` et `data-theme`,
  `--color-accent` `#0071e3` / `#0a84ff`) ; aucune couleur/rayon/ombre en dur ; boutons pill ;
  `:focus-visible` visible ; icônes `lucide-react` ; boilerplate `src/index.css` de create-vite vidé ;
  largeur max ~480 px centrée au-delà de 768 px (ux-ui).
- i18n : catalogues **JSON** (`src/i18n/fr.json`, `src/i18n/en.json`) - `scripts/validate_i18n_parity_convention.sh`
  sort en échec sur des catalogues `.ts` ; `I18nProvider` + `useI18n()` (`lang`, `setLang`, `t`)
  qui synchronise `document.documentElement.lang`. Le catalogue EN est traduit au fil de l'eau
  (chaque clé ajoutée l'est en FR et en EN), sans attendre NF-004.
- Playwright (`scripts/validate_e2e_convention.sh`) : `timeout` ≤ 30000 et `globalTimeout` ≤ 600000
  en littéral au premier niveau de `playwright.config.ts`, `retries` ≤ 1, sélecteurs `getByRole` /
  `getByTestId`, aucune attente fixe.
- Dépendances **validées par l'utilisateur le 2026-12-02** (gabarit create-vite `react-ts` + outillage
  de test), épinglées à la dernière version stable résolue au moment du scaffold (licences à
  vérifier : MIT/Apache-2.0/BSD/ISC) ; toute autre dépendance se propose avant ajout :
  `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`,
  `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`,
  `@testing-library/user-event`, `@playwright/test`, `eslint`, `@eslint/js`, `typescript-eslint`,
  `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `prettier`,
  `@types/react`, `@types/react-dom`, `lucide-react`. Hors périmètre : `vite-plugin-pwa` (NF-002).

## Fichiers probablement concernés
- `package.json`, `package-lock.json` - scripts `dev`, `build`, `lint`, dépendances épinglées
- `tsconfig*.json` - `strict: true`
- `vite.config.ts` / `vitest` (config) - environnement jsdom, couverture v8 LCOV `coverage.all`
- `eslint.config.js`, `.prettierrc` - gabarit Vite
- `playwright.config.ts` - projets Chromium et WebKit, viewport 360×640, budgets en littéral
- `e2e/smoke.spec.ts` - test smoke de l'accueil
- `index.html`, `src/main.tsx` - composition (adaptateurs injectés)
- `src/index.css` - boilerplate vidé ; `src/styles/tokens.css` - tokens clair/sombre
- `src/i18n/fr.json`, `src/i18n/en.json`, `src/i18n/I18nProvider.tsx` - amorce i18n, `useI18n`
- `src/ui/App.tsx`, `src/ui/Topbar.tsx`, `src/ui/ecrans/Accueil.tsx` - app shell et accueil
- `src/partage/aleatoire.ts`, `src/partage/horloge.ts`, `src/partage/identifiants.ts`, `src/partage/journal.ts` - ports et adaptateurs (Journal console)
- `src/ui/preferences.ts` (ou équivalent) - langue et thème sous `undercover:preferences`
- `src/partage/stockage/` - stockage clé-valeur versionné, migrations, mise de côté, journalisation
- `src/{partie,mots,historique,classement}/{domain,application,infrastructure}/` - arborescence
- `scripts/couverture-reference.txt` - niveau de référence initial (`validate_coverage_convention.sh --enregistrer`)

## Exigences de test
- Cas nominal : lecture/écriture versionnée ; bascule de langue (catalogue + `lang`) ; bascule de
  thème persistée ; accueil rendu (Testing Library) ; smoke e2e Chromium + WebKit.
- Cas d'erreur : JSON illisible, schéma non conforme, version inconnue → mise de côté sous
  `undercover:corrompu:<clé>:<ISO 8601 UTC>` (Horloge simulée) ; la trace du `Journal` (simulé)
  contient l'opération, la clé, la cause et l'identifiant de corrélation `app` (principe
  « Diagnostic des erreurs ») ; `QuotaExceededError` remonté typé et journalisé.
- Cas limite : clé absente → « absent » sans erreur ; version ancienne → migration appelée
  (migration factice de test).
- Tests unitaires étanches : localStorage simulé (jsdom), aucun réseau.

## Definition of Done
- [ ] Code implémenté et testé (cas nominal + erreur)
- [ ] Tests passent (`/test`)
- [ ] Revue passée (`/review`)
- [ ] Documentation mise à jour si applicable (`/docs-update`) : design-system « Périmètre à
      instancier » cite les composants créés (topbar, boutons) avec leur chemin
- [ ] Seules les dépendances validées ci-dessus sont ajoutées (toute autre se propose d'abord)
- [ ] `validate_couches_convention.sh`, `validate_i18n_parity_convention.sh`, `validate_e2e_convention.sh` passent

## Lacunes signalées
- Aucune spec NF-001 : les critères n'ont pas d'identifiant `Req-N` (marqueur `req:` des tests
  impossible hors `F-001.Req-11`) → `/product-spec` NF-001 ou accord pour tracer sur la source citée.

## Statut
🟢 Fait
