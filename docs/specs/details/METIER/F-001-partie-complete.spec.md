---
id: F-001
title: Jouer une partie complète
category: Metier
priority: Must-Have
complexity: Complexe
status: Livré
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

- ✅ Saisir 3 à 20 joueurs, liste mémorisée pour la partie suivante
- ✅ Répartir les rôles automatiquement, avec réglage possible avant le lancement
- ✅ Distribuer les mots en secret : chaque joueur choisit sa carte face cachée ; revoir son mot
  en cours de partie après confirmation d'identité
- ✅ Enchaîner tours de parole, vote collectif, élimination et devinette de Mr. White jusqu'à la victoire
- ✅ Enregistrer le résultat (avec les points) dans l'historique local et reprendre une partie interrompue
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
- Le retour du système (geste ou bouton retour d'Android) vaut « Retour » sur la préparation ;
  ailleurs hors partie, il ramène à l'accueil ; en partie et en fin de partie, il est sans effet
  (l'abandon reste confirmé, Req-12) - audit UX du 2026-12-04, constat 9.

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
  Mr. White) et au moins 2 Civils ; un réglage invalide empêche le lancement avec la raison
  affichée. « + » est désactivé dès qu'un infiltré de plus laisserait moins de 2 Civils (F-008,
  décision utilisateur du 2026-12-07).
- Autant d'infiltrés que de Civils, ou plus : conseil seulement, « Conseillé : plus de Civils que
  d'infiltrés », sans bloquer « Lancer » (F-008).
- Changer le nombre de joueurs remet la proposition par défaut correspondante.
- À l'ouverture de la préparation, la répartition et les rôles spéciaux (F-007) de la dernière
  partie lancée sont reproposés s'ils restent valides pour la liste préremplie ; sinon la
  proposition par défaut (audit UX du 2026-12-04, constat 29). Mémorisés au lancement, avec la
  liste ; absents ou illisibles : proposition par défaut, option rôles spéciaux désactivée.
- Au lancement, l'app n'attribue aucun rôle : elle dispose une carte face cachée par joueur, les
  rôles de la répartition étant mélangés au hasard sur ces cartes (port `Aleatoire`). Le rôle d'un
  joueur est celui de la carte qu'il choisit (Req-4) - décision utilisateur du 2026-12-03.

**Cas limites**
- 3 joueurs avec 1 Undercover et 1 Mr. White : invalide (1 seul Civil).
- 0 Undercover et 0 Mr. White : invalide.
- 6 joueurs, 2 Undercover et 1 Mr. White (3 Civils, 3 infiltrés) : valide, avec le conseil.
- 20 joueurs : 18 infiltrés valide (2 Civils, conseil) ; 19 infiltrés invalide (1 Civil).

### Req-3 — Tirage de la paire de mots

**Critères d'acceptation**
- Au lancement, une paire est tirée parmi la banque intégrée et les paires perso (F-002, livrée ;
  amendé le 2026-12-11 : « ensemble vide tant qu'elle n'est pas livrée » retiré).
- L'un des deux mots de la paire, tiré au hasard, devient le mot des Civils ; l'autre celui des
  Undercover. Mr. White n'a pas de mot.
- Une paire jouée lors des 50 dernières parties n'est pas retirée tant qu'il reste des paires non
  jouées récemment. Une paire compte comme jouée dès le lancement, même si la partie est
  ensuite abandonnée.
- Une paire est identifiée par ses 2 mots normalisés et triés : la paire (« Chat », « tigre ») et
  (« tigre », « chat ») sont la même.
- Amendé le 2026-12-11 (F-016, F-017, ADR 004) : les candidates dépendent de la section « Mots »
  de la préparation (filtres de catégories et de niveau, ou « Seulement mes paires ») ; la règle
  anti-répétition s'applique aux candidates retenues.

**Cas limites**
- Toutes les paires jouées récemment : tirage parmi toutes les paires.
- Banque intégrée illisible : impossible en production (fichier embarqué) ; si elle est vide, le
  lancement est refusé avec une erreur journalisée.

