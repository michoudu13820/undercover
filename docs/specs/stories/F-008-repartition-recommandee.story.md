# F-008 - Répartition libre : le nombre de Civils est recommandé, pas imposé

## Contexte
Demande utilisateur du 2026-12-07 : « je ne veux pas que tu rendes bloquant le nombre minimal de
Civils pour pouvoir faire la partie, mais plutôt que tu fasses une recommandation ».

Aujourd'hui, RG-1 (`docs/CONTEXT.md`, F-001 Req-2) exige strictement plus de Civils que
d'infiltrés. Sinon, « Lancer » est désactivé et la raison « Il faut plus de Civils que
d'infiltrés » s'affiche (`validerConfiguration`, erreur `tropDInfiltres`).

Ce qui reste bloquant :
- au moins 1 infiltré ;
- au moins 2 Civils. Avec 1 Civil ou aucun, la partie serait gagnée par les Infiltrés avant
  d'avoir commencé (test de victoire RG-7). De plus, la pose du Vengeur repose sur au moins
  2 cartes Civil (F-007 Req-2).

## Story
En tant que groupe de joueurs, je veux pouvoir lancer une partie avec autant d'infiltrés que je le
souhaite, afin de jouer une variante corsée. L'app me prévient seulement que la répartition est
déséquilibrée.

## Critères d'acceptation

Given 6 joueurs, 2 Undercover et 1 Mr. White (3 Civils, 3 infiltrés)
Then  « Lancer » est actif
And   la recommandation « Conseillé : plus de Civils que d'infiltrés » s'affiche près de la
      répartition, sans rôle d'alerte bloquante
When  je touche « Lancer »
Then  la distribution commence avec 3 cartes Civil, 2 Undercover et 1 Mr. White

Given 4 joueurs et 1 Undercover (3 Civils)
Then  aucune recommandation ne s'affiche

Given 5 joueurs, 2 Undercover et 1 Mr. White (2 Civils)
Then  « Lancer » est actif et la recommandation s'affiche

Given 5 joueurs, 3 Undercover et 1 Mr. White (1 Civil)
Then  « Lancer » est désactivé avec la raison « Au moins 2 Civils »

Given 0 Undercover et 0 Mr. White
Then  « Lancer » reste désactivé avec la raison « Au moins 1 infiltré » (inchangé)

Given les compteurs Undercover et Mr. White
Then  « + » est désactivé dès qu'une unité de plus laisserait moins de 2 Civils

Given des réglages mémorisés à 3 Civils et 3 infiltrés (F-001 Req-2, réglages mémorisés)
When  je relance une partie avec les mêmes joueurs
Then  ces réglages sont repris, car ils sont désormais valides

Given les rôles spéciaux activés avec 2 Civils, 2 Undercover et 1 Mr. White
Then  le Vengeur est toujours posé sur une carte non Mr. White (F-007 Req-2 inchangée)

Given la langue EN
Then  la recommandation et la raison bloquante sont traduites

## Notes d'architecture
- `validerConfiguration` : `tropDInfiltres` est remplacé par une erreur `auMoinsDeuxCivils`
  (moins de 2 Civils). Une fonction distincte, par exemple `repartitionDesequilibree`, renvoie
  vrai quand Civils ≤ infiltrés, pour la recommandation seule.
- Mettre à jour RG-1 dans `docs/CONTEXT.md`, l'ADR 001 (règle de répartition) et F-001 Req-2.
- La reprise d'une partie enregistrée n'est pas touchée : seule la préparation valide.

## Fichiers probablement concernés
- `src/partie/domain/repartition.ts`
- `src/partie/domain/preparation.ts`
- `src/ui/ecrans/Preparation.tsx`
- `src/i18n/fr.json`, `src/i18n/en.json`
- `docs/CONTEXT.md`, `docs/adr/001-regles-du-jeu.md`, spec F-001

## Exigences de test
- Cas nominal : 3 Civils et 3 infiltrés, le lancement est possible et la recommandation visible.
- Cas d'erreur : 1 Civil ou 0 infiltré, le lancement est bloqué avec la bonne raison.
- Cas limite : exactement 2 Civils ; compteur « + » plafonné ; réglages mémorisés ; Vengeur.
- e2e : lancement d'une partie déséquilibrée à 360×640.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour (RG-1, ADR 001, F-001 Req-2, règles du jeu dans l'app si besoin)
- [x] Backlog : F-008 retiré et consigné dans `docs/done.md`

## Statut
✅ Done (2026-12-07) - branche `feat/f-008-f-011-regles-et-distribution`. Revue (`/review`) non passée.
Écart : aucun ; ADR 001 amendée (pas de changement des règles du jeu affichées dans l’app, qui ne citaient pas la répartition).
