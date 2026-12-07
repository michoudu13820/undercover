# F-012 - Option « Cumuler les rôles spéciaux »

## Contexte
Demande utilisateur du 2026-12-07, formulée avec Cupidon (F-011) : « un seul rôle par personne,
sauf si je coche l'option dans la config où on peut cumuler les rôles ». Aujourd'hui, chaque rôle
spécial va sur une carte différente (F-007 Q-3), et les rôles cochés ne peuvent pas demander plus
de cartes que de joueurs (F-011).

Arbitrages de l'utilisateur, le 2026-12-07 :
- **Option** : case « Cumuler les rôles spéciaux », décochée par défaut, affichée sous les rôles
  spéciaux quand ils sont activés. Mémorisée avec les autres réglages et reprise par « Rejouer ».
- **Placement** : avec le cumul, chaque rôle est posé sur une carte tirée au hasard parmi toutes.
  Un joueur peut en recevoir 0, 1 ou plusieurs. Les deux cartes de Cupidon restent différentes, et
  le Vengeur n'est jamais posé sur une carte Mr. White.
- **Ordre** : un Vengeur lié éliminé se venge d'abord, puis son lié est emporté par le destin, puis
  un seul test de victoire. Si c'est le lié emporté qui est le Vengeur, il se venge après avoir
  été emporté.

## Story
En tant que groupe de joueurs, je veux pouvoir autoriser un joueur à porter plusieurs rôles
spéciaux, afin de jouer tous les rôles même à 3 ou 4 joueurs, et de varier les parties.

## Critères d'acceptation

### Préparation
Given les rôles spéciaux activés
Then  une case « Cumuler les rôles spéciaux » s'affiche, décochée, avec l'aide « Un joueur peut
      recevoir plusieurs rôles spéciaux. »

Given 4 joueurs et les quatre rôles cochés (« Lancer » refusé, F-011)
When  je coche « Cumuler les rôles spéciaux »
Then  « Lancer » est actif

Given les rôles spéciaux désactivés
Then  la case n'est pas affichée, et la partie se lance sans cumul

Given la case cochée puis une partie lancée
Then  la préparation suivante et « Rejouer avec les mêmes joueurs » reprennent le cumul

### Placement
Given le cumul et les quatre rôles, 3 joueurs
When  la partie est lancée
Then  chaque rôle est présent une fois (Cupidon deux fois, sur 2 cartes différentes), sur des
      cartes tirées au hasard ; une carte peut porter plusieurs rôles
And   le Vengeur n'est jamais sur une carte Mr. White

Given le cumul décoché
Then  le placement est celui d'aujourd'hui : un seul rôle par carte

### Découverte et révélation
Given une carte qui porte Vengeur et Cupidon
When  le joueur la retourne
Then  elle affiche « Rôle spécial : Vengeur » avec son pouvoir, puis « Rôle spécial : Cupidon » avec
      le nom du lié

Given ce joueur est éliminé
Then  l'écran d'élimination révèle ses deux rôles spéciaux, ainsi que la fin et l'historique

Given un joueur Justicier et Fantôme, le Justicier tranche une égalité
Then  seul « Justicier » est révélé à côté de son nom ; « Fantôme » reste secret

### Enchaînement des effets
Given Alice, Vengeur, liée à Bruno, éliminée au vote
When  on touche « Continuer »
Then  Alice se venge d'abord (ou y renonce) ; ensuite Bruno est emporté par le destin ; ensuite un
      seul test de victoire

Given Alice liée à Bruno, Vengeur, Alice éliminée au vote
Then  Bruno est emporté par le destin, puis se venge, puis test de victoire

Given Alice, Vengeur, liée à Bruno, cible David
Then  David est éliminé, puis Bruno est emporté par le destin, puis test de victoire

Given Alice, Vengeur, liée à Bruno, cible Bruno
Then  Bruno n'est éliminé qu'une fois (par le Vengeur), puis test de victoire

Given Alice, Fantôme et liée à Bruno, est emportée par le destin
Then  elle vote encore comme Fantôme

### Stockage et compatibilité
Given une partie ou un résultat enregistrés avant F-012
Then  ils se lisent tels quels (un seul rôle par carte)

Given un rôle supplémentaire inconnu dans le stockage ou un import
Then  la garde le refuse

## Notes d'architecture
- `Carte` garde `roleSpecial?` (premier rôle) et gagne `autresRolesSpeciaux?` (rôles suivants, cumul
  seulement) : aucune migration, les parties et fixtures existantes restent valides. Même forme
  dans le contrat `ResultatDePartie` (`joueurs[].autresRolesSpeciaux?`).
- Accesseurs `rolesSpeciauxDe(table, joueurId)` et `rolesSpeciauxReveles(table, joueurId)` à la place
  de `roleSpecialDe` / `roleSpecialRevele` ; les règles testent la présence d'un rôle.
- `Partie.cumulRolesSpeciaux?: true`, `ResultatDePartie.cumulRolesSpeciaux?: true`,
  `ReglagesMemorises.cumulRolesSpeciaux?: boolean`.
- Suite d'une élimination : devinette (Mr. White) → vengeance si l'éliminé est le Vengeur → lié
  encore en vie d'un éliminé du tour (dans l'ordre des éliminations) → test de victoire.

## Fichiers probablement concernés
- `src/partie/domain/roleSpecial.ts`, `partie.ts`, `preparation.ts`, `resultat.ts`, `attribution.ts`
- `src/partie/application/creerPartie.ts`, `src/partie/infrastructure/depotPartieEnCours.ts`
- `src/historique/domain/resultatDePartie.ts`, `reglagesMemorises.ts`
- `src/ui/App.tsx`, `src/ui/ecrans/Preparation.tsx`, `Elimination.tsx`, `Vote.tsx`, `Distribution.tsx`
- `src/ui/composants/FaceCarte.tsx`, `TuilesJoueurs.tsx`, `DetailResultat.tsx`
- `src/i18n/fr.json`, `src/i18n/en.json` ; spec F-007, ADR 002, `docs/CONTEXT.md`

## Exigences de test
- Unitaire : placement avec cumul (aléatoire simulé), accesseurs, révélation partielle, ordre
  vengeance → lié, lié Vengeur emporté, préparation (case, levée de la limite, mémorisation),
  gardes, résultat, rejouer.
- Écran : case, carte à deux rôles, élimination à deux rôles.
- e2e : partie à 3 joueurs avec les quatre rôles cumulés, jusqu'à la fin.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour (F-007, ADR 002, CONTEXT, règles dans l'app)
- [x] Backlog : F-012 consigné dans `docs/done.md`

## Statut
✅ Done (2026-12-07) - branche `feat/f-011-cupidon`. Revue (`/review`) non passée.
Écart : le cas « deux liés ciblés » de la première version était impossible (un seul Cupidon par
partie) ; remplacé par le Vengeur lié qui cible un tiers, puis son propre lié.