### Req-4 — Distribution confidentielle des mots (choix d'une carte)

Chaque joueur, dans un ordre tiré au sort au lancement (F-010, décision utilisateur du
2026-12-07), prend le téléphone, choisit une carte face cachée et découvre son mot (décision
utilisateur du 2026-12-03 : le joueur choisit sa carte, l'app ne lui attribue pas de rôle ; pas
de confirmation d'identité à la distribution).

**Critères d'acceptation**
- L'ordre de choix des cartes est une permutation des joueurs tirée au sort au lancement (port
  `Aleatoire`), enregistrée avec la partie ; il est sans effet sur l'ordre de parole (Req-5). Une
  partie enregistrée avant F-010, sans cet ordre, se distribue dans l'ordre de la liste.
- À chaque nouveau joueur, et à l'ouverture de l'écran (rechargement compris), une pop-up modale
  affiche son prénom en grand, « C'est ton tour » et le bouton « C'est moi » ; les cartes restent
  inactives tant qu'elle est ouverte, et seul « C'est moi » la ferme (ni Échap ni le retour du
  système) - UX-011, décision utilisateur du 2026-12-07.
- L'écran annonce « Au tour de <nom> : choisis une carte » et dispose autant de cartes face cachée
  que de joueurs, sans nom ni indice de rôle ; les cartes déjà prises sont grisées, inactives et
  portent les 3 premières lettres du prénom suivies d'un point (« Clément » → « Clé. ») ; un
  prénom de 3 lettres ou moins reste entier (décisions utilisateur du 2026-12-03).
- Toucher une carte libre la retourne : elle affiche le mot de son rôle (Civil, Undercover) ou
  « Tu es Mr. White » (sans mot) ; cette carte devient celle du joueur dont c'est le tour.
- Toucher la carte retournée la recache : elle devient grisée et c'est au tour du joueur suivant
  dans l'ordre tiré.
- Pendant qu'une carte est retournée, aucune autre carte n'est active.
- Le mot n'est présent à l'écran (et dans le DOM) que tant que la carte est retournée.
- Si la page passe en arrière-plan pendant qu'une carte est retournée, la carte se recache ; au
  retour, c'est toujours le tour du même joueur et seule sa carte est active, pour la retourner à
  nouveau.
- Après le dernier joueur, on passe au tour de parole.

**Cas limites**
- Rechargement de l'app pendant qu'une carte est retournée : retour au même joueur, sa carte
  cachée (seule active).
- Double tap rapide sur une carte : une seule carte prise, aucun saut de joueur.

### Req-13 — Revoir son mot pendant la partie

Une fois les mots distribués, chaque joueur peut revoir son mot (décision utilisateur du
2026-12-03).

**Critères d'acceptation**
- Pendant le tour de parole (pas au vote : décision utilisateur du 2026-12-03), une tuile par joueur (son nom, face cachée) est affichée : ce sont les cartes numérotées de l'ordre de parole (Req-5).
- Toucher sa tuile ouvre « Je confirme, je suis bien <nom> » OUI / NON ; OUI retourne la tuile
  (mot ou « Tu es Mr. White »), NON ou Échap ne révèle rien.
- Toucher la tuile retournée la recache ; une seule tuile retournée à la fois.
- La tuile se recache si la page passe en arrière-plan ; une tuile retournée n'est jamais
  enregistrée : un rechargement la restitue cachée.

**Cas limites**
- Tuile d'un joueur éliminé : rôle révélé à tous (Req-6), plus de confirmation nécessaire (F-001-3).

### Req-5 — Tour de parole

**Critères d'acceptation**
- Au 1er tour, l'app tire au sort le premier joueur à parler parmi les joueurs en vie, jamais
  un Mr. White. Aux tours suivants, le premier à parler est le voisin de gauche du joueur éliminé
  au vote : le joueur en vie qui le suit dans la liste, en bouclant, Mr. White compris ; après une
  vengeance (F-007), compté depuis le Vengeur (F-009, décision utilisateur du 2026-12-07).
