---
id: F-001
title: Jouer une partie complète
category: Metier
priority: Must-Have
complexity: Complexe
status: TODO
depends_on: [NF-001, NF-006]
---

# F-001 — Jouer une partie complète d'Undercover sur un téléphone partagé

## Contexte

- Situation actuelle : aucun code ; architecture actée (`docs/ARCHITECTURE.md`), règles du jeu
  tranchées avec l'utilisateur (`docs/adr/001-regles-du-jeu.md`), menaces modélisées
  (`docs/audits/2026-12-02-threat-model.md`).
- Problème identifié : un groupe veut jouer à Undercover sur un seul téléphone passé de main en
  main, sans cartes papier, sans compte ni réseau, et garder une trace des résultats et des points.
- Références métier : règles d'Undercover (Civils / Undercover / Mr. White), adaptées par
  l'ADR 001 ; vocabulaire de `docs/CONTEXT.md`.

## Objectifs

- ⏳ Saisir 3 à 20 joueurs, liste mémorisée pour la partie suivante
- ⏳ Répartir les rôles automatiquement, avec réglage possible avant le lancement
- ⏳ Distribuer les mots en secret, avec confirmation d'identité avant chaque révélation
- ⏳ Enchaîner tours de parole, vote collectif, élimination et devinette de Mr. White jusqu'à la victoire
- ⏳ Enregistrer le résultat (avec les points) dans l'historique local et reprendre une partie interrompue
- 🚫 Hors périmètre : écrans Historique et Classement (F-003, F-004), gestion des paires perso
  (F-002), jeu multi-appareils, vote secret, comptes

## Exigences fonctionnelles

### Req-1 — Liste de joueurs

Avant une partie, on compose la liste des joueurs ; elle est préremplie par la liste mémorisée de
la dernière partie lancée.

**Critères d'acceptation**
- Un nom est normalisé (espaces de début/fin retirés, espaces internes multiples réduits à un).
- Un nom normalisé fait 1 à 20 caractères et est unique dans la liste sans tenir compte de la
  casse ni des accents ; sinon il est refusé avec un message i18n : « Le nom ne peut pas être
  vide », « 20 caractères maximum », « Ce nom est déjà pris ».
- On peut ajouter, retirer et réordonner les joueurs (boutons Monter / Descendre accessibles) ;
  l'ordre de la liste est l'ordre de parole.
- La liste en cours de saisie n'est pas sauvegardée avant « Lancer ».
- « Retour » ramène à l'accueil sans lancer : directement si rien n'a changé depuis l'ouverture de
  la préparation ; sinon après la confirmation « Quitter sans lancer ? » OUI / NON (NON ou Échap :
  on reste sur la préparation, inchangée). La liste mémorisée n'est jamais modifiée par « Retour ».
- Le lancement n'est possible qu'avec 3 à 20 joueurs ; sinon le bouton est désactivé et la raison
  affichée.
- Au lancement, la liste est mémorisée (remplace la précédente).

**Cas limites**
- Liste mémorisée absente ou illisible : liste vide, aucune erreur bloquante (voir Req-11).
- 20 joueurs atteints : l'ajout est désactivé avec la raison.
- Nom de 21 caractères, nom vide, nom « alice » alors que « Alice » existe, « Élodie » vs
  « elodie » : refusés.
- Nom contenant du HTML/script : accepté comme texte s'il respecte les bornes, affiché
  littéralement partout.

### Req-2 — Répartition des rôles

L'app propose une répartition selon le nombre de joueurs, modifiable avant le lancement.

**Critères d'acceptation**
- Proposition par défaut : 3-4 joueurs → 1 Undercover, 0 Mr. White ; 5-6 → 1 et 1 ; 7-10 → 2 et
  1 ; 11-15 → 3 et 1 ; 16-20 → 4 et 2. Civils = le reste.
- Réglage : nombre d'Undercover ≥ 0, nombre de Mr. White ≥ 0, au moins 1 infiltré (Undercover ou
  Mr. White), et strictement plus de Civils que d'infiltrés ; un réglage invalide empêche le
  lancement avec la raison affichée.
- Changer le nombre de joueurs remet la proposition par défaut correspondante.
- Au lancement, les rôles sont attribués au hasard aux joueurs (port `Aleatoire`).

