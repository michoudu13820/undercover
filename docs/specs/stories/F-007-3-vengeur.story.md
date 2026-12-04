# F-007-3 - Le Vengeur élimine un joueur à son élimination

## Contexte
Troisième tranche de F-007 (`docs/specs/details/METIER/F-007-roles-speciaux.spec.md`, Req-7,
Req-8, et Req-2, Req-9 à Req-11 pour le Vengeur) : une fois éliminé, le Vengeur, jamais Mr. White,
peut éliminer un joueur en vie avant le test de victoire. Prérequis : F-007-1 ; réponses aux
questions Q-5 à Q-8 de la spec.

## Story
En tant que joueur Vengeur, je veux pouvoir éliminer un joueur de mon choix quand je suis éliminé,
afin d'emporter un adversaire avec moi.

## Critères d'acceptation

Given l'option est activée
Then  la préparation propose aussi la case Vengeur, cochée par défaut
[F-007.Req-1]

Given 5 joueurs dont 1 Mr. White et le Vengeur coché
When  la partie est lancée, pour toute valeur de l'aléatoire
Then  la carte Mr. White ne porte pas le Vengeur
[F-007.Req-2 (Q-5)]

Given David, Civil et Vengeur, vient d'être éliminé par le vote
When  je touche "Continuer" sur l'écran d'élimination ("Rôle spécial : Vengeur")
Then  l'écran annonce "David, le Vengeur, peut éliminer un joueur" avec une carte par joueur en vie
When  David touche Emma et la confirmation "Éliminer Emma ?" reçoit OUI
Then  Emma est éliminée au même tour, marquée "éliminée par le Vengeur", et son écran d'élimination révèle son camp et son éventuel rôle spécial
[F-007.Req-7 - scénario « Le Vengeur élimine un joueur »]

Given David a touché Emma
When  je réponds NON (ou Échap)
Then  l'écran de vengeance s'affiche à nouveau, personne n'est éliminé
[F-007.Req-7]

Given l'écran de vengeance
When  je touche "Ne pas se venger" et confirme "Renoncer à la vengeance ?" par OUI
Then  personne d'autre n'est éliminé et la victoire est testée
[F-007.Req-7 (Q-7)]

Given 2 Civils dont David (Vengeur) et 1 Undercover, Chloé, sont en vie
When  David est éliminé par le vote
Then  la vengeance a lieu avant le test de victoire
When  David élimine Chloé
Then  les Civils gagnent
[F-007.Req-7, Req-8 (Q-8)]

Given le Vengeur élimine Bruno, Mr. White, et le mot des Civils est "chat"
When  Bruno saisit "chat"
Then  Mr. White gagne seul
[F-007.Req-7 (Q-6)]

Given le Vengeur élimine le Fantôme
Then  le Fantôme est rappelé dès le vote suivant ("Votent aussi")
[F-007.Req-5, Req-7]

Given le Justicier (F-007-2) désigne le Vengeur lors d'une égalité
Then  la vengeance suit l'élimination
[F-007.Req-6 - cas limite ; si F-007-2 est livrée]

Given une partie avec vengeance se termine
Then  l'écran de fin et le détail de l'historique marquent la cible "éliminée par le Vengeur"
[F-007.Req-9 (Q-15)]

Given l'écran de vengeance
When  l'app est rechargée
Then  l'écran de vengeance du même Vengeur s'affiche, sans élimination supplémentaire
When  je choisis "Abandonner" et confirme
Then  la partie est effacée sans résultat et l'accueil s'affiche
[F-007.Req-10]

Given la langue FR, puis EN
When  j'ouvre "Règles du jeu"
Then  la section "Le Vengeur" ("The Avenger") s'affiche entre le Fantôme et le Justicier
[F-007.Req-11]

## Notes d'architecture
- Nouvel état `vengeance { vengeurId }`, entré par `continuer` depuis l'élimination d'un Vengeur
  dont la vengeance n'a pas encore eu lieu ; sorties : élimination de la cible (`parVengeur`) ou
  test de victoire (renoncement).
- Le test de victoire n'est calculé qu'en sortie de l'enchaînement (Req-8) ; l'élimination de la
  cible ne relance pas de vengeance (1 seul Vengeur).
- `ResultatDePartie.eliminations[].parVengeur?` facultatif, garde et import étendus.
- Cible hors des joueurs en vie : transition refusée et journalisée.

## Fichiers probablement concernés
- `src/partie/domain/partie.ts` - état `vengeance`, transitions, éliminations
- `src/partie/domain/attribution.ts` - Vengeur hors Mr. White (si non fait en F-007-1)
- `src/partie/domain/resultat.ts`, `src/historique/domain/resultatDePartie.ts`
- `src/ui/ecrans/Vengeance.tsx` (nouveau), `Elimination.tsx`, `src/ui/App.tsx`
- `src/ui/composants/DetailResultat.tsx`
- `src/ui/ecrans/Regles.tsx` - section `vengeur`
- `src/i18n/fr.json`, `src/i18n/en.json`

## Exigences de test
- Cas nominal : vengeance confirmée ; renoncement ; vengeance qui fait gagner les Civils.
- Cas d'erreur : NON → choix ; cible éliminée refusée.
- Cas limite : cible Mr. White (devinette juste et fausse) ; cible Fantôme ; Vengeur jamais
  Mr. White (aléatoire simulé) ; rechargement ; abandon.
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code ; cas nominal + erreur)
- [x] Tests passent (`/test`), e2e verts (Chromium, WebKit) : flux « Partie avec rôles spéciaux » de `docs/specs/critical-flows.md`
- [ ] Revue passée (`/review`)
- [x] Documentation mise à jour (`/docs-update`) : cases de la spec F-007 cochées, F-001 cite F-007, ADR 002
- [x] Backlog : F-007-3 retiré et consigné dans `docs/done.md`

## Lacunes signalées
Questions ouvertes Q-5 à Q-8 de la spec à confirmer avant le code.

## Statut
✅ Done (2026-12-04) - livrée avec les deux autres tranches de F-007. Revue (`/review`)
non passée.
