# UX-003 - Préparation : une seule sortie, « Lancer » toujours visible

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Préparation : deux sorties équivalentes et « Lancer » coincé au milieu ». Priorité P1.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux lancer la partie sans défiler et sans hésiter entre deux boutons de sortie.

## Critères d'acceptation

Given la préparation avec 6 joueurs ou plus, sur un écran de 360 × 640
Then  « Lancer » est visible sans défiler
And   « Retour » est la seule sortie (« Abandonner » n'est plus proposé ici)

## Fichiers probablement concernés
- `src/ui/ecrans/Preparation.tsx`
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `a68ac4c`).
