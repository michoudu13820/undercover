# F-001-5 - Points et enregistrement du résultat

## Contexte
Cinquième tranche de F-001 (`docs/specs/details/METIER/F-001-partie-complete.spec.md`, Req-9 et
Req-10) : à la fin de la partie, l'app enregistre le résultat dans l'historique local (200 parties
au plus), efface la partie en cours et affiche les points de chaque joueur, calculés par le barème
pur du contexte `classement` (les points ne sont pas stockés). Prérequis : F-001-3, F-001-4.

## Story
En tant que groupe de joueurs, je veux voir les points gagnés par chacun et que le résultat soit
conservé, afin de suivre nos scores d'une partie à l'autre.

## Critères d'acceptation

Given le dernier infiltré en vie est l'Undercover Chloé
When  Chloé est éliminée
Then  les Civils gagnent et chaque Civil, éliminé ou non, gagne 2 points
[F-001.Req-9 - barème Civils ; scénario « Victoire des Civils »]

Given 2 Civils, 1 Undercover et 1 Mr. White sont en vie
When  un Civil est éliminé
Then  les Infiltrés gagnent
And   chaque Undercover en vie gagne 10 points, chaque Mr. White en vie 6 points, et les infiltrés éliminés 0
[F-001.Req-9 - scénario « Victoire des Infiltrés »]

Given une victoire des Infiltrés où un Undercover a été éliminé au tour 1
Then  cet Undercover marque 0
[F-001.Req-9 - cas limite]

Given le mot des Civils est "éléphant" et Bruno, Mr. White, vient d'être éliminé
When  Bruno saisit " ELEPHANT "
Then  Bruno gagne 6 points et personne d'autre n'en gagne
[F-001.Req-9 - victoire de Mr. White ; scénario « Mr. White devine juste »]

Given une partie terminée
Then  chaque joueur du camp perdant a 0 point, et l'écran de fin affiche les points gagnés par
      joueur, calculés à l'affichage par le barème à partir du résultat
[F-001.Req-9 - camp perdant ; F-001.Req-8 - écran de fin ; points non stockés (décision utilisateur du 2026-12-02)]

When  une partie se termine
Then  un résultat est ajouté à l'historique avec : date (ISO 8601 UTC, port `Horloge`), joueurs
      (nom, rôle, éliminé au tour N ou survivant), paire et mots (des Civils, des Undercover),
      camp gagnant, éliminations par tour, et `gagnantMrWhiteId` en cas de victoire de Mr. White
And   le résultat ne contient pas de points
And   il n'y a plus de partie en cours
[F-001.Req-10 - scénario « Enregistrer le résultat » ; contenu du résultat : décision utilisateur du 2026-12-02]

Given l'historique contient 200 parties
When  une partie se termine
Then  la plus ancienne est supprimée et l'historique contient toujours 200 parties, dont la nouvelle
[F-001.Req-10 - scénario « Historique plein » ; TM-12]

Given l'écriture dans le stockage échoue pour quota dépassé
When  une partie se termine
Then  un message actionnable propose de réessayer, l'écran de fin reste affiché et le résultat reste en mémoire
When  je réessaie et l'écriture réussit
Then  le résultat est enregistré et la partie en cours effacée
[F-001.Req-10 - scénario « Quota de stockage dépassé » ; TM-12]

Given l'écran de fin, résultat enregistré
When  je touche « Rejouer avec les mêmes joueurs »
Then  l'écran de préparation s'affiche, prérempli par la liste de la partie terminée
[décision utilisateur du 2026-12-02 (actions de fin de partie) ; F-001.Req-1 (liste mémorisée au lancement)]

Given l'écran de fin, résultat enregistré
When  je touche « Accueil »
Then  l'accueil s'affiche, sans partie en cours
[décision utilisateur du 2026-12-02 (actions de fin de partie)]

## Notes d'architecture
- Barème : fonction **pure** de `classement/domain/` (« Bareme de points, calcul des points d'un
  ResultatDePartie », ARCHITECTURE.md), **exposée par `src/classement/index.ts`** ; appelée à
  l'affichage (écran de fin ici, classement en F-004). ADR 001 fixe les valeurs (2 / 10 / 6 / 6 / 0).
  Points jamais stockés : barème modifiable sans migration, classement dérivé de l'historique.
