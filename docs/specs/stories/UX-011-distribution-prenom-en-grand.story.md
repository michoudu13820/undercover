# UX-011 - Distribution : pop-up « Au tour de <prénom> » avant le choix de la carte

## Contexte
Demande utilisateur du 2026-12-07, précisée le même jour. Au moment de choisir sa carte, le joueur
concerné n'est désigné que dans une phrase : « Au tour de Alice : choisis une carte. »
(`distribution.consigne`, `src/ui/ecrans/Distribution.tsx:64`). Quand le téléphone passe de main
en main, le prénom doit se voir d'un coup d'œil.

Le choix de l'utilisateur : une pop-up qui affiche le prénom en grand, et que le joueur ferme d'un
appui avant de choisir sa carte.

L'ordre dans lequel les joueurs choisissent leur carte devient aléatoire (F-010) : la pop-up
affiche le joueur tiré, quel qu'il soit.

## Story
En tant que joueur qui reçoit le téléphone, je veux qu'une pop-up m'annonce en grand que c'est à
mon tour, afin de savoir immédiatement que le téléphone est pour moi avant de toucher une carte.

## Critères d'acceptation

Given la distribution commence et c'est le tour d'Alice
Then  une pop-up couvre l'écran et affiche « Alice » en grand (token `--font-size-4xl`), avec une
      ligne courte « C'est ton tour » et un bouton « C'est moi »
And   les cartes derrière ne sont pas utilisables (voile, focus gardé dans la pop-up)

When  Alice touche « C'est moi »
Then  la pop-up se ferme et l'écran de choix des cartes s'affiche, consigne « Choisis une carte »

Given Alice a masqué sa carte et touché « Joueur suivant »
When  c'est le tour de Bruno
Then  la pop-up s'affiche à nouveau, avec « Bruno » en grand

Given la pop-up d'Alice est affichée
When  l'app est rechargée
Then  la pop-up d'Alice s'affiche à nouveau. Aucun mot n'est visible avant « C'est moi »

Given Alice a fermé la pop-up sans avoir encore choisi de carte
When  l'app est rechargée
Then  la pop-up d'Alice s'affiche à nouveau (choix le plus sûr : on reconfirme le joueur)

Given un prénom de 20 caractères (maximum) sur un écran de 360 px
Then  il tient dans la pop-up sans défilement horizontal : retour à la ligne, jamais tronqué

Given la pop-up est ouverte
When  on appuie sur Échap ou sur le bouton retour d'Android
Then  la pop-up reste ouverte : seul « C'est moi » la ferme (pas de fermeture par erreur)

Given un lecteur d'écran
Then  la pop-up est une boîte de dialogue modale, nommée par le prénom ; le focus va sur
      « C'est moi » à l'ouverture

Given `prefers-reduced-motion`
Then  la pop-up apparaît sans animation

Given les thèmes clair et sombre, en FR et en EN
Then  le prénom est lisible (contraste AA) et les textes sont traduits (« Your turn », « It's me »)

## Notes d'architecture
- Réutiliser la base visuelle de `Confirmation` (voile `--z-voile`, couche `--z-modale`), mais
  avec un seul bouton.
- Ajouter à l'état `distribution` un indicateur persisté, par exemple `annonce: boolean`, vrai à
  chaque nouveau joueur et remis à faux par une action `confirmerJoueur`. Le reste de l'état ne
  change pas.

## Fichiers probablement concernés
- `src/partie/domain/partie.ts`, `src/partie/infrastructure/depotPartieEnCours.ts`
- `src/ui/ecrans/Distribution.tsx`, nouveau composant par exemple `AnnonceJoueur.tsx`
- `src/styles/app.css`
- `src/i18n/fr.json`, `src/i18n/en.json`
- `e2e/distribution.spec.ts`, `e2e/ergonomie.spec.ts`

## Exigences de test
- Unitaire : la pop-up s'affiche à chaque nouveau joueur ; « C'est moi » la ferme ; Échap ne la
  ferme pas ; état persisté au rechargement.
- e2e : flux de distribution complet avec la pop-up ; prénom de 20 caractères à 360×640 ;
  contraste dans les deux thèmes. Mettre à jour les e2e existants qui distribuent les cartes.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour (F-001 Req-3 / Req-4, flux critique « distribution »)
- [x] Backlog : UX-011 retiré et consigné dans `docs/done.md`

## Statut
✅ Done (2026-12-07) - branche `feat/f-008-f-011-regles-et-distribution`. Revue (`/review`) non passée.
Écarts : la pop-up est un état d’interface, pas un indicateur enregistré dans la partie (le comportement au rechargement est le même : elle se rouvre) ; la consigne sous la pop-up garde le prénom (« Au tour de <prénom> : choisis une carte »).
