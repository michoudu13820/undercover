# UX-002 - Actions de l'écran de fin toujours visibles

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Écran de fin : « Rejouer » sous la ligne de flottaison ». Priorité P1.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux rejouer sans avoir à chercher le bouton.

## Critères d'acceptation

Given une partie terminée à 6 joueurs ou plus, sur un écran de 360 × 640
When  l'écran de fin s'affiche
Then  « Rejouer avec les mêmes joueurs » et « Accueil » sont visibles sans défiler

## Fichiers probablement concernés
- `src/ui/ecrans/Fin.tsx`
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `a68ac4c`).