- L'app affiche l'ordre de parole : les joueurs en vie à partir du premier, dans
  l'ordre de la liste, en bouclant - une carte par joueur, numéro d'ordre en grand (1, 2, 3…) et
  prénom dessous ; les éliminés suivent, sans numéro, avec leur rôle (décision utilisateur du
  2026-12-03). Ces cartes sont celles qui permettent de revoir son mot (Req-13).
- Les rôles ne sont jamais affichés pendant le tour de parole.
- Un bouton « Passer au vote » mène au vote.

**Cas limites**
- Seuls des Civils et des Undercover en vie : tirage parmi eux tous.
- Voisin de l'éliminé déjà éliminé (Fantôme compris) : sauté. Éliminé en fin de liste : le premier
  de la liste. Mr. White qui rate sa devinette : son voisin commence.

### Req-6 — Vote collectif et élimination

Le groupe vote à voix haute ; une personne désigne dans l'app le joueur éliminé.

**Critères d'acceptation**
- L'écran de vote présente une carte par joueur en vie (3 par rangée sur téléphone) ; en toucher
  une ouvre la confirmation « Éliminer <nom> ? » OUI / NON.
- Une carte « Égalité », la plus grande de l'écran, permet de sélectionner au moins 2 joueurs ex aequo (une carte par joueur, touchée pour la cocher ou la décocher) ; l'app tire l'éliminé
  au sort parmi eux et l'annonce, puis demande la même confirmation.
- Après « Égalité » et le tirage, NON ramène à l'écran de vote sans élimination.
- Désigner puis révéler (F-015, amendement du 2026-12-11) : la confirmation « Éliminer <nom> ? »
  est remplacée par l'écran « désigné » (carte face cachée, « Révéler son rôle » / « Annuler ») ;
  après un tirage, il porte « Tiré au sort parmi les ex aequo » et « Annuler » vaut l'ancien NON
  (`details/METIER/F-015-designer-puis-reveler.spec.md`).
- Option « Revote entre les ex aequo » cochée au lancement (F-019, amendement du 2026-12-11) : sans
  Justicier en vie, l'égalité ouvre un revote entre les ex aequo au lieu du tirage ; une nouvelle
  égalité au revote est tirée au sort (`details/METIER/F-019-revote-ex-aequo.spec.md`).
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
- Écran de fin : camp gagnant, mot des Civils et des Undercover (une seule fois, en tête), une
  carte par joueur - prénom, points gagnés (barème, Req-9), rôle -, ceux qui ont marqué des points
  d'abord, marqués « Gagnant » (UX-001, UX-010), et deux actions : « Rejouer avec les
  mêmes joueurs » (nouvelle partie lancée directement : même liste, même ordre, même répartition
  des rôles ; si le lancement échoue, préparation préremplie avec le message) et « Accueil »
  (décision utilisateur du 2026-12-03).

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
  résultat reste en mémoire ; nouvelle tentative possible, ou « Continuer sans enregistrer »
  après confirmation (« Le résultat de cette partie sera perdu. ») : partie effacée, rien
  d'enregistré, retour à l'accueil (décision utilisateur du 2026-12-03).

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
- **Mobile first** (téléphone passé de main en main, retour utilisateur du 2026-12-03) : à
  360×640, cartes de distribution 3 par rangée (choix utilisateur), au moins 96 × 128 px, carte retournée d'au
  moins 280 px de haut ; la consigne « Au tour de … » reste visible au changement de joueur ;
  chaque nouvel écran repart en haut (titre visible) ; la carte retournée et la tuile revue
  s'affichent en surbrillance par-dessus l'écran (voile), sans décaler les autres cartes.
- **i18n** : tous les textes via les catalogues FR (EN : clés présentes, traduction ultérieure).

## Architecture

### Modèles / schémas

