---
item: F-001
branche: main
sha: bb80a2b
date: 2026-12-03
---

## Item en cours
F-001 - Jouer une partie complète d'Undercover sur un téléphone partagé (spec
`docs/specs/details/METIER/F-001-partie-complete.spec.md`).

## Étape du parcours
Implémentation 5/6 : F-001-1 à F-001-5 livrées et committées (dernière : points et enregistrement
du résultat dans l'historique). F-001-5 en attente de validation. Prochaine story : F-001-6
(reprise et abandon) - `docs/specs/stories/F-001-6-reprise-abandon.story.md`.

## Décisions prises
- Les stories s'enchaînent dans l'ordre avec un arrêt après chacune pour validation - choix utilisateur.
- Linter oxlint (posé par create-vite) au lieu d'ESLint ; `@types/node` accepté - choix utilisateur.
- `src/ui/composants/Confirmation.tsx` = modale de référence des confirmations ; `BoutonAbandonner`
  la réutilise. Chaque état ajouté (vote, devinette) doit afficher « Abandonner » (Req-12).
- Machine à états : `src/partie/domain/partie.ts` (`EtatPartie`, `transition`, `aLaReprise`) ;
  F-001-3 y ajoute ses états et étend la garde `estEtat` de
  `src/partie/infrastructure/depotPartieEnCours.ts`.
- Flux : action → `appliquerAction` (transition pure, refus journalisé `partie.transition`,
  corrélation = id de partie) → enregistrement → rendu (`src/ui/App.tsx`, `agir`).
- Identifiant de partie tiré par le port `Aleatoire` (`crypto.randomUUID` indisponible en HTTP sur
  le réseau local, `npm run dev -- --host`).
- États persistés : distribution, discussion (`premier`), vote (`tirage` d'égalité enregistré),
  elimination, terminee (`vainqueur`). Règles dans `src/partie/domain/regles.ts`. F-001-4 insère
  la devinette (fait : état `devinette`, `terminee` avec `vainqueur: 'mrWhite'` et `gagnantId`).
- Fin de partie (F-001-5) : `ecranDePartie` (`src/ui/App.tsx`) transforme une partie terminée en
  écran `fin` : `resultatDe` (`src/partie/domain/resultat.ts`) puis `enregistrerFin` (historique, puis
  partie en cours effacée). Résultat sans points, identifié par l'id de partie (jamais en double) ;
  barème `src/classement/domain/bareme.ts`. « Rejouer » relance directement (`pourRejouer` :
  mêmes joueurs, même répartition). Échec d'écriture : « Réessayer » ou « Continuer sans enregistrer » (confirmé).
- Double tap : un clic de `detail > 1` est ignoré sur les boutons qui changent d'écran au même
  emplacement (carte retournée, « Continuer », « Passer au vote »).
- Tests UI : démarrage commun `src/test/demarrerApp.tsx` (aléatoire 0.99 = rôles non mélangés,
  mot des Civils « zèbre ») ; tests e2e sans sélecteur CSS (`data-testid`, règle `validate_e2e_convention`).
- `docs/specs/critical-flows.md` : écrire « a ecrire (ID) » sans accents.

- Distribution révisée (utilisateur, 2026-12-03) : l'app mélange une carte face cachée par joueur
  et n'attribue aucun rôle ; chacun, dans l'ordre de la liste, touche une carte (sans
  confirmation), elle se retourne, la retoucher la recache grisée ; rôle = `roleDe(partie, id)`
  depuis `partie.cartes`. Req-13 : tuiles `src/ui/composants/TuilesJoueurs.tsx` pour revoir son mot
  avec confirmation, état d'interface seulement - F-001-3 doit les afficher aussi sur le vote.

## Fichiers touchés
- Tout est committé ; aucun fichier en attente.

## Tests rouges
- aucun (349 tests Vitest, 16 e2e Playwright verts ; couverture de référence 99 %).

## Prochaines étapes
1. Attendre la validation de F-001-5 par l'utilisateur.
2. Lire la story F-001-6 et l'implémenter en TDD.
3. Fin de story : lint, `npx vitest run --coverage`, `sh scripts/validate_coverage_convention.sh`,
   build, `npx playwright test`, scripts `validate_*_convention.sh`, `/review`, doc (story, spec,
   backlog), commit, arrêt pour validation.

## Questions ouvertes
- F-006 (icône d'espion) bloquée : `source-image/spy-icon.png` porte une trame en damier
  incrustée (aperçu de banque d'icônes) ; attendre une image propre et sa licence. Dossier non committé.
- IHM : cartes agrandies mobile first (retour utilisateur du 2026-12-03, `.cartes` 3 par rangée, tuiles 2, vote en cartes avec « Égalité » pleine largeur, pas de tuiles au vote) ;
  autres écrans (tuiles, vote, fin) à revoir dans le même esprit si l'utilisateur le demande.
- Permissions des commandes de la stack absentes de `.claude/settings.json` - à ajouter par l'utilisateur.
- Focus clavier perdu quand « Monter » amène un joueur en tête (bouton désactivé) - audit `/accessibility`.
- Prettier : plusieurs fichiers antérieurs à F-001-2 ne sont pas formatés (`preparation.ts`,
  `repartition.test.ts`…) - dette mineure, `npx prettier --write src e2e` à proposer.
- Masquage sur `visibilitychange` vérifié en jsdom et e2e desktop seulement, pas sur Safari iOS réel.
