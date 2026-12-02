# F-001-1 - Préparation : liste de joueurs et répartition des rôles

## Contexte
Première tranche de F-001 (`docs/specs/details/METIER/F-001-partie-complete.spec.md`, Req-1 et
Req-2) : avant une partie, le groupe compose la liste des joueurs (préremplie par la dernière
liste lancée) et règle la répartition des rôles. Prérequis : NF-001 (socle, stockage versionné, i18n).

## Story
En tant que groupe de joueurs, je veux saisir 3 à 20 joueurs et ajuster la répartition proposée,
afin de lancer une partie équilibrée sans ressaisir les noms à chaque fois.

## Critères d'acceptation

Given la liste contient "Élodie"
When  j'ajoute "  elodie "
Then  le nom est refusé avec le message "Ce nom est déjà pris"
[F-001.Req-1 - normalisation (espaces début/fin retirés, espaces internes réduits) et unicité sans casse ni accents]

Given la liste contient "Alice"
When  j'ajoute "alice"
Then  le nom est refusé avec le message "Ce nom est déjà pris"
[F-001.Req-1 - cas limite]

When  j'ajoute un nom de 21 caractères
Then  le nom est refusé avec le message "20 caractères maximum"
[F-001.Req-1 - nom normalisé de 1 à 20 caractères]

When  j'ajoute un nom vide (ou fait uniquement d'espaces)
Then  le nom est refusé avec le message "Le nom ne peut pas être vide"
[F-001.Req-1 - cas limite « nom vide » ; libellé : décision utilisateur du 2026-12-02]

Given une liste de joueurs
When  j'ajoute ou retire des joueurs, ou en déplace un avec ses boutons « Monter » / « Descendre »
Then  la liste reflète ces changements et son ordre est l'ordre de parole
And   les boutons « Monter » / « Descendre » sont utilisables au clavier et portent un `aria-label`
      i18n qui nomme le joueur ; « Monter » est désactivé sur le premier, « Descendre » sur le dernier
[F-001.Req-1 ; mode de réordonnancement : décision utilisateur du 2026-12-02 ; NFR accessibilité WCAG 2.2 AA]

Given la liste "Alice, Bruno"
Then  le bouton "Lancer" est désactivé avec la raison "3 joueurs minimum"
[F-001.Req-1 - lancement possible avec 3 à 20 joueurs]

Given une liste de 20 joueurs
Then  l'ajout d'un joueur est désactivé avec la raison "20 joueurs maximum"
[F-001.Req-1 - cas limite « 20 joueurs atteints »]

Given un joueur nommé "<b>Zoé</b>"
When  son nom est affiché
Then  le texte "<b>Zoé</b>" apparaît littéralement et aucun élément HTML n'est créé
[F-001.Req-1 - cas limite HTML/script ; TM-07]

Given une partie a été lancée avec "Alice, Bruno, Chloé"
When  j'ouvre la préparation d'une nouvelle partie
Then  la liste contient "Alice, Bruno, Chloé" dans cet ordre
[F-001.Req-1 - liste préremplie par la liste mémorisée]

Given la liste "Alice, Bruno, Chloé, David, Emma"
When  je lance la partie avec la répartition proposée
Then  la répartition est 3 Civils, 1 Undercover, 1 Mr. White
And   la liste est mémorisée pour la partie suivante (remplace la précédente)
[F-001.Req-1 - mémorisation au lancement ; F-001.Req-2 - table par défaut]

Given la liste mémorisée est absente ou illisible
When  j'ouvre la préparation
Then  la liste est vide, sans erreur bloquante (donnée illisible mise de côté par le stockage NF-001)
[F-001.Req-1 - cas limite ; F-001.Req-11]

Given une préparation en cours (liste modifiée, répartition réglée), pas encore lancée
When  l'application est fermée puis rouverte
Then  la préparation n'a pas été conservée : l'accueil s'affiche et une nouvelle préparation repart
      de la liste mémorisée de la dernière partie lancée
[décision utilisateur du 2026-12-02 : préparation non persistée avant « Lancer »]

Given l'accueil
When  je touche « Nouvelle partie »
Then  l'écran de préparation s'affiche, prérempli par la liste mémorisée
[F-001.Req-1 ; accueil : décision utilisateur du 2026-12-02]

Given <n> joueurs
Then  la proposition est <u> Undercover et <w> Mr. White (Civils = le reste)
| n  | u | w |
| 3  | 1 | 0 |
| 4  | 1 | 0 |
| 5  | 1 | 1 |
| 6  | 1 | 1 |
| 7  | 2 | 1 |
| 10 | 2 | 1 |
| 11 | 3 | 1 |
| 15 | 3 | 1 |
| 16 | 4 | 2 |
| 20 | 4 | 2 |
[F-001.Req-2 - proposition par défaut]

