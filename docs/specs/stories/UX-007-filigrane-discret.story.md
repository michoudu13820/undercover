# UX-007 - Filigrane plus discret derrière les textes

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Filigrane derrière le numéro et le prénom du tour de parole ». Priorité P2.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux lire le numéro et le prénom sans gêne.

## Critères d'acceptation

Given les cartes du tour de parole et du vote
Then  le filigrane y est deux fois plus discret que sur les cartes face cachée

## Fichiers probablement concernés
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `a92d08f`).