Contexte `partie` (domaine pur) :
- `Partie` : `id`, `joueurs: Joueur[]`, `cartes: Carte[]`, `paire: { motCivils, motUndercover }`,
  `etat` (machine à états), `tour: number`, `eliminations: { tour, joueurId }[]`.
- `Carte` : `role: 'civil' | 'undercover' | 'mrWhite'`, `joueurId: string | null` (null tant
  qu'elle n'est pas choisie). Le rôle d'un joueur est celui de sa carte.
- `Joueur` : `id`, `nom`, `elimine: boolean`.
- `ConfigurationRoles` : `{ undercover, mrWhite }` (Civils déduits).
- `ResultatDePartie` (contrat publié vers `historique`) : voir Req-10.

Stockage (`undercover:` + `schemaVersion: 1`) : `partieEnCours`, `joueursMemorises`, `reglagesMemorises`,
`historique` (≤ 200), `pairesRecentes` (≤ 50 ids). Conventions (ids de paire, horodatages,
journal) : `docs/ARCHITECTURE.md`, « Conventions transverses ».

### Workflow

Amendé le 2026-12-11 (diagramme aligné sur `src/partie/domain/partie.ts`) : distribution par
carte (Req-4, F-010, UX-011), désignation puis révélation (F-015), revote entre les ex aequo
(F-019). `Preparation` n'est pas un état persisté de la partie ; `TestVictoire` est un calcul,
pas un état. Les états et transitions des rôles spéciaux (choix du Justicier, vengeance, lié
emporté) sont décrits par F-007. L'abandon efface la partie en cours depuis tout état non
terminé. Version initiale (2026-12-02) : « confirmer identité / révéler / masquer » à la
distribution et « confirmer » du vote à l'élimination, remplacés.

```mermaid
stateDiagram-v2
  [*] --> Preparation
  Preparation --> Distribution: lancer (3-20 joueurs, config valide)
  Distribution --> Distribution: « C'est moi », choix d'une carte, mot lu, carte recachée (joueur suivant)
  Distribution --> Discussion: carte du dernier joueur recachée
  Discussion --> Vote: passer au vote
  Vote --> Designation: désigner un joueur, ou tirage d'égalité
  Vote --> Vote: égalité avec l'option de revote (revote entre les ex aequo, F-019) ; retour au vote
  Designation --> Vote: annuler (au revote si la désignation vient du revote)
  Designation --> Elimination: révéler
  Elimination --> DevinetteMrWhite: continuer, éliminé = Mr. White
  DevinetteMrWhite --> Terminee: réponse juste (victoire Mr. White)
  DevinetteMrWhite --> TestVictoire: réponse fausse
  Elimination --> TestVictoire: continuer, éliminé ≠ Mr. White
  TestVictoire --> Terminee: Civils ou Infiltrés gagnent
  TestVictoire --> Discussion: sinon (tour + 1)
  Terminee --> [*]: résultat enregistré
  Preparation --> [*]: abandonner
  Distribution --> [*]: abandonner
  Discussion --> [*]: abandonner
  Vote --> [*]: abandonner
  Designation --> [*]: abandonner
  Elimination --> [*]: abandonner
  DevinetteMrWhite --> [*]: abandonner
```

### API

