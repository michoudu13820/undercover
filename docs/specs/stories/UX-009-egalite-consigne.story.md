# UX-009 - Égalité : consigne claire, écran en haut

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Égalité : pas de consigne, barre du haut coupée ». Priorité P2.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux comprendre quoi faire en cas d'égalité.

## Critères d'acceptation

Given le vote
When  je touche « Égalité »
Then  la consigne « Touchez les joueurs à égalité, puis tirez au sort. » s'affiche
And   l'écran revient en haut (titre visible)

## Fichiers probablement concernés
- `src/ui/ecrans/Vote.tsx`
- `src/i18n/*.json`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `6cf635f`).
