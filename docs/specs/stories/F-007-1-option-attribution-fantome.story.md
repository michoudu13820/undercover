# F-007-1 - Option au lancement, attribution secrète et Fantôme

## Contexte
Première tranche de F-007 (`docs/specs/details/METIER/F-007-roles-speciaux.spec.md`, Req-1 à
Req-5, Req-8 à Req-11 pour le Fantôme) : le groupe active les rôles spéciaux au lancement, chaque
rôle retenu est posé sur une carte et découvert avec le mot, révélé à l'élimination, consigné dans
le résultat. Le Fantôme, dont le pouvoir est une règle orale que l'app rappelle, rend la tranche
jouable de bout en bout. Le Justicier et le Vengeur arrivent avec F-007-2 et F-007-3 : d'ici là,
la préparation ne propose que les rôles livrés. Prérequis : F-001, F-003, NF-004, NF-005 (livrés) ;
réponses aux questions ouvertes Q-1 à Q-5, Q-12 à Q-16 de la spec.

## Story
En tant que groupe de joueurs, je veux choisir au lancement d'ajouter des rôles spéciaux, que
chacun découvre en secret avec son mot, afin de varier les parties sans révéler qui a quel rôle.

## Critères d'acceptation

Given j'ouvre la préparation
Then  l'interrupteur "Ajouter des rôles spéciaux" est désactivé
And   une partie lancée ainsi se joue exactement selon F-001, sans aucune mention de rôle spécial
[F-007.Req-1 - option désactivée par défaut (Q-1)]

Given 5 joueurs
When  j'active "Ajouter des rôles spéciaux"
Then  la case Fantôme est cochée, avec sa ligne d'explication
When  je décoche le Fantôme
Then  "Lancer" est désactivé avec la raison "Choisis au moins un rôle spécial"
[F-007.Req-1 - choix des rôles ; seuls les rôles livrés sont proposés]