**Cas limites**
- 3 joueurs avec 1 Undercover et 1 Mr. White : invalide (1 Civil n'est pas > 2 infiltrés).
- 0 Undercover et 0 Mr. White : invalide.
- 20 joueurs : 9 infiltrés valide (11 Civils) ; 10 infiltrés invalide (10 Civils, pas > 10).

### Req-3 — Tirage de la paire de mots

**Critères d'acceptation**
- Au lancement, une paire est tirée parmi la banque intégrée et les paires perso (F-002, ensemble
  vide tant qu'elle n'est pas livrée).
- L'un des deux mots de la paire, tiré au hasard, devient le mot des Civils ; l'autre celui des
  Undercover. Mr. White n'a pas de mot.
- Une paire jouée lors des 50 dernières parties n'est pas retirée tant qu'il reste des paires non
  jouées récemment. Une paire compte comme jouée dès le lancement, même si la partie est
  ensuite abandonnée.
- Une paire est identifiée par ses 2 mots normalisés et triés : la paire (« Chat », « tigre ») et
  (« tigre », « chat ») sont la même.

**Cas limites**
- Toutes les paires jouées récemment : tirage parmi toutes les paires.
- Banque intégrée illisible : impossible en production (fichier embarqué) ; si elle est vide, le
  lancement est refusé avec une erreur journalisée.

### Req-4 — Distribution confidentielle des mots

Chaque joueur, dans l'ordre de la liste, prend le téléphone et découvre son mot.

**Critères d'acceptation**
- L'écran de distribution affiche les cartes des joueurs ; seule la carte du joueur dont c'est le
  tour est active.
- Toucher la carte ouvre une fenêtre « Je confirme, je suis bien <nom> » avec OUI / NON.
- OUI révèle le mot (Civil, Undercover) ou le message « Tu es Mr. White » (sans mot) ; NON
  referme la fenêtre sans rien révéler ni changer de tour.
- Un bouton « J'ai mémorisé, masquer » masque la carte et passe au joueur suivant.
- Le mot d'un joueur n'est présent à l'écran (et dans le DOM) que pendant l'état « révélé » de ce
  joueur.
- Si la page passe en arrière-plan pendant une révélation, la carte est masquée ; au retour, il
  faut reconfirmer l'identité.
- Après le dernier joueur, on passe au tour de parole.

**Cas limites**
- Rechargement de l'app pendant une révélation : retour à la carte de ce joueur, masquée.
- Double tap rapide sur OUI : une seule révélation, aucun saut de joueur.

### Req-5 — Tour de parole

**Critères d'acceptation**
- À chaque tour, l'app tire au sort le premier joueur à parler parmi les joueurs en vie, jamais
  un Mr. White, puis affiche l'ordre de parole : la liste des joueurs en vie à partir de lui, dans
  l'ordre de la liste, en bouclant.
- Les rôles ne sont jamais affichés pendant le tour de parole.
- Un bouton « Passer au vote » mène au vote.

**Cas limites**
- Seuls des Civils et des Undercover en vie : tirage parmi eux tous.

### Req-6 — Vote collectif et élimination

Le groupe vote à voix haute ; une personne désigne dans l'app le joueur éliminé.

**Critères d'acceptation**
- L'écran de vote liste les joueurs en vie ; en toucher un ouvre la confirmation « Éliminer
  <nom> ? » OUI / NON.
- Un bouton « Égalité » permet de sélectionner au moins 2 joueurs ex aequo ; l'app tire l'éliminé
  au sort parmi eux et l'annonce, puis demande la même confirmation.
- Après « Égalité » et le tirage, NON ramène à l'écran de vote sans élimination.
- OUI élimine le joueur et révèle son rôle à tous (Civil, Undercover ou Mr. White) ; un joueur
  éliminé ne peut plus être désigné ni parler.
- Après l'élimination : si c'est un Mr. White → devinette (Req-7) ; sinon → test de victoire
  (Req-8).

**Cas limites**
- « Égalité » avec moins de 2 joueurs sélectionnés : tirage impossible, raison affichée.
- NON à la confirmation : aucun changement.

### Req-7 — Devinette de Mr. White

**Critères d'acceptation**
- Le Mr. White éliminé saisit un mot (1 à 30 caractères après normalisation).
- La réponse est juste si elle est égale au mot des Civils en ignorant la casse, les accents, les
  espaces de début/fin, et en réduisant les espaces internes multiples à un.
- Réponse juste : Mr. White gagne seul, la partie se termine (Req-8, victoire « Mr. White »).
- Réponse fausse : le mot des Civils n'est pas révélé ; test de victoire (Req-8).

**Cas limites**
- Saisie vide ou de plus de 30 caractères : refusée avec message, nouvelle saisie.
- « ÉLÉPHANT » pour « éléphant », « elephant » pour « éléphant » : justes. « éléphants » : faux.

### Req-8 — Fin de partie et victoire

**Critères d'acceptation**
- Après chaque élimination (et devinette ratée), dans cet ordre :
  1. plus aucun Undercover ni Mr. White en vie → victoire des **Civils** ;
  2. sinon, 1 seul Civil en vie (ou aucun) → victoire des **Infiltrés** ;
  3. sinon → nouveau tour de parole (Req-5).
- Écran de fin : camp gagnant, rôle et mot de chaque joueur, mot des Civils et des Undercover,
  points gagnés par joueur (calculés par le barème, Req-9), et deux actions : « Rejouer avec les
  mêmes joueurs » (préparation préremplie) et « Accueil ».

**Cas limites**
- Partie à 3 joueurs (2 Civils, 1 Undercover) : éliminer un Civil au 1er tour → victoire des
  Infiltrés.
- Dernier infiltré = Mr. White éliminé qui rate sa devinette → victoire des Civils.

### Req-9 — Points

**Critères d'acceptation**
- Victoire des Civils : 2 points à chaque Civil, éliminé ou non.
- Victoire des Infiltrés : 10 points à chaque Undercover **en vie** et 6 points à chaque
  Mr. White **en vie** ; un infiltré éliminé ne marque rien.
- Victoire de Mr. White (devinette juste) : 6 points au seul Mr. White qui a deviné.
- Camp perdant : 0 point.

**Cas limites**
- Partie abandonnée : aucun point (Req-12).
- Victoire des Infiltrés avec un Undercover éliminé au tour 1 : il marque 0.

### Req-10 — Enregistrement du résultat

**Critères d'acceptation**
- En fin de partie, un résultat est ajouté à l'historique : date (ISO 8601 UTC), joueurs (nom,
  rôle, éliminé au tour N ou survivant), paire de mots et mot des Civils, camp gagnant,
  éliminations par tour, Mr. White gagnant éventuel. Les points ne sont pas stockés : ils sont
  recalculés par le barème à l'affichage.