Given 3 joueurs
When  je règle 1 Undercover et 1 Mr. White
Then  le lancement est refusé avec la raison "Il faut plus de Civils que d'infiltrés"
[F-001.Req-2 - strictement plus de Civils que d'infiltrés]

Given 6 joueurs
When  je règle 0 Undercover et 0 Mr. White
Then  le lancement est refusé avec la raison "Au moins 1 infiltré"
[F-001.Req-2 - au moins 1 infiltré]

Given 20 joueurs
When  je règle 9 infiltrés, puis 10 infiltrés
Then  9 infiltrés est valide (11 Civils) ; 10 infiltrés est refusé (10 Civils, pas > 10)
[F-001.Req-2 - cas limite]

Given une répartition réglée à la main
When  le nombre de joueurs change (ajout ou retrait)
Then  la proposition par défaut correspondant au nouveau nombre est remise
[F-001.Req-2]

## Notes d'architecture
- Contexte `partie` (ARCHITECTURE.md) : `partie/domain/` porte la normalisation/validation des
  noms, la table de répartition et la validation de `ConfigurationRoles` (`{ undercover, mrWhite }`,
  Civils déduits) ; fonctions pures, testées sans React.
- Liste mémorisée : `ListeDeJoueursMemorisee` est rangée dans `historique/domain/` par
  l'architecture ; port `DepotJoueursMemorises`, clé `undercover:joueursMemorises` via le stockage
  versionné NF-001 (lecture tolérante).
- Machine à états : `Preparation` est l'état initial ; transition `lancer` (3-20 joueurs, config
  valide) vers `Distribution`. La transition elle-même (tirage de la paire, attribution des rôles et
  des mots) est livrée par F-001-2 ; ici « Lancer » valide la liste et la répartition et mémorise la liste.
- La préparation n'est **pas persistée** avant « Lancer » : elle vit dans l'état d'interface ; seule
  la liste mémorisée (`undercover:joueursMemorises`) est écrite, au lancement.
- Écrans sans routeur, pilotés par l'état d'interface (`useReducer` + contexte). Formulaire de saisie :
  `noValidate`, validation applicative i18n (design-system). Messages d'erreur et raisons de
  désactivation : catalogues FR (clés EN présentes). Aucun `dangerouslySetInnerHTML`.
- Normalisation sans accents : NFD + retrait des diacritiques (Notes de la spec).
- UX : liste vide = invite à ajouter ; bouton désactivé + raison affichée ; cibles ≥ 44 px ;
  actions principales en bas d'écran (ux-ui).

## Fichiers probablement concernés
- `src/partie/domain/nomDeJoueur.ts` - normalisation, bornes, unicité (clé de comparaison)
- `src/partie/domain/repartition.ts` - table par défaut, validation de `ConfigurationRoles`
- `src/historique/domain/listeDeJoueursMemorisee.ts` - type et schéma
- `src/historique/infrastructure/depotJoueursMemorises.ts` - `undercover:joueursMemorises`
- `src/historique/index.ts` - contrat public utilisé par l'UI / application
- `src/ui/ecrans/Preparation.tsx` (+ composants liste, répartition) - écran
- `src/ui/ecrans/Accueil.tsx` - entrée « nouvelle partie »
- `src/i18n/fr.json`, `src/i18n/en.json` - messages et raisons
- `src/main.tsx` - câblage du dépôt

## Exigences de test
- Cas nominal : table de répartition (10 lignes de l'Outline) ; ajout/retrait ; Monter/Descendre
  (clavier, `aria-label`, bornes désactivées) ; préremplissage ; mémorisation au lancement seulement
  (aucune écriture de la préparation avant « Lancer »).
- Cas d'erreur : nom vide, 21 caractères, doublon casse/accents (« alice »/« Alice »,
  « Élodie »/« elodie ») ; < 3 joueurs ; répartition invalide (Civils ≤ infiltrés, 0 infiltré).
- Cas limite : 20 joueurs (ajout désactivé) ; 9 / 10 infiltrés à 20 joueurs ; liste mémorisée
  corrompue ; nom HTML rendu littéralement (Testing Library : aucun élément `b` créé).
- Couverture : 90 % des lignes de `src/partie/domain/`.

## Definition of Done
- [x] Code implémenté et testé (cas nominal + erreur)
- [x] Tests passent (`/test`)
- [ ] Revue passée (`/review`)
- [x] Documentation mise à jour si applicable (`/docs-update`) : cases de la section Tests de la spec cochées avec le test cité

## Notes
- **« Lancer » (provisoire, jusqu'à F-001-2)** : valide la liste et la répartition, mémorise la liste
  (`undercover:joueursMemorises`, remplace la précédente) puis **revient à l'accueil**. Choix le plus
  simple : aucun texte ni état provisoire à traduire ou à persister, aucun comportement durable
  inventé ; F-001-2 remplace ce retour par la transition `lancer` vers `Distribution` (point unique :
  `lancer` dans `src/ui/App.tsx`). La répartition réglée n'est pas conservée : elle sera consommée
  par F-001-2.
- **Normalisation** : propre au contexte `partie` (`src/partie/domain/nomDeJoueur.ts`), pas
  `normaliserMot` de `mots` : un nom garde sa casse et ses accents à l'affichage (seule la clé de
  comparaison les retire), et `partie/domain` ne dépend pas de `mots/index.ts`, qui réexporte de
  l'infrastructure (banque JSON, dépôt).
- **Liste mémorisée** : garde structurelle dans `historique` (liste de textes) ; à la préparation,
  `creerPreparation` écarte un nom non conforme (doublon, vide, > 20 caractères) et tronque à 20,
  défense contre une valeur modifiée à la main (TM-13), sans effet sur une liste écrite par l'app.
- **Répartition** masquée sous 3 joueurs (pas de proposition hors 3-20) ; compteurs −/+ sans
  borne haute (le réglage invalide est expliqué sur « Lancer »), « − » désactivé à 0.
- **Navigation** : `useState` dans `App` (2 écrans) plutôt que `useReducer` + contexte ; à faire
  évoluer avec la machine à états (F-001-2).

## Lacunes signalées
aucune - la sortie sans lancer a été tranchée par l'utilisateur le 2026-12-02 (« Retour », confirmé
par « Quitter sans lancer ? » si la préparation a changé ; spec F-001 Req-1) et implémentée :
`src/partie/domain/preparationModifiee.test.ts`, `src/ui/ecrans/Preparation.test.tsx` (« Retour depuis la préparation »).

## Statut
🟢 Fait
