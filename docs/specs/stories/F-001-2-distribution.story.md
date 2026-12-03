# F-001-2 - Lancement, distribution confidentielle des mots et abandon

## Contexte
Deuxième tranche de F-001 (`docs/specs/details/METIER/F-001-partie-complete.spec.md`) : au
lancement, l'app tire la paire, attribue rôles et mots (Req-2, Req-3), puis chaque joueur découvre
son mot en privé après confirmation d'identité (Req-4). Le passage de téléphone impose que le mot
ne survive ni à un rechargement ni à une mise en arrière-plan (TM-01, TM-02, TM-03), d'où la
persistance de chaque transition et la reprise à l'ouverture (Req-11) dès cette tranche, avec
l'abandon (Req-12) pour pouvoir quitter une partie reprise automatiquement.
Prérequis : NF-001, NF-006, F-001-1.

## Story
En tant que joueur, je veux découvrir mon mot seul, après avoir confirmé que c'est bien moi, et
le masquer avant de passer le téléphone, afin que personne d'autre ne le voie.

## Critères d'acceptation

Given une liste valide et une répartition valide
When  je lance la partie
Then  les rôles sont attribués au hasard aux joueurs (port `Aleatoire`) selon la répartition
[F-001.Req-2 - « Au lancement, les rôles sont attribués au hasard »]

Given la paire ("chat", "tigre") est tirée et l'aléatoire désigne "tigre" pour les Civils
Then  chaque Civil a "tigre", chaque Undercover a "chat", Mr. White n'a aucun mot
[F-001.Req-3 - scénario « Attribution des mots de la paire »]

Given une paire vient d'être tirée au lancement
Then  son identifiant est ajouté à `undercover:pairesRecentes` dès le lancement, même si la partie
      est ensuite abandonnée
[F-001.Req-3 critère 3 ; décision utilisateur du 2026-12-02 (paire « jouée » dès le lancement)]

Given aucune paire disponible (banque vide et aucune paire perso)
When  je lance la partie
Then  le lancement est refusé et une erreur est journalisée (port `Journal`, identifiant de corrélation `app`)
[F-001.Req-3 - cas limite « banque vide »]

Given la distribution a commencé
Then  l'écran affiche les cartes des joueurs dans l'ordre de la liste ; seule la carte du joueur dont c'est le tour est active
[F-001.Req-4]

Given la distribution a commencé et c'est le tour d'Alice, Civile, mot des Civils "chat"
When  Alice touche sa carte
Then  la fenêtre "Je confirme, je suis bien Alice" propose OUI et NON
When  elle répond OUI
Then  le mot "chat" est affiché
[F-001.Req-4 - scénario « Révéler son mot après confirmation » ; TM-03]

Given c'est le tour d'Alice
When  Alice touche sa carte puis répond NON (ou Échap)
Then  aucun mot n'est affiché et c'est toujours le tour d'Alice
[F-001.Req-4 - scénario « Refuser la confirmation » ; TM-03 ; NFR accessibilité « Échap = NON »]

Given c'est le tour de Bruno, Mr. White
When  Bruno confirme son identité
Then  le message "Tu es Mr. White" est affiché, sans aucun mot
[F-001.Req-4 - scénario « Mr. White découvre son rôle »]

