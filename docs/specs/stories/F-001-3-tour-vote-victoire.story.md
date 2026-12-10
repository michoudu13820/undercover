# F-001-3 - Tour de parole, vote, élimination et victoire

## Contexte
Troisième tranche de F-001 (`docs/specs/details/METIER/F-001-partie-complete.spec.md`, Req-5,
Req-6, Req-8) : après la distribution, le groupe enchaîne tours de parole, vote collectif et
éliminations jusqu'à la victoire d'un camp. La devinette de Mr. White (Req-7) et les points
(Req-9) sont livrés par F-001-4 et F-001-5. Prérequis : F-001-2.

## Story
En tant que groupe de joueurs, je veux que l'app tire le premier à parler, enregistre
l'éliminé désigné par le vote et annonce le camp gagnant, afin de jouer une partie jusqu'au bout
sans arbitre.

## Critères d'acceptation

Given un tour commence avec Alice (Civile), Bruno (Mr. White), Chloé (Undercover) en vie
When  l'aléatoire désigne Chloé
Then  l'ordre de parole affiché est "Chloé, Alice, Bruno"
And   Bruno n'est jamais désigné premier
[F-001.Req-5 - premier joueur tiré parmi les vivants hors Mr. White, puis ordre de la liste en bouclant]

Given seuls des Civils et des Undercover sont en vie
When  un tour commence
Then  le premier joueur est tiré parmi eux tous
[F-001.Req-5 - cas limite]

Given le tour de parole est affiché
Then  aucun rôle n'est affiché ; un bouton "Passer au vote" mène au vote
[F-001.Req-5]

Given l'écran de vote avec Alice, Bruno, Chloé, David, Emma en vie
When  je touche David puis confirme "Éliminer David ?" par OUI
Then  David est éliminé et son rôle "Civil" est révélé
And   David n'apparaît plus parmi les joueurs à désigner (ni à l'ordre de parole)
[F-001.Req-6 - scénario « Éliminer un joueur »]

Given l'écran de vote
When  je touche un joueur puis réponds NON à la confirmation
Then  aucun changement
[F-001.Req-6 - cas limite « NON à la confirmation »]

Given l'écran de vote
When  je choisis "Égalité", sélectionne Alice et Chloé, et l'aléatoire désigne Chloé
Then  l'app annonce "Chloé" et demande "Éliminer Chloé ?"
[F-001.Req-6 - scénario « Égalité tirée au sort »]

Given l'app a tiré "Chloé" après "Égalité" et demande "Éliminer Chloé ?"
When  je réponds NON
Then  l'écran de vote s'affiche à nouveau, sans élimination
[F-001.Req-6 - « NON à la confirmation : aucun changement » ; retour au vote : décision utilisateur du 2026-12-02]

When  je choisis "Égalité" et ne sélectionne qu'Alice
Then  le tirage est impossible avec la raison "Sélectionnez au moins 2 joueurs"
[F-001.Req-6 - scénario « Égalité avec un seul joueur sélectionné »]

Given le dernier infiltré en vie est l'Undercover Chloé
When  Chloé est éliminée
Then  les Civils gagnent
[F-001.Req-8 - règle 1 ; scénario « Victoire des Civils » (partie points : F-001-5)]

Given 2 Civils, 1 Undercover et 1 Mr. White sont en vie
When  un Civil est éliminé
Then  les Infiltrés gagnent
[F-001.Req-8 - règle 2 ; scénario « Victoire des Infiltrés » (partie points : F-001-5)]

Given 3 joueurs : 2 Civils et 1 Undercover
When  un Civil est éliminé au premier tour
Then  les Infiltrés gagnent
[F-001.Req-8 - scénario « Partie à 3 joueurs perdue en un tour »]

Given 3 Civils, 1 Undercover et 1 Mr. White sont en vie
When  un Civil est éliminé
Then  un nouveau tour de parole commence (tour + 1)
[F-001.Req-8 - règle 3 ; scénario « Partie qui continue »]

Given une élimination vient d'être confirmée
Then  les conditions sont testées dans l'ordre : plus aucun Undercover ni Mr. White en vie → Civils ;
      sinon 1 seul Civil en vie (ou aucun) → Infiltrés ; sinon → nouveau tour de parole
[F-001.Req-8 - ordre des règles]

