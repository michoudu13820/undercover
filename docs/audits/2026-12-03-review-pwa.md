# Revue - NF-002, F-005, SEC-001 (PWA, mise à jour, en-têtes) - 2026-12-03

- **Cible** : arbre de travail sur `e5666d0` (main), non committé.
- **Niveau** : léger. Aucun agent invoqué.
- **Exécuté** : `npx vitest run --coverage` (364 verts, 100 % des lignes), `npx playwright test`
  (24 verts), `npm run lint`, `npx tsc -b`, `npm run build`, scripts `validate_*_convention.sh`.
  Échecs intermédiaires connus : couverture du diff à 42,86 % avec l'adaptateur écrit dans
  `src/main.tsx` (déplacé dans `src/partage/miseAJourServiceWorker.ts`, testé) ; couverture
  globale à 98,89 % (`src/main.tsx` exclu, justifié dans `docs/gates/exclusions-couverture.md`).

## Findings

Aucun.

## Vérifié sans finding

- `src/ui/App.tsx` : la mise à jour n'est appliquée qu'une fois, seulement si l'écran est
  l'accueil ; l'écoute est retirée au démontage.
- `src/partage/miseAJourServiceWorker.ts` : écouteur arrivé après la version prête prévenu
  aussitôt ; recherche de version au retour au premier plan ; aucun effet sans enregistrement.
- `netlify.toml` : CSP sans `unsafe-*` ; le test CSP échoue bien avec `default-src 'none'`
  (mutation essayée puis retirée).
- Non vérifié : téléphone réel ; en-têtes servis par Netlify (aucun déploiement).

## Verdict

Prêt, sur le périmètre revu.

Lu : diff de l'arbre de travail, `AGENTS.md`,
`docs/specs/details/TECHNIQUE/NF-002-pwa-hors-ligne-mise-a-jour.spec.md`,
`src/ui/MiseAJour.test.tsx`, `src/partage/miseAJourServiceWorker.test.ts`, `e2e/pwa.spec.ts`.