Aucune API HTTP (application sans back-end). Ports internes : `Aleatoire`, `Horloge`,
`DepotPartieEnCours`, `DepotHistorique`, `DepotJoueursMemorises`, et le chargeur des paires
candidates du contexte `mots` (dépendance `chargerCandidates` de `creerPartie` et `tirerPaire`,
construite par `creerChargeurCandidates`). Amendé le
2026-12-11 : le port `BanqueDeMots` de la version initiale n'a pas été créé ; la banque intégrée
et les paires perso (F-002) passent par ce chargeur.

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

  Scenario: Moins de 2 Civils impossible
    Given 3 joueurs (1 Undercover, 2 Civils)
    Then "Undercover : un de plus" et "Mr. White : un de plus" sont désactivés   # [règle : au moins 2 Civils, F-008]

  Scenario: Répartition déséquilibrée conseillée, non bloquante
    Given 6 joueurs
    When je règle 2 Undercover et 1 Mr. White
    Then "Conseillé : plus de Civils que d'infiltrés" s'affiche
    And "Lancer" reste actif                                          # [règle : conseil seulement, F-008]

  Scenario: Aucun infiltré
    Given 6 joueurs
    When je règle 0 Undercover et 0 Mr. White
    Then le lancement est refusé avec la raison "Au moins 1 infiltré"

  # --- Distribution ---
  Scenario: Pop-up du joueur avant le choix de sa carte
    Given la distribution commence et l'ordre tiré désigne Chloé en premier
    Then une pop-up affiche "Chloé" en grand et "C'est ton tour", les cartes sont inactives
    When Chloé touche "C'est moi"
    Then la pop-up se ferme et Chloé choisit sa carte                # [règle : UX-011, F-010]

  Scenario: Choisir une carte et découvrir son mot
    Given la distribution a commencé avec 5 cartes face cachée et c'est le tour d'Alice
    When Alice touche la carte 3, qui porte le rôle Civil, mot des Civils "chat"
    Then la carte 3 se retourne et affiche "chat"                   # [règle : le joueur choisit sa carte]
    And la carte 3 est celle d'Alice

  Scenario: Mr. White découvre son rôle
    Given c'est le tour de Bruno
    When Bruno touche une carte qui porte le rôle Mr. White
    Then la carte affiche "Tu es Mr. White", sans aucun mot

  Scenario: Recacher la carte et passer au joueur suivant
    Given la carte d'Alice est retournée
    When Alice touche la carte
    Then la carte est grisée, porte "Ali." et aucun mot n'est présent à l'écran ni dans le DOM
    And c'est le tour du joueur suivant dans l'ordre tiré, qui ne peut choisir qu'une carte libre

  Scenario: Masquage automatique en arrière-plan
    Given la carte d'Alice est retournée
    When l'application passe en arrière-plan puis revient
    Then la carte est cachée, c'est toujours le tour d'Alice et seule sa carte est active   # [règle : TM-02]

  Scenario: Rechargement pendant qu'une carte est retournée
    Given la carte d'Alice est retournée
    When l'application est rechargée
    Then la carte d'Alice est cachée et le mot n'est pas dans le DOM    # [règle : TM-01]

  Scenario: Revoir son mot pendant le tour de parole
    Given les mots sont distribués et Alice a le mot "chat"
    When Alice touche sa tuile et confirme "Je confirme, je suis bien Alice" par OUI
    Then sa tuile affiche "chat"
    When elle touche sa tuile
    Then la tuile est cachée et "chat" n'est plus dans le DOM

  # --- Tour de parole ---
  Scenario: Premier joueur à parler au 1er tour
    Given le 1er tour commence avec Alice (Civile), Bruno (Mr. White), Chloé (Undercover) en vie
    When l'aléatoire désigne Chloé
    Then l'ordre de parole affiché est "Chloé, Alice, Bruno"
    And Bruno n'est jamais désigné premier au 1er tour              # [règle : Mr. White ne commence pas le 1er tour]

  Scenario: Premier joueur à parler après une élimination
    Given Alice, Bruno, Chloé, David, Emma dans cet ordre, Emma Mr. White
    When David est éliminé au vote et la partie continue
    Then au tour suivant, Emma parle en premier                     # [règle : voisin de gauche, Mr. White compris, F-009]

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
    Then le tirage est impossible avec la raison "Sélectionnez au moins 2 joueurs"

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
- [x] Réglages de la dernière partie reproposés (Req-2) : `src/partie/domain/preparationRolesSpeciaux.test.ts::réglages de la dernière partie lancée (audit 2026-12-04, constat 29)`, `src/ui/AuditUxUi.test.tsx::constat 29 : réglages de la dernière partie reproposés`
- [x] Retour du système (Req-1) : `src/ui/AuditUxUi.test.tsx::constat 9 : bouton retour du système`, `e2e/ergonomie.spec.ts::retour du navigateur : ramène à l’accueil hors partie, sans effet en partie`
- [x] Attribution des rôles et des mots, aléatoire injecté (Req-2, Req-3) : `src/partie/domain/attribution.test.ts::cartes, joueurs et mots de la partie`, `src/partie/application/creerPartie.test.ts::créer une partie (lancement)`
- [x] Tirage sans répétition récente (Req-3) : `src/mots/domain/banqueDeMots.test.ts::choisirPaire`, `src/mots/application/tirerPaire.test.ts::tirerPaire`, `src/mots/infrastructure/depotPairesRecentes.test.ts::dépôt des paires jouées récemment (undercover:pairesRecentes)`
- [x] Machine à états : transitions valides, refus des invalides (Req-4 à Req-8, Req-12) : `src/partie/domain/partie.test.ts::machine à états de la partie`, `src/partie/domain/partieVote.test.ts::tour de parole, vote, élimination et victoire`, `src/partie/application/actionsPartie.test.ts::actions sur la partie en cours`
- [x] Ordre de parole, Mr. White jamais premier au 1er tour (Req-5) : `src/partie/domain/regles.test.ts::règles du tour de parole et de la victoire`, `src/ui/ecrans/TourDeVote.test.tsx::tour de parole`
- [x] Tours suivants ouverts par le voisin de gauche de l'éliminé (Req-5, F-009) : `src/partie/domain/partieVote.test.ts::premier à parler après une élimination : voisin de gauche (F-009)`, `src/ui/ecrans/TourDeVote.test.tsx::la partie continue : tour 2 ouvert par le voisin de l’éliminée, qui ne parle plus ni n’est désignable`
- [x] Répartition : au moins 2 Civils, déséquilibre conseillé (Req-2, F-008) : `src/partie/domain/repartition.test.ts::repartitionDesequilibree (F-008 : conseil, non bloquant)`, `src/ui/ecrans/Preparation.test.tsx::conseille plus de Civils que d’infiltrés sans bloquer « Lancer »`
- [x] Ordre de distribution tiré au sort, enregistré (Req-4, F-010) : `src/partie/domain/attribution.test.ts::ordre de choix des cartes (F-010)`, `src/partie/infrastructure/depotPartieEnCours.test.ts::ordre de distribution (F-010)`
- [x] Pop-up « C'est ton tour » (Req-4, UX-011) : `src/ui/ecrans/Distribution.test.tsx::pop-up « C’est ton tour » avant le choix de la carte (UX-011)`
- [x] Égalité tirée au sort (Req-6) : `src/partie/domain/partieVote.test.ts::tour de parole, vote, élimination et victoire`, `src/ui/ecrans/TourDeVote.test.tsx::vote et élimination`
- [x] Comparaison de la devinette (Req-7) : `src/partie/domain/devinette.test.ts::devinette de Mr. White`, `src/ui/ecrans/Devinette.test.tsx::devinette de Mr. White`
- [x] Conditions de victoire, dans l'ordre (Req-8) : `src/partie/domain/regles.test.ts::règles du tour de parole et de la victoire`, `src/ui/ecrans/TourDeVote.test.tsx::fin de partie`
- [x] Barème de points (Req-9) : `src/classement/domain/bareme.test.ts::barème de points`, `src/ui/ecrans/Fin.test.tsx::points et enregistrement du résultat`
- [x] Résultat et limite de 200 parties (Req-10) : `src/partie/domain/resultat.test.ts::résultat d’une partie terminée`, `src/historique/domain/resultatDePartie.test.ts::historique des résultats`, `src/historique/infrastructure/depotHistorique.test.ts::dépôt de l’historique (undercover:historique)`
- [x] Persistance, reprise, migration, mise de côté des données corrompues, quota (Req-10, Req-11) : `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/partage/stockage/stockageVersionne.test.ts`, `src/partie/application/enregistrerFin.test.ts::enregistrement de la fin de partie`, `src/ui/ecrans/Fin.test.tsx::points et enregistrement du résultat`, `src/ui/Reprise.test.tsx::reprise d’une partie à chaque état`, `src/ui/Reprise.test.tsx::partie en cours corrompue`
- [x] Actions de fin de partie : « Rejouer avec les mêmes joueurs », « Accueil » (Req-8) : `src/ui/ecrans/Fin.test.tsx::actions de fin de partie`
- [x] Composants : choix et retournement d'une carte, masquage sur `visibilitychange`, mot absent du DOM (Req-4) : `src/ui/ecrans/Distribution.test.tsx::lancement et distribution des mots`
- [x] Revoir son mot pendant la partie : tuiles, confirmation d'identité, masquage, jamais enregistré (Req-13) : `src/ui/ecrans/Distribution.test.tsx::revoir son mot pendant la partie` ; absentes du vote : `src/ui/ecrans/TourDeVote.test.tsx::vote et élimination`
- [x] Abandon : confirmé, refusé (NON, Échap), depuis la distribution, le tour de parole, le vote et l'élimination ; absent en fin de partie et sur la préparation, quittée par « Retour » (Req-12, UX-003) : `src/ui/ecrans/Distribution.test.tsx::abandon de partie`, `src/ui/ecrans/TourDeVote.test.tsx::abandon et reprise pendant le jeu`, `src/partie/application/actionsPartie.test.ts::abandonner efface la partie en cours`

