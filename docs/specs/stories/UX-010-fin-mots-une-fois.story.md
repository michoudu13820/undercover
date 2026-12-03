# UX-010 - Écran de fin : les deux mots affichés une seule fois

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Écran de fin : mots répétés ». Priorité P2.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux un écran de fin plus lisible.

## Critères d'acceptation

Given une partie terminée
Then  le mot des Civils et celui des Undercover apparaissent une seule fois, en haut de l'écran
And   les cartes des joueurs ne répètent pas le mot

## Fichiers probablement concernés
- `src/ui/ecrans/Fin.tsx`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `4065f76`).
