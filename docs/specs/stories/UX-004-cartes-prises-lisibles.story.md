# UX-004 - Cartes prises lisibles dans les deux thèmes

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Cartes prises peu lisibles, surtout en thème sombre ». Priorité P1.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux voir à bout de bras qui a déjà pris une carte.

## Critères d'acceptation

Given une carte prise à la distribution
Then  le prénom abrégé a un contraste d'au moins 4,5:1 avec le fond de la carte, en thème clair comme sombre
And   la carte reste visiblement indisponible

## Fichiers probablement concernés
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `a92d08f`).
