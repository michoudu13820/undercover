# F-007-2 - Le Justicier tranche les égalités

## Contexte
Deuxième tranche de F-007 (`docs/specs/details/METIER/F-007-roles-speciaux.spec.md`, Req-6, et
Req-4, Req-10, Req-11 pour le Justicier) : en cas d'égalité au vote, le Justicier en vie choisit
l'éliminé parmi les ex aequo au lieu du tirage au sort (F-001 Req-6), et se révèle à ce moment.
Prérequis : F-007-1 ; réponses aux questions Q-9 à Q-11 de la spec.

## Story
En tant que joueur Justicier, je veux choisir l'éliminé quand le vote est à égalité, afin de
peser sur la partie au moment décisif, au prix de mon anonymat.

## Critères d'acceptation

Given l'option est activée
Then  la préparation propose aussi la case Justicier, cochée par défaut
[F-007.Req-1]

Given Alice, Justicier, est en vie et non révélée
When  je choisis "Égalité" et sélectionne Bruno et Chloé
Then  le bouton de validation propose "Le Justicier tranche"
When  je le touche
Then  l'app annonce "Alice est le Justicier et choisit l'éliminé" et présente une carte par ex aequo
When  Alice touche Chloé et la confirmation "Éliminer Chloé ?" reçoit OUI
Then  Chloé est éliminée, sans tirage au sort
[F-007.Req-6 - scénario « Le Justicier tranche une égalité »]

Given Alice a tranché
Then  "Justicier" reste affiché à côté d'Alice sur l'ordre de parole et le vote jusqu'à la fin
[F-007.Req-4 (Q-11)]

Given Alice, Justicier, est en vie
When  "Égalité" est choisie avec Alice et Bruno
Then  c'est Alice qui choisit, et elle peut se désigner
[F-007.Req-6 (Q-10)]

Given le Justicier a été éliminé (rôle révélé à l'élimination), ou n'a pas été retenu
When  je choisis "Égalité" avec Bruno et Chloé
Then  l'éliminé est tiré au sort parmi eux, comme aujourd'hui
[F-007.Req-6 (Q-9) ; F-001 Req-6]

Given Alice a choisi Chloé
When  je réponds NON à "Éliminer Chloé ?" (ou Échap)
Then  l'écran de vote s'affiche, personne n'est éliminé, Alice reste révélée
[F-007.Req-6, Req-4]

When  je choisis "Égalité" et ne sélectionne qu'Alice
Then  la validation est impossible avec la raison "Sélectionnez au moins 2 joueurs"
[F-007.Req-6 - cas limite, inchangé]

Given l'éliminé choisi par le Justicier est Mr. White
Then  la devinette suit (F-001 Req-7)
[F-007.Req-6 - cas limite]

Given l'écran du choix du Justicier
When  l'app est rechargée
Then  le même écran s'affiche avec les mêmes ex aequo, sans tirage
When  je choisis "Abandonner" et confirme
Then  la partie est effacée sans résultat et l'accueil s'affiche
[F-007.Req-10]

Given la langue FR, puis EN
When  j'ouvre "Règles du jeu"
Then  la section "Le Justicier" ("The Judge") s'affiche après celle du Fantôme, et le texte du vote mentionne le Justicier
[F-007.Req-11]

## Notes d'architecture
- État `vote` : attente du choix du Justicier (ex aequo retenus), persistée comme le tirage
  d'aujourd'hui ; transition `tirerEgalite` dirigée vers le tirage ou le choix selon que le
  Justicier est en vie.
- Révélation du Justicier gardée dans la partie (rôles spéciaux révélés) pour l'affichage suivant.
- Le choix refuse un joueur hors des ex aequo retenus (transition refusée et journalisée).

## Fichiers probablement concernés
- `src/partie/domain/partie.ts` - état `vote`, transitions
- `src/partie/domain/regles.ts` - Justicier en vie
- `src/ui/ecrans/Vote.tsx`, `Discussion.tsx`
- `src/ui/ecrans/Regles.tsx` - section `justicier`
- `src/i18n/fr.json`, `src/i18n/en.json` - dont `regles.vote.texte`

## Exigences de test
- Cas nominal : Justicier en vie qui tranche ; révélé ensuite.
- Cas d'erreur : NON → vote ; < 2 ex aequo ; choix hors ex aequo refusé.
- Cas limite : Justicier concerné ; Justicier éliminé → tirage ; rechargement ; abandon.
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code ; cas nominal + erreur)
- [x] Tests passent (`/test`), e2e verts (Chromium, WebKit)
- [ ] Revue passée (`/review`)
- [x] Documentation mise à jour (`/docs-update`) : cases de la spec F-007 cochées
- [x] Backlog : F-007-2 retiré et consigné dans `docs/done.md`

## Lacunes signalées
Questions ouvertes Q-9 à Q-11 de la spec à confirmer avant le code.

## Statut
✅ Done (2026-12-04) - livrée avec les deux autres tranches de F-007. Revue (`/review`)
non passée.
