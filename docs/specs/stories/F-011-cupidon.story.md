# F-011 - Rôle spécial Cupidon : deux joueurs liés par le destin

## Contexte
Demande utilisateur du 2026-12-07 : « ajoute le rôle Cupidon : il lie par le destin deux personnes
au hasard (un Civil et Mr. White, un Undercover et Mr. White, deux Undercover, deux Civils… pas de
limite sur les rôles). Si l'un des deux est éliminé, l'autre l'est aussi. »

Il s'ajoute aux rôles spéciaux de F-007 (Fantôme, Vengeur, Justicier ; ADR 002) : option au
lancement, rôle porté par la carte, découvert avec le mot, révélé à l'élimination.

Arbitrages de l'utilisateur, le 2026-12-07 :
- **Les liés le savent** : leur carte dit à qui ils sont liés. Les autres joueurs l'ignorent
  jusqu'à l'élimination.
- **Mr. White emporté par le lien** : il fait sa devinette, comme toute élimination de Mr. White.
  S'il trouve le mot, il gagne seul.
- **Un seul rôle spécial par joueur** (Q-3 de F-007, inchangée). Un lié n'est donc jamais
  Vengeur, Fantôme ni Justicier. Le cumul des rôles est une autre demande, inscrite au backlog
  (F-012), hors de cette story.
- **Victoire** : inchangée, chacun gagne avec son camp.
- **Pas assez de joueurs** : chaque rôle prend une carte, Cupidon en prend deux. Si les rôles
  cochés demandent plus de cartes qu'il n'y a de joueurs, « Lancer » est désactivé et la raison
  s'affiche.

## Story
En tant que groupe de joueurs, je veux que Cupidon lie deux joueurs au hasard, afin que
l'élimination de l'un entraîne celle de l'autre et change les calculs du vote.

## Critères d'acceptation

### Préparation
Given l'interrupteur « Ajouter des rôles spéciaux » activé
Then  la case « Cupidon » s'affiche, après Justicier, cochée comme les autres, avec l'aide
      « Lie deux joueurs : si l'un est éliminé, l'autre aussi. »

Given 4 joueurs et les quatre rôles cochés (5 cartes nécessaires)
Then  « Lancer » est désactivé, raison « Trop de rôles spéciaux pour si peu de joueurs : décoche-en un
When  je décoche Fantôme (4 cartes nécessaires)
Then  « Lancer » est actif

Given 3 joueurs, Cupidon seul coché
Then  « Lancer » est actif (2 cartes sur 3)

### Placement
Given Cupidon retenu
When  la partie est lancée
Then  exactement 2 cartes portent Cupidon, différentes, tirées au hasard parmi les cartes libres,
      quel que soit le camp (deux Civils, Civil et Mr. White, deux Undercover…)
And   aucune de ces cartes ne porte un autre rôle spécial
And   le Vengeur n'est toujours jamais sur une carte Mr. White

### Découverte
Given Alice retourne une carte Cupidon, et Bruno a déjà choisi l'autre carte Cupidon
Then  sa carte affiche « Rôle spécial : Cupidon » et « Ton destin est lié à Bruno : si l'un de vous
      est éliminé, l'autre l'est aussi. »

Given Alice retourne une carte Cupidon, et l'autre carte Cupidon n'est pas encore choisie
Then  sa carte affiche « Ton destin est lié à un joueur qui n'a pas encore choisi sa carte. Revois
      ta carte au tour de parole pour savoir qui. »

Given le tour de parole, Alice revoit sa carte (tuile, confirmation OUI)
Then  sa carte affiche « Ton destin est lié à Bruno… »

### Élimination liée
Given Alice et Bruno liés, Alice éliminée par le vote
When  on touche « Continuer » sur l'écran d'élimination d'Alice
Then  Bruno est éliminé au même tour, « éliminé par le destin » ; son écran d'élimination annonce
      « Son destin était lié à celui d'Alice. », son camp et « Rôle spécial : Cupidon »
And   un seul test de victoire suit, après l'élimination de Bruno

Given Alice et Bruno liés, Bruno Mr. White, Alice éliminée
Then  après l'élimination de Bruno par le destin, Bruno fait sa devinette ; juste, il gagne seul

Given Alice, Mr. White, liée à Bruno, éliminée par le vote
When  elle devine juste
Then  Mr. White gagne seul, Bruno n'est pas éliminé
When  elle se trompe
Then  Bruno est éliminé par le destin, puis la victoire est testée

