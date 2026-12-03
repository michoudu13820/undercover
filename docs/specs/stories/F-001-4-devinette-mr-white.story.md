# F-001-4 - Devinette de Mr. White

## Contexte
Quatrième tranche de F-001 (`docs/specs/details/METIER/F-001-partie-complete.spec.md`, Req-7 et
la branche Mr. White de Req-6 / Req-8) : un Mr. White éliminé tente de deviner le mot des Civils ;
juste, il gagne seul. Prérequis : F-001-3.

## Story
En tant que joueur Mr. White éliminé, je veux saisir le mot des Civils que je crois avoir deviné,
afin de gagner seul si j'ai raison.

## Critères d'acceptation

Given un joueur vient d'être éliminé et son rôle Mr. White est révélé
Then  la partie passe à la devinette de Mr. White
[F-001.Req-6 - « si c'est un Mr. White → devinette (Req-7) »]

Given le mot des Civils est "éléphant" et Bruno, Mr. White, vient d'être éliminé
When  Bruno saisit " ELEPHANT "
Then  Mr. White gagne seul et la partie est terminée
[F-001.Req-7 - comparaison sans casse, accents ni espaces de début/fin ; scénario « Mr. White devine juste » (points : F-001-5)]

Given le mot des Civils est "éléphant"
When  Mr. White saisit "ÉLÉPHANT", puis (autre partie) "elephant"
Then  la réponse est juste
[F-001.Req-7 - cas limite]

Given le mot des Civils est "éléphant" et Bruno, Mr. White, vient d'être éliminé
When  Bruno saisit "éléphants"
Then  le mot des Civils n'est pas révélé et la victoire est testée (Req-8)
[F-001.Req-7 - scénario « Mr. White se trompe »]

When  Mr. White valide une saisie vide
Then  la saisie est refusée avec un message et il peut recommencer
[F-001.Req-7 - scénario « Devinette vide »]

When  Mr. White valide une saisie de plus de 30 caractères après normalisation
Then  la saisie est refusée avec un message et il peut recommencer
[F-001.Req-7 - borne 1 à 30 caractères]

Given le mot des Civils est "pomme de terre"
When  Mr. White saisit "  Pomme   de  TERRE "
Then  la réponse est juste (espaces de début/fin retirés et espaces internes multiples réduits à un, avant bornes et comparaison)
[F-001.Req-7 ; normalisation : décision utilisateur du 2026-12-02]

Given Mr. White est le dernier infiltré en vie et vient d'être éliminé
When  sa devinette est fausse
Then  les Civils gagnent
[F-001.Req-8 - scénario « Dernier infiltré Mr. White qui rate sa devinette »]

Given l'écran de devinette de Mr. White
When  je choisis "Abandonner" et confirme (ou réponds NON)
Then  la partie est effacée sans résultat et l'accueil s'affiche (ou la devinette continue à l'identique)
[F-001.Req-12 - abandon garanti dans l'état ajouté par cette story (décision utilisateur du 2026-12-02)]

## Notes d'architecture
- Machine à états (spec F-001 « Workflow ») : `Elimination → DevinetteMrWhite` (éliminé = Mr. White) ;
  `DevinetteMrWhite → Terminee` (réponse juste, victoire « Mr. White ») ; `DevinetteMrWhite →
  TestVictoire` (réponse fausse). Transition pure, persistée avant rendu (F-001-2).
- `partie/domain/` : comparaison de la devinette - normalisation Unicode NFD + retrait des
  diacritiques, casse ignorée, espaces de début/fin retirés et espaces internes multiples réduits à
  un (Notes de la spec, décision du 2026-12-02) ; borne 1-30 après normalisation.
- Victoire « Mr. White » : l'état `Terminee` retient l'`id` du Mr. White gagnant, repris dans le
  `ResultatDePartie` comme `gagnantMrWhiteId` (F-001-5).
- `abandonner` accepté dans l'état `DevinetteMrWhite` (cas d'usage livré par F-001-2).
- `partie/application/` : `deviner (Mr. White)` (ARCHITECTURE.md).
- UI : écran de saisie, formulaire `noValidate`, message d'erreur i18n ; la réponse fausse ne
  révèle pas le mot des Civils à ce moment (il apparaît sur l'écran de fin, Req-8).

## Fichiers probablement concernés
- `src/partie/domain/devinette.ts` - normalisation, bornes, comparaison
- `src/partie/domain/machineEtats.ts` - état `DevinetteMrWhite` et transitions
- `src/partie/domain/victoire.ts` - camp « Mr. White »
- `src/partie/application/deviner.ts` - cas d'usage
- `src/ui/ecrans/DevinetteMrWhite.tsx` - écran
- `src/ui/ecrans/Fin.tsx` - affichage de la victoire de Mr. White
- `src/i18n/fr.json`, `src/i18n/en.json` - libellés et messages

## Exigences de test
- Cas nominal : " ELEPHANT " juste → `Terminee` (Mr. White) ; « éléphants » faux → test de victoire.
- Cas d'erreur : saisie vide, > 30 caractères → refusée, nouvelle saisie possible.
- Cas limite : « ÉLÉPHANT », « elephant », « Pomme   de  TERRE » justes ; abandon depuis la devinette ; dernier infiltré Mr. White qui rate → Civils ;
  Mr. White qui rate alors qu'il reste un Undercover et ≥ 2 Civils → nouveau tour.
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (cas nominal + erreur)
- [x] Tests passent (`/test`) : 299 Vitest, 8 Playwright (Chromium, WebKit)
- [x] Revue passée (`/review`) : `docs/audits/2026-12-03-review-f001-4.md`
- [x] Documentation mise à jour si applicable (`/docs-update`) : cases de la spec cochées

## Lacunes signalées
aucune

## Statut
✅ Livrée le 2026-12-03. Écarts aux « Fichiers probablement concernés » : comparaison et
bornes dans `src/partie/domain/devinette.ts` (réutilise `normaliserNom` / `cleDeComparaison` de
`nomDeJoueur.ts`) ; état `devinette` et `terminee` (`vainqueur: 'mrWhite'`, `gagnantId`) dans
`src/partie/domain/partie.ts`, test de victoire commun (`testerVictoire`) ; pas de cas d'usage
`deviner` dédié, `appliquerAction` suffit.