### E2E UI (`/e2e`)
- [x] Partie complète jusqu'à la victoire des Civils (Chromium, WebKit) : `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` (points affichés, « Rejouer »)
- [x] Rechargement pendant qu'une carte est retournée : carte cachée (TM-01) : `e2e/distribution.spec.ts::rechargement pendant qu’une carte est retournée`
- [x] Reprise d'une partie après fermeture (Chromium, WebKit) : `e2e/distribution.spec.ts::reprise d’une partie après fermeture`, `e2e/distribution.spec.ts::tour 2 ouvert par le voisin de l’éliminé ; après fermeture au vote, l’éliminé n’est plus désignable`
- [x] Pop-up du joueur, prénom de 20 caractères à 360 px, deux thèmes (UX-011) : `e2e/distribution.spec.ts::pop-up « C’est ton tour »`
- [x] Ordre de distribution tiré au sort (F-010) : `e2e/distribution.spec.ts::l’ordre de choix des cartes est tiré au sort`
- [x] Répartition déséquilibrée lancée avec le conseil (F-008) : `e2e/distribution.spec.ts::répartition déséquilibrée : un conseil s’affiche, la partie se lance quand même`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 90 % des lignes sur `src/partie/domain/` ; 80 % des lignes modifiées ailleurs
(seuil du projet).

## Notes

- Rôles spéciaux (F-007, ADR 002) : quand l'option est active, Req-6 (égalité : le Justicier en vie
  choisit à la place du tirage) et Req-8 (test de victoire après la vengeance du Vengeur) sont
  amendées par `details/METIER/F-007-roles-speciaux.spec.md`. Sans l'option, F-001 s'applique seule.
- Pièges : `Date.now`/`Math.random` interdits dans le domaine (script
  `validate_couches_convention.sh`) ; le mot ne doit pas survivre dans un état « masqué » sérialisé
  côté UI ; la comparaison sans accents utilise la normalisation Unicode (NFD + retrait des
  diacritiques).
- Arbitrages du 2026-12-03 (utilisateur, après essai de F-001-2) : distribution par choix d'une
  carte face cachée, sans confirmation d'identité (risque TM-03 accepté : un joueur qui touche une
  carte hors de son tour découvre un mot) ; revoir son mot pendant la partie avec confirmation
  (Req-13).
- Arbitrages : règles tranchées le 2026-12-02 (ADR 001), dont : historique limité à 200 parties ;
  en victoire des Infiltrés, seuls les infiltrés en vie marquent (les Civils gagnants marquent
  tous, éliminés compris).
- À valider : aucun point ouvert.
