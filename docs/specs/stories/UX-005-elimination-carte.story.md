# UX-005 - Élimination annoncée sur une grande carte

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Élimination : moment clé en texte simple ». Priorité P1.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux que tout le groupe voie clairement qui part et quel était son rôle.

## Critères d'acceptation

Given un joueur vient d'être éliminé
Then  une grande carte annonce son prénom et son rôle, le rôle en très grand

## Fichiers probablement concernés
- `src/ui/ecrans/Elimination.tsx`
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `64a5802`).