- L'historique garde les 200 parties les plus récentes ; au-delà, la plus ancienne est supprimée.
- La partie en cours est effacée une fois le résultat enregistré.

**Cas limites**
- 201e partie : la plus ancienne disparaît, la nouvelle est présente.
- Écriture refusée (quota dépassé) : message actionnable, l'écran de fin reste affiché et le
  résultat reste en mémoire ; nouvelle tentative possible.

### Req-11 — Reprise et robustesse du stockage

**Critères d'acceptation**
- Chaque transition de partie est enregistrée avant l'affichage de l'écran suivant.
- À l'ouverture, une partie en cours est reprise exactement à son état (joueur, tour, éliminés),
  carte éventuelle masquée.
- Une donnée stockée illisible ou non conforme est mise de côté sous
  `undercover:corrompu:<clé>:<horodatage>`, une erreur est journalisée (opération, clé, cause) et
  l'app démarre comme si la donnée était absente.

**Cas limites**
- Donnée d'un ancien `schemaVersion` : migrée ; version inconnue (plus récente) : mise de côté.

### Req-12 — Abandon de partie

**Critères d'acceptation**
- Depuis tout état de la partie sauf l'écran de fin, « Abandonner » demande confirmation, puis efface la partie en
  cours sans rien enregistrer dans l'historique et revient à l'accueil.

**Cas limites**
- NON à la confirmation : la partie continue à l'identique.

## Exigences non-fonctionnelles

- **Performance** : transition d'écran perçue < 100 ms sur un téléphone milieu de gamme (pas de
  calcul lourd) ; aucune requête réseau pendant une partie.
- **Sécurité** (modèle de menaces TM-01 à TM-12) : mot présent dans le DOM uniquement à l'état
  révélé ; masquage sur `visibilitychange` ; aucun `dangerouslySetInnerHTML` ; bornes de saisie
  (Req-1, Req-7) ; lecture tolérante du stockage (Req-11). Triche par les outils développeur
  acceptée (TM-13).