Given le mot d'Alice est révélé
When  elle touche "J'ai mémorisé, masquer"
Then  aucun mot n'est présent à l'écran ni dans le DOM
And   c'est le tour du joueur suivant dans la liste
[F-001.Req-4 - scénario « Masquer et passer au joueur suivant » ; mot dans le DOM seulement à l'état « révélé »]

Given le mot d'Alice est révélé
When  l'application passe en arrière-plan (`visibilitychange` → hidden) puis revient
Then  la carte d'Alice est masquée et une nouvelle confirmation est demandée
[F-001.Req-4 - scénario « Masquage automatique en arrière-plan » ; TM-02]

Given le mot d'Alice est révélé
When  l'application est rechargée
Then  la carte d'Alice est affichée masquée et le mot n'est pas dans le DOM
[F-001.Req-4 - scénario « Rechargement pendant une révélation » ; F-001.Req-11 - reprise, carte masquée ; TM-01]

Given la fenêtre de confirmation d'Alice est ouverte
When  OUI est touché deux fois rapidement
Then  le mot est révélé une seule fois et aucun joueur n'est sauté
[F-001.Req-4 - cas limite « Double tap rapide sur OUI »]

Given le dernier joueur de la liste a révélé son mot
When  il le masque
Then  la partie passe au tour de parole (état `Discussion`)
[F-001.Req-4 - « Après le dernier joueur, on passe au tour de parole »]

Given une partie en cours
When  une transition a lieu (lancer, révéler, masquer)
Then  le nouvel état est enregistré avant l'affichage de l'écran suivant
[F-001.Req-11 - « Chaque transition de partie est enregistrée avant l'affichage de l'écran suivant »]

Given une partie est en cours de distribution
When  l'application est fermée puis rouverte
Then  la partie reprend exactement à son état (joueur dont c'est le tour), carte masquée
[F-001.Req-11 - reprise à l'ouverture ; ARCHITECTURE.md « Accueil : reprise automatique »]

Given une partie est en cours (distribution, carte masquée ou révélée)
When  je choisis "Abandonner" et confirme
Then  la partie est effacée, rien n'est ajouté à l'historique et l'accueil s'affiche
[F-001.Req-12 - scénario « Abandonner une partie » ; abandon livré dès cette story (décision utilisateur du 2026-12-02)]

Given une partie est en cours
When  je choisis "Abandonner" puis réponds NON (ou Échap)
Then  la partie continue à l'identique (état persisté inchangé)
[F-001.Req-12 - cas limite « NON à la confirmation »]

Given l'écran de préparation (non persistée)
When  je choisis "Abandonner" et confirme
Then  l'accueil s'affiche ; la liste mémorisée n'est pas modifiée
[F-001.Req-12 - abandon disponible dans tous les états sauf `Terminee` (décision utilisateur du 2026-12-02)]

Given une partie abandonnée
Then  aucun point n'est attribué (aucun résultat n'existe)
[F-001.Req-9 - cas limite « Partie abandonnée : aucun point (Req-12) »]

## Notes d'architecture
- `partie/domain/` : `Partie` (`id`, `joueurs`, `paire: { motCivils, motUndercover }`, `etat`, `tour`,
  `eliminations`), `Joueur` (`id`, `nom`, `role: 'civil' | 'undercover' | 'mrWhite'`, `elimine`).
  Machine à états pure `(etat, action) → etat` ; transition invalide refusée **et journalisée**
  (ce qui couvre le double tap : la seconde révélation est une transition invalide).
  États ici : `Preparation → Distribution(joueur i, masqué | révélé) → Discussion`.
- `partie/application/` : `créerPartie` (tire la paire via `tirerPaire` de `mots`, attribue rôles et
  mots via `Aleatoire`), `révélerMot`, `masquerMot`. `PaireDeMots` arrive par `src/mots/index.ts`.
- `partie/infrastructure/` : `DepotPartieEnCours` (`undercover:partieEnCours`, stockage versionné
  NF-001, écriture synchrone). Flux : action → transition pure → état **persisté immédiatement** →
  rendu.
- Confidentialité : le mot n'est jamais rendu dans un état « masqué » ; il ne doit pas survivre dans
  un état « masqué » sérialisé côté UI (Notes de la spec). L'état persisté pendant une révélation
  doit restituer la carte masquée à la reprise.
- UI : écran choisi d'après l'état, sans routeur ; masquage sur `visibilitychange` ; fenêtre de
  confirmation focalisée, fermable au clavier (Échap = NON), famille « confirmations » du design
  system ; `prefers-reduced-motion` pour l'animation de révélation ; aucune action irréversible sur
  simple tap (ux-ui).
- Abandon : transition `abandonner` acceptée dans **tous les états sauf `Terminee`** ; cas d'usage
  `abandonner` (`partie/application/`) qui efface `undercover:partieEnCours` sans enregistrer de
  résultat. Chaque story qui ajoute un état (F-001-3, F-001-4) y garantit l'abandon. Bouton
  « Abandonner » présent sur chaque écran de partie ; confirmation = famille « confirmations ».
- `pairesRecentes` : écrit au lancement via le dépôt de NF-006 (identifiant = 2 mots normalisés,
  triés, joints par "|").
- Journalisation : port `Journal` ; identifiant de corrélation = `id` de la partie (ou `app` avant
  sa création, ex. lancement refusé).
- Domaine pur : aucun `Math.random` / `Date.now` (script `validate_couches_convention.sh`).

## Fichiers probablement concernés
- `src/partie/domain/partie.ts`, `src/partie/domain/joueur.ts` - modèle
- `src/partie/domain/machineEtats.ts` - états Preparation, Distribution, Discussion et transitions
- `src/partie/domain/attribution.ts` - attribution des rôles et des mots (aléatoire injecté)
- `src/partie/application/creerPartie.ts`, `reveler.ts`, `masquer.ts` - cas d'usage
- `src/partie/infrastructure/depotPartieEnCours.ts` - persistance et lecture tolérante
- `src/ui/ecrans/Distribution.tsx`, `src/ui/composants/FenetreConfirmation.tsx` - écran et confirmation
- `src/ui/App.tsx` - reprise automatique d'une partie à l'ouverture, écran selon l'état
- `src/ui/ecrans/Preparation.tsx` - « Lancer » branché sur `créerPartie`
- `src/partie/application/abandonner.ts`, `src/ui/composants/BoutonAbandonner.tsx` - abandon et sa confirmation
- `src/i18n/fr.json`, `src/i18n/en.json` - libellés (confirmation, « Tu es Mr. White », masquer)
- `e2e/distribution.spec.ts` - rechargement pendant une révélation (TM-01), Chromium et WebKit

## Exigences de test
- Cas nominal : attribution rôles/mots déterministe (aléatoire simulé) ; confirmation OUI → mot ;
  masquer → joueur suivant ; dernier joueur → `Discussion` ; persistance avant rendu ; reprise.
- Cas d'erreur : NON / Échap → rien révélé ; banque vide → lancement refusé + trace journalisée
  vérifiée ; transition invalide (révéler deux fois, révéler la carte d'un autre joueur) refusée et journalisée.
- Abandon : confirmé → accueil, `partieEnCours` effacée, historique inchangé, `pairesRecentes`
  conserve la paire ; NON / Échap → état identique ; abandon depuis la préparation.
- Cas limite : Mr. White (aucun mot dans le DOM) ; double tap OUI ; `visibilitychange` hidden →
  masqué ; rechargement pendant révélation → mot absent du DOM (test composant + e2e TM-01).
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (cas nominal + erreur)
- [x] Tests passent (`/test`) : 201 Vitest, 6 Playwright (Chromium, WebKit)
- [x] Revue passée (`/review`)
- [x] Documentation mise à jour si applicable (`/docs-update`) : cases de la spec cochées ; la
      fenêtre de confirmation citée comme composant dans design-system « Périmètre à instancier »
      (avec `BoutonAbandonner` et la carte de distribution)
- [x] Test e2e TM-01 écrit et vert sur Chromium et WebKit (`/e2e`) : `e2e/distribution.spec.ts`

## Lacunes signalées
aucune (dépendance de livraison, pas une lacune : l'état `Discussion` atteint en fin de
distribution n'a d'écran qu'avec F-001-3 ; d'ici là, « Abandonner » permet d'en sortir)

## Révision du 2026-12-03 (après essai par l'utilisateur)
Les critères de distribution ci-dessus (carte au nom du joueur, confirmation d'identité,
« J'ai mémorisé, masquer ») sont **remplacés** par la spec révisée, F-001 Req-4 et Req-13 :
- au lancement, l'app mélange une carte face cachée par joueur, sans attribuer de rôle ;
- au tour de chacun (ordre de la liste), il touche une carte libre, qui se retourne (mot ou
  « Tu es Mr. White »), sans confirmation ; la toucher à nouveau la recache, grisée, au suivant ;
- arrière-plan ou rechargement : la carte se recache, seul son propriétaire peut la retourner ;
- pendant le tour de parole (et le vote, F-001-3), chacun revoit son mot par sa tuile, après
  « Je confirme, je suis bien <nom> » ; jamais enregistré.
Lancement, persistance, reprise et abandon : inchangés.

## Statut
✅ Livrée le 2026-12-03, révisée le même jour (distribution par choix de carte, Req-13) - écarts
aux « Fichiers probablement concernés » : `Confirmation.tsx` réutilisé pour les tuiles ;
`actionsPartie.ts` réunit les cas d'usage ; `src/ui/composants/TuilesJoueurs.tsx` et
`FaceCarte.tsx` ; écran d'attente `Discussion.tsx` jusqu'à F-001-3 ; identifiant de partie tiré par
le port `Aleatoire`.