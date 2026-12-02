---
item: F-001
branche: main
sha: a53f8646f0afa3ea64f57647aa05a3a21ce7a937
date: 2026-12-02
---

## Item en cours
F-001 - Jouer une partie complète d'Undercover sur un téléphone partagé (spec
`docs/specs/details/METIER/F-001-partie-complete.spec.md`).

## Étape du parcours
Implémentation 1/6 : F-001-1 (préparation) livrée et committée. NF-001 (scaffold) et NF-006
(banque de 337 paires) livrées et closes dans `docs/done.md`. Prochaine story : F-001-2
(distribution confidentielle des mots).

## Décisions prises
- Linter oxlint (posé par create-vite) au lieu d'ESLint ; `@types/node` accepté - choix utilisateur.
- Les stories s'enchaînent dans l'ordre avec un arrêt après chacune pour validation - choix utilisateur.
- Préparation : bouton « Retour » confirmé par « Quitter sans lancer ? » seulement si la liste ou la
  répartition a changé - choix utilisateur, ajouté à la spec Req-1.
- Fenêtre `src/ui/composants/Confirmation.tsx` = modale de référence des confirmations (focus sur
  Non, Échap = Non), à réutiliser pour l'identité (F-001-2), l'élimination et l'abandon.
- « Lancer » mémorise la liste puis revient à l'accueil : provisoire, F-001-2 remplace ce retour
  (fonction `lancer` de `src/ui/App.tsx`).
- Tests de NF-001/NF-006 tracés par `source:` (pas de spec dédiée) ; tests F-001 par `req: F-001.Req-N`.
- `docs/specs/critical-flows.md` : écrire « a ecrire (ID) » sans accents (seule graphie acceptée par
  `scripts/validate_tracabilite_convention.sh`).

## Fichiers touchés
- Tout est committé (HEAD a53f864) ; aucun fichier en attente.

## Tests rouges
- aucun (140 tests Vitest verts, 2 e2e Playwright verts, couverture de référence 98,30 %).

## Prochaines étapes
1. Lire `docs/specs/stories/F-001-2-distribution.story.md` et l'implémenter en TDD (attribution des
   rôles et des mots, révélation confirmée, masquage sur `visibilitychange`, persistance de chaque
   transition et reprise, abandon disponible, e2e TM-01).
2. Lancer en fin de story : `npm run lint`, `npx vitest run`, couverture + `sh scripts/validate_coverage_convention.sh`,
   `npm run build`, `npx playwright test`, les scripts `scripts/validate_*_convention.sh`.
3. Mettre à jour story, spec (cases Tests), backlog (statut F-001), commiter, s'arrêter pour validation.

## Questions ouvertes
- Permissions des commandes de la stack absentes de `.claude/settings.json` (modification refusée
  par le classifieur à l'agent) - l'utilisateur doit les ajouter lui-même.
- Focus clavier perdu quand « Monter » amène un joueur en tête (bouton désactivé) - à traiter lors
  de l'audit `/accessibility`.
- Le serveur de dev a été lancé en arrière-plan pendant la session (`npm run dev -- --host`) : il
  s'arrête avec la session.
