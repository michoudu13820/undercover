# UX-001 - Écran de fin en cartes, gagnants en avant

## Contexte
Constat de l'audit `docs/audits/2026-12-03-ux-ui.md` : « Écran de fin : liste de texte dense, gagnants et points noyés ». Priorité P1.

## Story
En tant que groupe de joueurs sur un téléphone partagé, je veux voir d'un coup d'œil qui a gagné et combien de points chacun a marqués.

## Critères d'acceptation

Given une partie terminée
When  l'écran de fin s'affiche
Then  chaque joueur a sa carte : prénom, points en grand, rôle
And   les joueurs du camp gagnant viennent en premier, marqués « Gagnant »

## Fichiers probablement concernés
- `src/ui/ecrans/Fin.tsx`
- `src/styles/app.css`

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour si applicable

## Statut
✅ Livrée le 2026-12-03 (commit `4065f76`).