Given le Vengeur élimine Alice, liée à Bruno
Then  Bruno est éliminé par le destin, puis la victoire est testée

Given Bruno, lié à Alice, est déjà éliminé
When  Alice est éliminée
Then  personne d'autre n'est éliminé

Given Alice éliminée au vote entraîne Bruno, et la partie continue
Then  le tour suivant s'ouvre au voisin de gauche d'Alice (F-009) : l'élimination par le destin
      ne compte pas, comme celle par le Vengeur

### Victoire, résultat, historique
Given les liés sont de camps différents
Then  la victoire reste celle du camp (RG-7), calculée sur les joueurs en vie

Given une partie avec Cupidon terminée
Then  l'écran de fin et le détail de l'historique montrent « Cupidon » à côté des deux liés, et
      « Éliminé par le destin » pour celui emporté par le lien
And   le classement ne change pas (aucun point pour un rôle spécial)
And   « Rejouer avec les mêmes joueurs » reprend Cupidon

Given un résultat ou une partie en cours d'avant F-011
Then  ils restent valides, sans Cupidon

Given une valeur inconnue dans le stockage ou un import (cause d'élimination, rôle)
Then  la garde la refuse, comme aujourd'hui

### Reprise
Given l'écran d'élimination de Bruno, emporté par le destin
When  l'app est rechargée
Then  le même écran s'affiche, sans élimination en plus

### Règles du jeu
Given les règles du jeu, en FR et en EN
Then  une section « Cupidon » / « Cupid » s'affiche après « Le Justicier » et avant « Les points »

## Notes d'architecture
- `RoleSpecial` gagne `'cupidon'` ; posé sur 2 cartes (seul rôle à 2 exemplaires). Le lié d'un
  joueur = le joueur de l'autre carte Cupidon (`lieDe`), null tant qu'elle n'est pas choisie.
- `Elimination` gagne `parDestin?: true`, comme `parVengeur` ; même champ dans le contrat
  `ResultatDePartie`, facultatif. Gardes du stockage, de l'historique et de l'import étendues.
- Après l'élimination de X (et la devinette ratée s'il est Mr. White) : lié en vie → élimination du
  lié par le destin ; sinon Vengeur → vengeance ; sinon test de victoire.
- Préparation : nombre de cartes à rôle spécial = rôles cochés + 1 si Cupidon ; raison
  `rolesSpeciauxTropNombreux` s'il dépasse le nombre de joueurs.

## Fichiers probablement concernés
- `src/partie/domain/roleSpecial.ts`, `partie.ts`, `preparation.ts`, `resultat.ts`
- `src/partie/infrastructure/depotPartieEnCours.ts`
- `src/historique/domain/resultatDePartie.ts`, `reglagesMemorises.ts`
- `src/ui/composants/FaceCarte.tsx`, `TuilesJoueurs.tsx`, `DetailResultat.tsx`
- `src/ui/ecrans/Elimination.tsx`, `Distribution.tsx`, `Preparation.tsx`, `Regles.tsx`
- `src/i18n/fr.json`, `src/i18n/en.json`
- spec F-007 (Req-1, Req-2, nouvelle Req-12), ADR 002, `docs/CONTEXT.md`

## Exigences de test
- Unitaire : placement (2 cartes, tous camps, sans cumul), lié, chaîne d'élimination (vote,
  Vengeur, Mr. White lié ou éliminé, lié déjà éliminé), voisin de gauche, préparation (raison),
  gardes, résultat, rejouer.
- Écran : carte (lié connu, inconnu), élimination par le destin, préparation, règles FR/EN.
- e2e : une partie avec Cupidon seul, où l'élimination d'un lié emporte l'autre.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour (F-007, ADR 002, CONTEXT, règles dans l'app)
- [x] Backlog : F-011 consigné dans `docs/done.md` ; F-012 (cumul des rôles) inscrit

## Statut
✅ Done (2026-12-07) - branche `feat/f-011-cupidon`. Revue (`/review`) non passée.
Écarts : la raison du refus ne cite pas le nombre de joueurs (les raisons de la préparation
n'ont pas de paramètre) ; l'annonce du lié emporté est « Son destin était lié à celui de <nom>. »,
sans accord en genre.