Given la partie est terminée
Then  l'écran de fin affiche le camp gagnant, le rôle et le mot de chaque joueur, le mot des Civils et celui des Undercover
[F-001.Req-8 - écran de fin (les points par joueur et les actions de sortie s'y ajoutent en F-001-5)]

Given la partie est au tour de parole, au vote ou sur l'écran d'élimination
When  je choisis "Abandonner" et confirme (ou réponds NON)
Then  la partie est effacée sans résultat et l'accueil s'affiche (ou continue à l'identique)
[F-001.Req-12 - abandon dans tous les états sauf `Terminee`, garanti par chaque story qui ajoute un état (décision utilisateur du 2026-12-02)]

Given la partie est terminée
Then  "Abandonner" n'est pas proposé
[F-001.Req-12 - sauf `Terminee` (décision utilisateur du 2026-12-02)]

Given le tour de parole ou l'écran de vote
Then chaque joueur peut revoir son mot par sa tuile, après confirmation d'identité
[F-001.Req-13 - tuiles livrées sur l'écran d'attente par F-001-2 (`src/ui/composants/TuilesJoueurs.tsx`), à reprendre sur le tour de parole et le vote]

## Notes d'architecture
- Machine à états (spec F-001 « Workflow ») : `Discussion → Vote` (passer au vote) ;
  `Vote → Elimination` (confirmer, ou tirage d'égalité + confirmer) ; `Elimination → TestVictoire`
  (éliminé ≠ Mr. White) ; `TestVictoire → Terminee` (Civils ou Infiltrés) | `→ Discussion` (tour + 1).
  Transitions pures, invalides refusées et journalisées (port `Journal`, corrélation = `id` de la
  partie) ; aucun état sans transition de sortie (TM-06). ARCHITECTURE.md est aligné sur ce
  diagramme (décision du 2026-12-02 : pas de redistribution entre deux tours). `abandonner` est
  accepté dans chaque état ajouté ici (cas d'usage livré par F-001-2).
- `partie/domain/` : ordre de parole, tirage d'égalité, conditions de victoire ; `eliminations: { tour, joueurId }[]`.
  Aléatoire par port (premier joueur, égalité).
- `partie/application/` : `voter` ; chaque transition persistée avant rendu (`DepotPartieEnCours`, F-001-2).
- UI : écrans `Discussion`, `Vote`, `Elimination` (rôle révélé), `Fin` ; confirmation d'élimination =
  **modale de référence** de la famille « confirmations » (design-system), focalisée, Échap = NON ;
  noms rendus en texte (TM-07).

## Fichiers probablement concernés
- `src/partie/domain/ordreDeParole.ts` - tirage du premier (hors Mr. White), bouclage
- `src/partie/domain/vote.ts` - élimination, égalité (≥ 2 ex aequo)
- `src/partie/domain/victoire.ts` - conditions dans l'ordre
- `src/partie/domain/machineEtats.ts` - états Discussion, Vote, Elimination, TestVictoire, Terminee
- `src/partie/application/voter.ts` - cas d'usage
- `src/ui/ecrans/Discussion.tsx`, `Vote.tsx`, `Elimination.tsx`, `Fin.tsx` - écrans
- `src/ui/composants/FenetreConfirmation.tsx` - réutilisée (modale de référence)
- `src/i18n/fr.json`, `src/i18n/en.json` - libellés

## Exigences de test
- Cas nominal : ordre de parole « Chloé, Alice, Bruno » ; élimination confirmée ; victoire Civils,
  victoire Infiltrés, partie qui continue (tour + 1).
- Cas d'erreur : égalité avec < 2 joueurs (raison affichée) ; NON → aucun changement ; NON après
  tirage d'égalité → retour à l'écran de vote ; abandon depuis Discussion, Vote, Elimination ; désigner un
  éliminé = transition refusée et journalisée.
- Cas limite : Mr. White jamais premier (aléatoire simulé sur toutes les valeurs) ; partie à 3
  joueurs perdue en un tour ; « aucun Civil en vie » → Infiltrés ; ordre des règles de victoire.
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (cas nominal + erreur)
- [x] Tests passent (`/test`) : 274 Vitest, 8 Playwright (Chromium, WebKit)
- [x] Revue passée (`/review`) : `docs/audits/2026-12-03-review-f001-3.md`
- [x] Documentation mise à jour si applicable (`/docs-update`) : cases de la spec cochées ; modale
      de confirmation d'élimination citée comme référence dans design-system « Périmètre à instancier »

## Lacunes signalées
aucune. Dépendances de livraison : l'élimination d'un Mr. White mène à la devinette (F-001-4) ;
avant F-001-4, cette tranche se démontre sur des parties sans Mr. White (3-4 joueurs ou réglage à 0),
ou F-001-3 et F-001-4 se livrent ensemble. La sortie de `Terminee` arrive avec F-001-5.

## Statut
✅ Livrée le 2026-12-03. Écarts aux « Fichiers probablement concernés » : règles dans
`src/partie/domain/regles.ts` (ordre de parole, tirages, victoire), machine à états étendue dans
`src/partie/domain/partie.ts` (le test de victoire n'est pas un état persisté : il se calcule à
« Continuer ») ; pas de cas d'usage `voter` dédié, `appliquerAction` suffit ; tirage d'égalité
enregistré dans l'état `vote` (un rechargement ne relance pas le sort) ; tuiles des joueurs sur
le tour de parole et le vote (Req-13). Provisoire : « Accueil » en fin de partie efface la partie
sans résultat (F-001-5) ; un Mr. White éliminé passe au test de victoire sans devinette (F-001-4).