- **Compatibilité** : Safari iOS ≥ 16.4, Chrome Android ≥ 114 (dernières versions des 2 dernières
  années, support PWA), Firefox ≥ 115 ESR ; portrait 360×640 minimum ; tests e2e sur Chromium et
  WebKit.
- **Accessibilité** : WCAG 2.2 AA, cibles tactiles ≥ 44 px, fenêtres de confirmation focalisées et
  fermables au clavier (Échap = NON).
- **i18n** : tous les textes via les catalogues FR (EN : clés présentes, traduction ultérieure).

## Architecture

### Modèles / schémas

Contexte `partie` (domaine pur) :
- `Partie` : `id`, `joueurs: Joueur[]`, `paire: { motCivils, motUndercover }`, `etat`
  (machine à états), `tour: number`, `eliminations: { tour, joueurId }[]`.
- `Joueur` : `id`, `nom`, `role: 'civil' | 'undercover' | 'mrWhite'`, `elimine: boolean`.
- `ConfigurationRoles` : `{ undercover, mrWhite }` (Civils déduits).
- `ResultatDePartie` (contrat publié vers `historique`) : voir Req-10.

Stockage (`undercover:` + `schemaVersion: 1`) : `partieEnCours`, `joueursMemorises`,
`historique` (≤ 200), `pairesRecentes` (≤ 50 ids). Conventions (ids de paire, horodatages,
journal) : `docs/ARCHITECTURE.md`, « Conventions transverses ».

### Workflow

```mermaid
stateDiagram-v2
  [*] --> Preparation
  Preparation --> Distribution: lancer (3-20 joueurs, config valide)
  Distribution --> Distribution: confirmer identité / révéler / masquer (joueur suivant)
  Distribution --> Discussion: dernier joueur masqué
  Discussion --> Vote: passer au vote
  Vote --> Elimination: confirmer (ou tirage d'égalité + confirmer)
  Elimination --> DevinetteMrWhite: éliminé = Mr. White
  DevinetteMrWhite --> Terminee: réponse juste (victoire Mr. White)
  DevinetteMrWhite --> TestVictoire: réponse fausse
  Elimination --> TestVictoire: éliminé ≠ Mr. White
  Elimination --> [*]: abandonner
  DevinetteMrWhite --> [*]: abandonner
  TestVictoire --> Terminee: Civils ou Infiltrés gagnent
  TestVictoire --> Discussion: sinon (tour + 1)
  Terminee --> [*]: résultat enregistré
  Preparation --> [*]: abandonner
  Distribution --> [*]: abandonner
  Discussion --> [*]: abandonner
  Vote --> [*]: abandonner
```

### API

Aucune API HTTP (application sans back-end). Ports internes : `Aleatoire`, `Horloge`,
`DepotPartieEnCours`, `DepotHistorique`, `DepotJoueursMemorises`, `BanqueDeMots`.

## Scénarios

