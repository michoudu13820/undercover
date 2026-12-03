# UX-008 - Vote : « Égalité » visible sans défiler

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Vote : « Égalité » à moitié sous la ligne de flottaison ». Priorité P2.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux voir l'option d'égalité dès l'arrivée sur le vote.

## Critères d'acceptation

Given le vote à 6 joueurs, sur un écran de 360 × 640
Then  la carte « Égalité » est entièrement visible sans défiler

## Fichiers probablement concernés
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `6cf635f`).
