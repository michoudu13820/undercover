---
item: F-001
branche: main
sha: 8a2951c
date: 2026-12-03
---

## Item en cours
F-001 - Jouer une partie complète d'Undercover sur un téléphone partagé (spec
`docs/specs/details/METIER/F-001-partie-complete.spec.md`).

## Étape du parcours
Implémentation 2/6 : F-001-1 (préparation) et F-001-2 (distribution, reprise, abandon) livrées et
committées (HEAD 8a2951c ; distribution révisée le 2026-12-03 : choix de carte), en attente de validation utilisateur. Prochaine story : F-001-3
(tour de parole, vote, victoire) - `docs/specs/stories/F-001-3-tour-vote-victoire.story.md`.

## Décisions prises
- Les stories s'enchaînent dans l'ordre avec un arrêt après chacune pour validation - choix utilisateur.
- Linter oxlint (posé par create-vite) au lieu d'ESLint ; `@types/node` accepté - choix utilisateur.
- `src/ui/composants/Confirmation.tsx` = modale de référence des confirmations ; `BoutonAbandonner`
  la réutilise. Chaque état ajouté (vote, devinette) doit afficher « Abandonner » (Req-12).
- Machine à états : `src/partie/domain/partie.ts` (`EtatPartie`, `transition`, `aLaReprise`) ;
  F-001-3 y ajoute ses états et étend la garde `estEtat` de
  `src/partie/infrastructure/depotPartieEnCours.ts`.
- Flux : action → `appliquerAction` (transition pure, refus journalisé `partie.transition`,
  corrélation = id de partie) → enregistrement → rendu (`src/ui/App.tsx`, `agir`).
- Identifiant de partie tiré par le port `Aleatoire` (`crypto.randomUUID` indisponible en HTTP sur
  le réseau local, `npm run dev -- --host`).
- `src/ui/ecrans/Discussion.tsx` est un écran d'attente provisoire : F-001-3 le remplace.
- Tests UI : démarrage commun `src/test/demarrerApp.tsx` (aléatoire 0.99 = rôles non mélangés,
  mot des Civils « zèbre ») ; tests e2e sans sélecteur CSS (`data-testid`, règle `validate_e2e_convention`).
- `docs/specs/critical-flows.md` : écrire « a ecrire (ID) » sans accents.

- Distribution révisée (utilisateur, 2026-12-03) : l'app mélange une carte face cachée par joueur
  et n'attribue aucun rôle ; chacun, dans l'ordre de la liste, touche une carte (sans
  confirmation), elle se retourne, la retoucher la recache grisée ; rôle = `roleDe(partie, id)`
  depuis `partie.cartes`. Req-13 : tuiles `src/ui/composants/TuilesJoueurs.tsx` pour revoir son mot
  avec confirmation, état d'interface seulement - F-001-3 doit les afficher aussi sur le vote.

## Fichiers touchés
- Tout est committé (HEAD 8a2951c) ; aucun fichier en attente.

## Tests rouges
- aucun (219 tests Vitest, 6 e2e Playwright verts ; couverture de référence 98,54 %).

## Prochaines étapes
1. Attendre la validation de F-001-2 par l'utilisateur.
2. Lire la story F-001-3 et l'implémenter en TDD (ordre de parole sans Mr. White en premier,
   vote, égalité tirée au sort, élimination, tests de victoire, reprise à l'écran de vote - e2e).
3. Fin de story : lint, `npx vitest run --coverage`, `sh scripts/validate_coverage_convention.sh`,
   build, `npx playwright test`, scripts `validate_*_convention.sh`, `/review`, doc (story, spec,
   backlog), commit, arrêt pour validation.

## Questions ouvertes
- Permissions des commandes de la stack absentes de `.claude/settings.json` - à ajouter par l'utilisateur.
- Focus clavier perdu quand « Monter » amène un joueur en tête (bouton désactivé) - audit `/accessibility`.
- Prettier : plusieurs fichiers antérieurs à F-001-2 ne sont pas formatés (`preparation.ts`,
  `repartition.test.ts`…) - dette mineure, `npx prettier --write src e2e` à proposer.
- Masquage sur `visibilitychange` vérifié en jsdom et e2e desktop seulement, pas sur Safari iOS réel.