```gherkin
Feature: Jouer une partie complète d'Undercover

  Background:
    Given l'application est installée et ouverte, sans partie en cours

  # --- Liste de joueurs ---
  Scenario: Lancer une partie avec 5 joueurs
    Given la liste "Alice, Bruno, Chloé, David, Emma"
    When je lance la partie avec la répartition proposée
    Then la répartition est 3 Civils, 1 Undercover, 1 Mr. White      # [règle : table de répartition par défaut]
    And la liste est mémorisée pour la partie suivante

  Scenario: Liste préremplie par la partie précédente
    Given une partie a été lancée avec "Alice, Bruno, Chloé"
    When j'ouvre la préparation d'une nouvelle partie
    Then la liste contient "Alice, Bruno, Chloé" dans cet ordre

  Scenario: Refuser un nom en double
    Given la liste contient "Élodie"
    When j'ajoute "  elodie "
    Then le nom est refusé avec le message "Ce nom est déjà pris"   # [règle : unicité sans casse ni accents]

  Scenario: Refuser un nom trop long
    When j'ajoute un nom de 21 caractères
    Then le nom est refusé avec le message "20 caractères maximum"

  Scenario: Trop peu de joueurs
    Given la liste "Alice, Bruno"
    Then le bouton "Lancer" est désactivé avec la raison "3 joueurs minimum"   # [règle : 3 à 20 joueurs]

  Scenario: Borne haute de joueurs
    Given une liste de 20 joueurs
    Then l'ajout d'un joueur est désactivé avec la raison "20 joueurs maximum"

  Scenario: Nom contenant du HTML
    Given un joueur nommé "<b>Zoé</b>"
    When son nom est affiché sur un écran quelconque
    Then le texte "<b>Zoé</b>" apparaît littéralement et aucun élément HTML n'est créé

  Scenario: Quitter la préparation sans modification
    Given la préparation vient d'être ouverte et rien n'a changé
    When je touche "Retour"
    Then l'accueil s'affiche sans confirmation

  Scenario: Quitter la préparation après modification
    Given j'ai ajouté "Zoé" à la liste
    When je touche "Retour"
    Then la question "Quitter sans lancer ?" propose OUI et NON
    When je réponds OUI
    Then l'accueil s'affiche et la liste mémorisée est inchangée     # [règle : préparation non persistée avant « Lancer »]

  Scenario: Renoncer à quitter la préparation
    Given j'ai ajouté "Zoé" puis touché "Retour"
    When je réponds NON (ou appuie sur Échap)
    Then la préparation reste affichée avec "Zoé" dans la liste

  # --- Répartition ---
  Scenario Outline: Répartition proposée par défaut
    Given <n> joueurs
    Then la proposition est <u> Undercover et <w> Mr. White
    Examples:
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

  Scenario: Réglage invalide de la répartition
    Given 3 joueurs
    When je règle 1 Undercover et 1 Mr. White
    Then le lancement est refusé avec la raison "Il faut plus de Civils que d'infiltrés"   # [règle : Civils > infiltrés]

  Scenario: Aucun infiltré
    Given 6 joueurs
    When je règle 0 Undercover et 0 Mr. White
    Then le lancement est refusé avec la raison "Au moins 1 infiltré"

  # --- Distribution ---
  Scenario: Révéler son mot après confirmation
    Given la distribution a commencé et c'est le tour d'Alice, Civile, mot des Civils "chat"
    When Alice touche sa carte
    Then la fenêtre "Je confirme, je suis bien Alice" propose OUI et NON
    When elle répond OUI
    Then le mot "chat" est affiché                                  # [règle : révélation après confirmation explicite]

  Scenario: Refuser la confirmation
    Given c'est le tour d'Alice
    When Alice touche sa carte puis répond NON
    Then aucun mot n'est affiché et c'est toujours le tour d'Alice

  Scenario: Mr. White découvre son rôle
    Given c'est le tour de Bruno, Mr. White
    When Bruno confirme son identité
    Then le message "Tu es Mr. White" est affiché, sans aucun mot

  Scenario: Masquer et passer au joueur suivant
    Given le mot d'Alice est révélé
    When elle touche "J'ai mémorisé, masquer"
    Then aucun mot n'est présent à l'écran ni dans le DOM
    And c'est le tour du joueur suivant dans la liste

  Scenario: Masquage automatique en arrière-plan
    Given le mot d'Alice est révélé
    When l'application passe en arrière-plan puis revient
    Then la carte d'Alice est masquée et une nouvelle confirmation est demandée   # [règle : TM-02]

  Scenario: Rechargement pendant une révélation
    Given le mot d'Alice est révélé
    When l'application est rechargée
    Then la carte d'Alice est affichée masquée et le mot n'est pas dans le DOM    # [règle : TM-01]

  # --- Tour de parole ---
  Scenario: Premier joueur à parler
    Given un tour commence avec Alice (Civile), Bruno (Mr. White), Chloé (Undercover) en vie
    When l'aléatoire désigne Chloé
    Then l'ordre de parole affiché est "Chloé, Alice, Bruno"
    And Bruno n'est jamais désigné premier                          # [règle : Mr. White ne commence jamais]

  # --- Vote ---
  Scenario: Éliminer un joueur
    Given l'écran de vote avec Alice, Bruno, Chloé, David, Emma en vie
    When je touche David puis confirme "Éliminer David ?" par OUI
    Then David est éliminé et son rôle "Civil" est révélé
    And David n'apparaît plus parmi les joueurs à désigner

  Scenario: Égalité tirée au sort
    Given l'écran de vote
    When je choisis "Égalité", sélectionne Alice et Chloé, et l'aléatoire désigne Chloé
    Then l'app annonce "Chloé" et demande "Éliminer Chloé ?"       # [règle : égalité → tirage au sort parmi les ex aequo]

  Scenario: Refuser l'éliminé tiré au sort
    Given l'app a tiré Chloé après une égalité et demande "Éliminer Chloé ?"
    When je réponds NON
    Then l'écran de vote s'affiche et personne n'est éliminé

  Scenario: Égalité avec un seul joueur sélectionné
    When je choisis "Égalité" et ne sélectionne qu'Alice
    Then le tirage est impossible avec la raison "Sélectionne au moins 2 joueurs"

  # --- Mr. White ---
  Scenario: Mr. White devine juste
    Given le mot des Civils est "éléphant" et Bruno, Mr. White, vient d'être éliminé
    When Bruno saisit " ELEPHANT "
    Then Mr. White gagne seul et la partie est terminée            # [règle : comparaison sans casse, accents, espaces]
    And Bruno gagne 6 points et personne d'autre n'en gagne

  Scenario: Mr. White se trompe
    Given le mot des Civils est "éléphant" et Bruno, Mr. White, vient d'être éliminé
    When Bruno saisit "éléphants"
    Then le mot des Civils n'est pas révélé et la victoire est testée

  Scenario: Devinette vide
    When Mr. White valide une saisie vide
    Then la saisie est refusée et il peut recommencer

  # --- Victoire et points ---
  Scenario: Victoire des Civils
    Given le dernier infiltré en vie est l'Undercover Chloé
    When Chloé est éliminée
    Then les Civils gagnent et chaque Civil, éliminé ou non, gagne 2 points   # [règle : barème Civils]

  Scenario: Victoire des Infiltrés
    Given 2 Civils, 1 Undercover et 1 Mr. White sont en vie
    When un Civil est éliminé
    Then les Infiltrés gagnent                                      # [règle : 1 seul Civil en vie]
    And chaque Undercover en vie gagne 10 points, chaque Mr. White en vie 6 points, et les infiltrés éliminés 0   # [règle : seuls les infiltrés survivants marquent]

  Scenario: Partie à 3 joueurs perdue en un tour
    Given 3 joueurs : 2 Civils et 1 Undercover
    When un Civil est éliminé au premier tour
    Then les Infiltrés gagnent

  Scenario: Dernier infiltré Mr. White qui rate sa devinette
    Given Mr. White est le dernier infiltré en vie et vient d'être éliminé
    When sa devinette est fausse
    Then les Civils gagnent

  Scenario: Partie qui continue
    Given 3 Civils, 1 Undercover et 1 Mr. White sont en vie
    When un Civil est éliminé
    Then un nouveau tour de parole commence

  # --- Résultat, reprise, abandon ---
  Scenario: Enregistrer le résultat
    When une partie se termine
    Then un résultat avec date, joueurs, rôles, paire, éliminations par tour et camp gagnant est ajouté à l'historique, sans points stockés
    And il n'y a plus de partie en cours

  Scenario: Historique plein
    Given l'historique contient 200 parties
    When une partie se termine
    Then la plus ancienne est supprimée et l'historique contient toujours 200 parties   # [règle : 200 parties max]

  Scenario: Quota de stockage dépassé
    Given l'écriture dans le stockage échoue pour quota dépassé
    When une partie se termine
    Then un message propose de réessayer et l'écran de fin reste affiché

  Scenario: Reprendre une partie interrompue
    Given une partie est en cours au tour 2, écran de vote, David éliminé
    When l'application est fermée puis rouverte
    Then l'écran de vote du tour 2 s'affiche avec David éliminé

  Scenario: Donnée stockée corrompue
    Given la valeur "undercover:partieEnCours" est illisible
    When l'application démarre
    Then l'accueil s'affiche sans partie en cours
    And la valeur est déplacée sous "undercover:corrompu:partieEnCours:<horodatage>"
    And une erreur indiquant l'opération, la clé et la cause est journalisée

  Scenario: Abandonner une partie
    Given une partie est en cours
    When je choisis "Abandonner" et confirme
    Then la partie est effacée, rien n'est ajouté à l'historique et l'accueil s'affiche

  # --- Paire de mots ---
  Scenario: Attribution des mots de la paire
    Given la paire ("chat", "tigre") est tirée et l'aléatoire désigne "tigre" pour les Civils
    Then chaque Civil a "tigre", chaque Undercover a "chat", Mr. White n'a aucun mot

  Scenario: Pas de répétition récente
    Given la paire P a été jouée lors des 50 dernières parties et d'autres paires ne l'ont pas été
    When une partie est lancée
    Then la paire P n'est pas tirée
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Normalisation et validation des noms (Req-1) : `src/partie/domain/nomDeJoueur.test.ts::nom de joueur`, `src/partie/domain/preparation.test.ts::préparation d’une partie`, `src/ui/ecrans/Preparation.test.tsx::écran de préparation`, `src/historique/infrastructure/depotJoueursMemorises.test.ts::dépôt de la liste de joueurs mémorisée (undercover:joueursMemorises)`
- [x] Table de répartition par défaut et validation du réglage (Req-2) : `src/partie/domain/repartition.test.ts::répartition des rôles`, `src/partie/domain/preparation.test.ts::remet la proposition par défaut quand le nombre de joueurs change (ajout ou retrait)`
- [x] Attribution des rôles et des mots, aléatoire injecté (Req-2, Req-3) : `src/partie/domain/attribution.test.ts::attribution des rôles et des mots`, `src/partie/application/creerPartie.test.ts::créer une partie (lancement)`
- [x] Tirage sans répétition récente (Req-3) : `src/mots/domain/banqueDeMots.test.ts::choisirPaire`, `src/mots/application/tirerPaire.test.ts::tirerPaire`, `src/mots/infrastructure/depotPairesRecentes.test.ts::dépôt des paires jouées récemment (undercover:pairesRecentes)`
- [ ] Machine à états : transitions valides, refus des invalides (Req-4 à Req-8, Req-12) - Req-4 et refus journalisés couverts (`src/partie/domain/partie.test.ts`, `src/partie/application/actionsPartie.test.ts`) ; Req-5 à Req-8 à venir (F-001-3 à F-001-5)
- [ ] Ordre de parole, Mr. White jamais premier (Req-5)
- [ ] Égalité tirée au sort (Req-6)
- [ ] Comparaison de la devinette (Req-7)
- [ ] Conditions de victoire, dans l'ordre (Req-8)
- [ ] Barème de points (Req-9)
- [ ] Résultat et limite de 200 parties (Req-10)
- [ ] Persistance, reprise, migration, mise de côté des données corrompues, quota (Req-10, Req-11) - Req-11 couverte pour la distribution (`src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/partage/stockage/stockageVersionne.test.ts`) ; résultat et quota (Req-10) à venir (F-001-5)
- [x] Composants : confirmation d'identité, masquage sur `visibilitychange`, mot absent du DOM (Req-4) : `src/ui/ecrans/Distribution.test.tsx::lancement et distribution des mots`
- [x] Abandon : confirmé, refusé (NON, Échap), depuis la préparation, la distribution et le tour de parole (Req-12) : `src/ui/ecrans/Distribution.test.tsx::abandon de partie`, `src/partie/application/actionsPartie.test.ts::abandonner efface la partie en cours`

### E2E UI (`/e2e`)
- [ ] Partie complète jusqu'à la victoire des Civils (Chromium, WebKit)
- [x] Rechargement pendant une révélation : carte masquée (TM-01) : `e2e/distribution.spec.ts::rechargement pendant une révélation`
- [ ] Reprise d'une partie après fermeture - reprise en distribution couverte (`e2e/distribution.spec.ts::reprise d’une partie après fermeture`) ; reprise à l'écran de vote à venir (F-001-3)

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 90 % des lignes sur `src/partie/domain/` ; 80 % des lignes modifiées ailleurs
(seuil du projet).

## Notes

- Pièges : `Date.now`/`Math.random` interdits dans le domaine (script
  `validate_couches_convention.sh`) ; le mot ne doit pas survivre dans un état « masqué » sérialisé
  côté UI ; la comparaison sans accents utilise la normalisation Unicode (NFD + retrait des
  diacritiques).
- Arbitrages : règles tranchées le 2026-12-02 (ADR 001), dont : historique limité à 200 parties ;
  en victoire des Infiltrés, seuls les infiltrés en vie marquent (les Civils gagnants marquent
  tous, éliminés compris).
- À valider : aucun point ouvert.
