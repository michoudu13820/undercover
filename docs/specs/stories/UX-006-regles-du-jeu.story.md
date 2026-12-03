# UX-006 - Règles du jeu accessibles depuis l'accueil

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Accueil vide, sans aide pour un nouveau groupe ». Priorité P2.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux découvrir les rôles et le déroulement avant de jouer.

## Critères d'acceptation

Given l'accueil
When  je touche « Règles du jeu »
Then  un écran explique les rôles, le tour de parole, le vote, Mr. White et les points
And   « Retour » ramène à l'accueil

## Fichiers probablement concernés
- `src/ui/ecrans/Regles.tsx`
- `src/ui/ecrans/Accueil.tsx`
- `src/ui/App.tsx`
- `src/i18n/*.json`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `ddcbd7e`).