Given j'ai activé l'option puis touche "Retour"
Then  la question "Quitter sans lancer ?" est posée
[F-007.Req-1 - l'option compte comme une modification]

Given le Fantôme est coché
When  je lance la partie
Then  exactement une carte porte le Fantôme, tirée au hasard (port `Aleatoire`), quel que soit son camp
[F-007.Req-2 - 1 exemplaire, tout camp (Q-2, Q-5)]

Given 3 joueurs et le Fantôme coché
Then  le lancement est accepté
[F-007.Req-1 - aucun minimum en plus de RG-1 (Q-4)]

Given c'est le tour d'Alice et une carte porte Civil et Fantôme, mot "chat"
When  Alice touche cette carte
Then  la carte affiche "chat" et "Rôle spécial : Fantôme"
[F-007.Req-3 - découverte avec le mot]

When  Bruno retourne une carte sans rôle spécial, option activée
Then  la carte affiche son mot et "Aucun rôle spécial"
[F-007.Req-3]

Given la carte d'Alice, Fantôme, est retournée
When  Alice la recache, ou l'app passe en arrière-plan, ou elle est rechargée
Then  "Fantôme" n'est présent ni à l'écran ni dans le DOM
[F-007.Req-3 - TM-01, TM-02]

Given Alice est Fantôme
When  Alice touche sa tuile pendant le tour de parole et confirme son identité par OUI
Then  la tuile affiche son mot et "Rôle spécial : Fantôme" ; aucune autre tuile ni l'ordre de parole n'en affiche
[F-007.Req-3 - revoir son mot (F-001 Req-13)]

Given Bruno est Undercover et Fantôme
When  Bruno est éliminé
Then  l'écran d'élimination affiche "Undercover" et "Rôle spécial : Fantôme"
And   l'ordre de parole des tours suivants affiche "Fantôme" à côté de Bruno, parmi les éliminés
[F-007.Req-4 - révélation à l'élimination (Q-12)]

When  David, Civil sans rôle spécial, est éliminé
Then  l'écran d'élimination n'affiche aucune mention de rôle spécial
[F-007.Req-4]

Given Bruno, Fantôme, est éliminé
When  le vote suivant s'affiche
Then  "Votent aussi : Bruno (Fantôme)" est affiché, et Bruno n'est ni désignable ni dans l'ordre de parole
[F-007.Req-5 (Q-13)]

Given 2 Civils et 1 Undercover en vie, l'Undercover Bruno (Fantôme) éliminé
When  un Civil est éliminé
Then  les Infiltrés gagnent et Bruno marque 0 point
[F-007.Req-8 - Fantôme hors victoire, barème inchangé (Q-14)]

Given une partie avec rôles spéciaux se termine
Then  l'écran de fin et le détail de l'historique affichent le rôle spécial de chaque joueur qui en avait un
And   le classement est inchangé
[F-007.Req-9]

Given un historique ou une partie en cours enregistrés avant F-007
Then  ils s'affichent et se reprennent comme avant, sans rôle spécial
[F-007.Req-9, Req-10 - compatibilité]

Given une partie terminée lancée avec le Fantôme
When  je touche "Rejouer avec les mêmes joueurs"
Then  la nouvelle partie compte un Fantôme, sur une carte à nouveau tirée au hasard
[F-007.Req-9 (Q-15)]

Given un fichier de sauvegarde dont un joueur a un rôle spécial inconnu
When  je l'importe
Then  l'import est refusé et rien n'est écrit ; un fichier avec un Fantôme est importé
[F-007.Req-9 - garde NF-005]

Given la langue FR, puis EN
When  j'ouvre "Règles du jeu"
Then  les sections "Rôles spéciaux (en option)" et "Le Fantôme" ("Special roles (optional)", "The Ghost") s'affichent après Mr. White et avant les points
[F-007.Req-11 - textes de la spec, parité des catalogues]

## Notes d'architecture
- Arbitrage `/architect` avant le code (spec F-007, Notes « Pour l'architecte ») : stockage de la
  partie en cours (champ facultatif lu avec tolérance, ou `schemaVersion` + migration) et
  extension du contrat `ResultatDePartie`.
- `partie/domain/` : `RoleSpecial` distinct de `Role` (le camp) ; `Carte.roleSpecial` ; placement
  dans `attribution.ts` après le mélange des camps, Vengeur posé en premier hors Mr. White (prévu
  pour F-007-3) ; configuration du lancement étendue de `rolesSpeciaux`.
- Le rôle spécial suit la même règle que le mot : rendu seulement à l'état retourné, jamais
  persisté côté UI.
- `historique/domain/` : `joueurs[].roleSpecial?` facultatif ; garde `estHistorique` et import
  NF-005 refusent une valeur hors liste.
- `pourRejouer` reprend les rôles spéciaux présents dans le résultat.

## Fichiers probablement concernés
- `src/partie/domain/joueur.ts`, `attribution.ts`, `repartition.ts`, `preparation.ts`, `resultat.ts`
- `src/historique/domain/resultatDePartie.ts` - contrat et garde
- `src/ui/ecrans/Preparation.tsx`, `Distribution.tsx`, `Discussion.tsx`, `Vote.tsx`, `Elimination.tsx`, `Fin.tsx`
- `src/ui/composants/TuilesJoueurs.tsx`, `src/ui/composants/DetailResultat.tsx`
- `src/ui/ecrans/Regles.tsx` - sections `rolesSpeciaux`, `fantome`
- `src/i18n/fr.json`, `src/i18n/en.json`

## Exigences de test
- Cas nominal : option activée, Fantôme posé sur une seule carte, découvert, révélé à
  l'élimination, rappelé au vote, affiché en fin et dans l'historique, repris par « Rejouer ».
- Cas d'erreur : aucune case cochée → lancement refusé ; rôle spécial inconnu → stockage mis de
  côté, import refusé.
- Cas limite : 3 joueurs ; option désactivée = F-001 à l'identique ; rôle spécial absent du DOM
  après masquage et rechargement ; données d'avant F-007.
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code ; cas nominal + erreur)
- [x] Tests passent (`/test`), e2e verts (Chromium, WebKit)
- [ ] Revue passée (`/review`)
- [x] Documentation mise à jour (`/docs-update`) : cases de la spec F-007 cochées, `docs/CONTEXT.md`
- [x] Backlog : F-007-1 retiré et consigné dans `docs/done.md`

## Lacunes signalées
Questions ouvertes Q-1 à Q-5 et Q-12 à Q-16 de la spec à confirmer avant le code.

## Statut
✅ Done (2026-12-04) - livrée avec les deux autres tranches de F-007. Revue (`/review`)
non passée.