- `ResultatDePartie` : contrat publié par `partie` vers `historique`, exposé par un `index.ts`
  public : `date` (ISO 8601 UTC), `joueurs` (nom, rôle, éliminé au tour N | survivant), `paire`,
  mots, `campGagnant`, `eliminations`, `gagnantMrWhiteId?`. `historique/domain/` (type, limite de
  200), `historique/application/` (`enregistrerResultat`), `historique/infrastructure/`
  (`DepotHistorique`, clé `undercover:historique`, stockage versionné NF-001, gardes TS manuelles,
  échec d'écriture typé en cas de `QuotaExceededError`).
- Flux (ARCHITECTURE.md « Fin ») : `ResultatDePartie` → `enregistrerResultat` → partie en cours
  effacée (`DepotPartieEnCours`). Machine : `Terminee → [*]` une fois le résultat enregistré ;
  « Abandonner » n'est pas proposé en `Terminee`.
- Message d'erreur actionnable : action échouée + cause utile + prochaine étape (design-system) ;
  trace par le port `Journal` (opération, objet, cause, corrélation = `id` de la partie).

## Fichiers probablement concernés
- `src/classement/domain/bareme.ts` - calcul pur des points d'un résultat
- `src/classement/index.ts` - expose le barème
- `src/historique/domain/resultatDePartie.ts` - type, garde TS, limite de 200
- `src/historique/application/enregistrerResultat.ts` - ajout, éviction de la plus ancienne
- `src/historique/infrastructure/depotHistorique.ts` - `undercover:historique`
- `src/historique/index.ts` - contrat `ResultatDePartie`
- `src/partie/domain/` - construction du `ResultatDePartie` à l'état `Terminee`
- `src/ui/ecrans/Fin.tsx` - points (barème à l'affichage), « Réessayer », « Rejouer avec les mêmes joueurs », « Accueil »
- `src/i18n/fr.json`, `src/i18n/en.json` - libellés et message de quota

## Exigences de test
- Cas nominal : barème des 3 victoires (Civils, Infiltrés, Mr. White) ; résultat complet ajouté,
  sans points ; partie en cours effacée ; Rejouer → préparation préremplie ; Accueil.
- Cas d'erreur : `QuotaExceededError` → message actionnable, écran de fin conservé, résultat en
  mémoire, partie en cours **non** effacée ; nouvelle tentative réussie ; trace journalisée vérifiée.
- Cas limite : 201e partie (la plus ancienne disparaît) ; Undercover éliminé au tour 1 en victoire
  des Infiltrés → 0 ; Civils éliminés en victoire des Civils → 2 ; `gagnantMrWhiteId` présent
  seulement en victoire de Mr. White ; historique stocké corrompu → mis de côté, nouvel historique
  avec le seul résultat.

## Definition of Done
- [x] Code implémenté et testé (cas nominal + erreur)
- [x] Tests passent (`/test`) : 336 Vitest, 8 Playwright (Chromium, WebKit)
- [x] Revue passée (`/review`) : `docs/audits/2026-12-03-review-f001-5.md`
- [x] Documentation mise à jour si applicable (`/docs-update`) : cases de la spec cochées

## Lacunes signalées
aucune

## Statut
✅ Livrée le 2026-12-03. Écarts aux « Fichiers probablement concernés » : construction du résultat
dans `src/partie/domain/resultat.ts` (`resultatDe`, typé sur `PartieTerminee`) ; enchaînement
« enregistrer puis effacer la partie en cours » dans `src/partie/application/enregistrerFin.ts` ;
le résultat porte l'`id` de la partie (et chaque joueur son `id`) : un même résultat n'est jamais
ajouté deux fois (nouvelle tentative, réouverture d'une partie terminée non enregistrée). Tant
que le résultat n'est pas enregistré, l'écran de fin ne propose que « Réessayer ».
