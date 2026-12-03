# Done — Undercover

Détail des items livrés. La table de suivi (ID, priorité, statut) reste dans `docs/backlog.md` ;
ce fichier archive pour chaque item ce qui a été fait (fichiers/tests clés, limites assumées),
retiré de `docs/backlog.md` à la clôture pour garder la table consultable rapidement — voir
« Clôture d'un item », étape 4 de `.claude/skills/backlog-refinement/SKILL.md`.

---

## NF-001 - Scaffold du projet (livré le 2026-12-02)

- Story : `docs/specs/stories/NF-001-scaffold.story.md` ; rapport `docs/audits/2026-12-02-tdd.md`.
- Vite + React 19 + TypeScript strict, Vitest, Playwright (Chromium, WebKit), oxlint (posé par create-vite, au lieu d'ESLint : choix utilisateur), Prettier.
- i18n FR/EN (`src/i18n/`), tokens et topbar langue/thème (`src/ui/`), ports Horloge/Aleatoire/Journal et stockage versionné à lecture tolérante (`src/partage/`), écran d'accueil.
- Limites : bouton « Nouvelle partie » sans effet jusqu'à F-001-1 ; corrélation du journal toujours `app` hors partie.

## NF-006 - Banque intégrée et tirage sans répétition récente (livré le 2026-12-02)

- Story : `docs/specs/stories/NF-006-banque-mots.story.md`.
- 337 paires FR (`src/mots/infrastructure/banque-fr.json`), chargées en lazy ; test de validité (plus de 200, sans doublon, 2 mots distincts de 1 à 30 caractères).
- Identifiant de paire normalisé (`src/mots/domain/paireDeMots.ts`), tirage sans répétition récente (`banqueDeMots.ts`), dépôt `undercover:pairesRecentes` limité à 50, cas d'usage `tirerPaire` journalisant l'échec ; contrat public `src/mots/index.ts`.
- Banque relue par l'utilisateur le 2026-12-02 (337 paires après retouches) ; `index.ts` (réexports) absent du rapport de couverture.

## F-001 - Jouer une partie complète (livré le 2026-12-03)

- Spec : `docs/specs/details/METIER/F-001-partie-complete.spec.md` ; stories F-001-1 à F-001-6
  (`docs/specs/stories/F-001-*.story.md`) ; revues `docs/audits/2026-12-03-review*.md`.
- Préparation (3 à 20 joueurs, liste mémorisée, répartition réglable), distribution par cartes
  face cachée choisies par chaque joueur (le mot n'est dans le DOM que carte retournée, masquage en
  arrière-plan), tour de parole en cartes numérotées (revoir son mot après confirmation), vote en
  cartes avec égalité tirée au sort, élimination, devinette de Mr. White, fin avec points (barème
  pur de `classement`), résultat dans l'historique (200 parties, sans doublon, quota : réessayer
  ou continuer sans enregistrer), « Rejouer » avec les mêmes joueurs et la même répartition.
- Reprise exacte à chaque état après fermeture, donnée corrompue mise de côté ; abandon confirmé
  dans tout état sauf la fin.
- Interface mobile first (retours utilisateur du 2026-12-03) : cartes 3 par rangée, carte
  retournée en surbrillance par-dessus l'écran, chaque écran repart en haut ; icône d'espion (F-006).
- Tests clés : `src/ui/ecrans/*.test.tsx`, `src/ui/Reprise.test.tsx`, `src/partie/**/*.test.ts`,
  e2e `e2e/distribution.spec.ts` (Chromium, WebKit).
- Limites : masquage sur `visibilitychange` non vérifié sur un vrai Safari iOS ; écrans
  Historique et Classement à venir (F-003, F-004).

## NF-002 - PWA installable et hors ligne (livré le 2026-12-03)

- Spec : `docs/specs/details/TECHNIQUE/NF-002-pwa-hors-ligne-mise-a-jour.spec.md` ; gate
  `docs/specs/gates/NF-002-gate.md`.
- `vite-plugin-pwa` 2.0.0 (dépendance acceptée par l'utilisateur) : manifest (nom, plein écran,
  portrait, icônes 192/512 dont maskable tirées de l'icône d'espion), service worker Workbox
  pré-cachant app shell, banque de mots et icônes ; jouable hors ligne après une première visite.
- Tests : `e2e/pwa.spec.ts` sur le build de production (`vite preview`, projet Playwright « pwa »).
- Limites : e2e du hors ligne sur Chromium seulement ; `npm audit` : 4 alertes modérées dans les
  dépendances de build de Workbox (`glob`, `minimatch`), non livrées au navigateur.

## F-005 - Mise à jour automatique de l'app installée (livré le 2026-12-03)

- Spec : NF-002 Req-3 ; gate `docs/specs/gates/F-005-gate.md`.
- Port `MiseAJourApp` (`src/partage/miseAJour.ts`), adaptateur service worker
  (`src/partage/miseAJourServiceWorker.ts`) : nouvelle version cherchée à l'ouverture et au retour
  au premier plan, appliquée par `src/ui/App.tsx` sur l'accueil seulement (jamais en partie, ni sur
  la préparation ou la fin) ; aucune réinstallation.
- Tests : `src/ui/MiseAJour.test.tsx`, `src/partage/miseAJourServiceWorker.test.ts`.
- Limite : remplacement d'une version installée non rejoué de bout en bout (deux builds successifs).

## SEC-001 - En-têtes de sécurité et cache (livré le 2026-12-03)

- `netlify.toml` : build et publication, CSP `default-src 'self'` sans `unsafe-*`, nosniff,
  `Referrer-Policy: no-referrer`, `Permissions-Policy`, `sw.js` et manifest en `no-cache`,
  `/assets/*` immuables ; gate `docs/specs/gates/SEC-001-gate.md`.
- Tests : `e2e/pwa.spec.ts` (en-têtes lus dans `netlify.toml` ; partie jouée sous cette CSP,
  aucune violation - test vu échouer avec `default-src 'none'`).
- Limite : en-têtes réellement servis par Netlify à vérifier après le premier déploiement
  (`scripts/smoke_post_deploiement.sh`).

## UX-001 à UX-010 - Corrections de l'audit UX/UI (livré le 2026-12-03)

- Audit `docs/audits/2026-12-03-ux-ui.md` ; une story par constat (`docs/specs/stories/UX-0*.story.md`).
- Fin en cartes, gagnants d'abord, mots une seule fois (UX-001, UX-010) ; actions collées en bas
  de la fin et de la préparation (UX-002, UX-003, préparation quittée par « Retour » seul) ; cartes
  prises lisibles, contraste ≥ 4,5:1 (UX-004) ; élimination sur une grande carte (UX-005) ; règles
  du jeu depuis l'accueil (UX-006) ; filigrane discret sur les cartes à texte (UX-007) ; « Égalité »
  visible sans défiler, consigne et retour en haut (UX-008, UX-009).
- Tests : `e2e/ergonomie.spec.ts` (360 × 640, Chromium, WebKit), `src/ui/ecrans/Fin.test.tsx`,
  `src/ui/ecrans/Regles.test.tsx`, `src/ui/ecrans/TourDeVote.test.tsx`.
- Limite : vérifié en navigateur de bureau au format téléphone, pas sur un vrai téléphone.
