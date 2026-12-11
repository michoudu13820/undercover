---
id: F-023
title: Renommer ou fusionner un joueur du classement (réécriture de l'historique)
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [F-003, F-004, NF-005]
---

# F-023 — Renommer / fusionner un joueur

## Contexte

- Situation actuelle : le classement (F-004) regroupe les parties d'un joueur par son nom, sans
  casse ni accents ; « Max » et « Maxime », ou une faute de frappe, font deux lignes. Le seul
  recours est d'effacer tout l'historique (F-003 Req-3). La liste des joueurs mémorisés (dernière
  partie lancée) reprend les noms tels quels à la préparation.
- Problème identifié : réunir les points d'un même joueur saisi sous deux noms, sans sacrifier
  l'historique (fiche `docs/specs/proposals/renommer-fusionner-joueur.md`).
- Décision de l'utilisateur (2026-12-10) : **réécriture de l'historique** (pas de table d'alias),
  **confirmée**, avec un **export proposé avant**. Décision consignée dans l'ADR 003.
- Les autres questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- F-021 (statistiques et titres) ouvrira la même **fiche joueur** depuis le classement : F-023 la
  crée avec les actions, F-021 l'enrichit.
- Références : `docs/CONTEXT.md` (Joueur, Classement, Fiche joueur, Renommage, Fusion), ADR 003,
  specs F-001 (Req-1, unicité des noms), F-003, F-004, F-020 (onglets du classement), F-024
  (« Exporter d'abord »), NF-005.

## Objectifs

- ✅ Ouvrir la fiche d'un joueur en le touchant dans le classement
- ✅ Renommer un joueur dans tout l'historique
- ✅ Fusionner deux lignes du classement en une
- ✅ Refuser une fusion entre deux personnes qui ont joué la même partie
- ✅ Proposer un export avant toute réécriture, et confirmer
- 🚫 Hors périmètre : annuler une fusion (seul l'import d'un export antérieur la défait) ;
  séparer après coup deux homonymes ; profils de joueurs, avatars ; renommer la partie en cours ;
  modifier les paires perso

## Exigences fonctionnelles

### Req-1 — Fiche joueur

**Critères d'acceptation**
- Dans l'écran Classement ouvert **depuis l'accueil**, chaque carte de joueur (onglet « Depuis
  toujours » comme « Ce soir », F-020) est un bouton qui ouvre la **fiche joueur** : nom, points,
  parties et victoires **depuis toujours**, puis les boutons « Renommer » et « Fusionner avec… ».
- « Retour » ramène au classement, sur l'onglet quitté.

**Cas limites**
- Classement ouvert par le raccourci « Bilan de la soirée » (F-020 Req-6, depuis la fin ou la
  préparation) : la fiche s'ouvre sans « Renommer » ni « Fusionner avec… » (une préparation ou un
  résultat affiché garderait l'ancien nom).
- Classement vide : aucune fiche.

### Req-2 — Renommer

**Critères d'acceptation**
- « Renommer » ouvre un champ prérempli du nom actuel, validé comme un nom de joueur (F-001
  Req-1) : normalisé, 1 à 20 caractères ; messages « Le nom ne peut pas être vide », « 20
  caractères maximum ».
- Nouveau nom **de même clé** (même nom sans casse ni accents, ex. « max » → « Max ») :
  correction d'orthographe, appliquée à toutes les parties du joueur.
- Nouveau nom d'une **autre clé, absente** du classement : renommage.
- Nouveau nom dont la clé est **celle d'un autre joueur** du classement : l'app propose la fusion
  (« Maxime existe déjà : fusionner Max avec Maxime ? ») et suit Req-3.
- Avant d'écrire : confirmation (Req-4).
- Effet : dans **toutes les parties de l'historique**, chaque joueur dont le nom a la clé de
  l'ancien nom prend le nouveau nom ; la **liste des joueurs mémorisés** suit (même règle).
  Points, parties, victoires inchangés ; le classement et l'historique affichent le nouveau nom.

**Cas limites**
- Nom identique à l'actuel (même texte) : « Renommer » est désactivé, rien n'est écrit.
- Nom contenant du HTML : accepté comme texte s'il respecte les bornes, affiché littéralement.
- Joueur présent dans les 200 parties : toutes réécrites.

### Req-3 — Fusionner

**Critères d'acceptation**
- « Fusionner avec… » liste les autres joueurs du classement (nom, parties) ; en choisir un
  propose « Les parties de <source> seront comptées pour <cible>. » ; le nom gardé est celui de
  la **cible** (orthographe affichée au classement).
- Effet : dans toutes les parties, la source prend le nom de la cible ; la liste mémorisée suit ;
  le classement n'a plus qu'une ligne, cumul des points, parties et victoires.
- **Refus** si la source et la cible figurent **dans une même partie** (deux personnes réelles) :
  « Max et Maxime ont joué ensemble le <date> : ce sont deux joueurs différents. » ; rien n'est
  écrit.

**Cas limites**
- Classement d'un seul joueur : « Fusionner avec… » désactivé, raison « Aucun autre joueur ».
- Liste mémorisée contenant la source et la cible : la source y est retirée (une seule entrée,
  à la place de la cible), l'ordre des autres est gardé.
- Le même refus s'applique au renommage vers la clé d'un autre joueur (Req-2).

### Req-4 — Confirmation et export proposé

**Critères d'acceptation**
- Toute réécriture passe par une confirmation qui dit l'effet et son caractère définitif : titre
  « Renommer Max en Maxime ? » ou « Fusionner Max avec Maxime ? », détail « <n> parties seront
  modifiées. Cette action ne peut pas être annulée. ».
- Trois boutons : « Exporter d'abord » (export NF-005, confirmation laissée ouverte, même règle
  que F-024 Req-5), « Oui », « Non » (ou Échap : rien n'est écrit).
- Succès : retour à la fiche du joueur (nouveau nom), message « <n> parties mises à jour. ».

**Cas limites**
- Écriture de l'historique refusée par le stockage (quota) : message actionnable « Impossible
  d'enregistrer la modification : espace de stockage plein. », historique inchangé ; erreur
  journalisée (opération `historique.renommerJoueur`, objet `historique`, cause chaînée,
  corrélation `app`, **sans aucun nom**).
- Écriture de la liste mémorisée refusée alors que l'historique est écrit : modification gardée,
  erreur journalisée (`joueurs.renommerMemorises`), message non bloquant ; la préparation
  proposera l'ancien nom, que le groupe peut corriger.

### Req-5 — Effets sur les autres écrans et l'export

**Critères d'acceptation**
- Historique (F-003) : le détail des parties affiche les nouveaux noms.
- Bilan de soirée (F-020) : calculé sur l'historique réécrit.
- Export (NF-005) : exporte les noms réécrits ; format inchangé.
- Import d'une sauvegarde antérieure : les parties déjà présentes (même identifiant) ne sont pas
  réimportées et gardent le nouveau nom ; les parties absentes arrivent avec leurs anciens noms
  (le groupe peut renommer de nouveau).
- Partie en cours : non concernée (le classement ne s'ouvre pas pendant une partie).

**Cas limites**
- Paires perso, réglages, préférences : jamais modifiés.

### Req-6 — Textes FR / EN

**Critères d'acceptation**
- Tous les textes de Req-1 à Req-5 en clés `fr.json` / `en.json`, nombres accordés (« 1 partie
  sera modifiée », « 3 parties seront modifiées »).
- EN : « Rename », « Merge with… », « Export first ».

**Cas limites**
- Changement de langue fiche ouverte : fiche conservée, textes traduits.

## Exigences non-fonctionnelles

- **Performance** : réécriture de 200 parties de 20 joueurs et écriture synchrone en < 200 ms ;
  aucun indicateur de chargement.
- **Sécurité / intégrité** : écriture de l'historique en **une seule écriture** (tout ou rien),
  après validation par la garde `estHistorique` ; identifiants de parties et de joueurs jamais
  modifiés ; aucun nom dans le journal (prénoms = données personnelles) ; RG-9.
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640) ; e2e Chromium et WebKit ; aucune API nouvelle.
- **Accessibilité** : cartes du classement en boutons avec nom accessible (« Fiche de Max »),
  confirmations focalisées, Échap = Non, cibles ≥ 44 px.

## Architecture

### Modèles / schémas

ADR 003 : réécriture de l'historique, pas de table d'alias.
- Aucun champ nouveau : `ResultatDePartie.joueurs[].nom` est réécrit ; `id` des joueurs et des
  parties inchangés ; pas de montée de `schemaVersion`.
- Liste des joueurs mémorisés : noms réécrits, doublons de clé retirés.

### Workflow

- Domaine pur (`src/historique/domain/`) : `renommerJoueur(historique, cleSource, nouveauNom)` et
  `fusionnerJoueurs(historique, cleSource, cleCible)` → historique réécrit + nombre de parties
  modifiées, ou refus `memePartie` (avec la date de la première partie commune) ; même clé de
  joueur que `calculerClassement` (une seule fonction partagée).
- Application : cas d'usage qui lit, réécrit, écrit l'historique puis la liste mémorisée.
- UI : cartes du classement cliquables, fiche joueur, champ de renommage, liste de fusion,
  confirmation avec « Exporter d'abord ».

```mermaid
flowchart LR
  C[Classement] --> F[Fiche joueur]
  F --> R[Renommer : nom saisi]
  F --> M[Fusionner avec… : cible choisie]
  R -- clé d'un autre joueur --> M
  R --> K{Confirmation}
  M --> P{Même partie ?}
  P -- oui --> X[Refus, rien écrit]
  P -- non --> K
  K -- Exporter d'abord --> K
  K -- Oui --> W[Historique réécrit puis liste mémorisée]
  K -- Non --> F
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Renommer ou fusionner un joueur

  Background:
    Given le classement ouvert depuis l'accueil

  Scenario: Fusionner deux orthographes
    Given « Max » a joué 3 parties et « Maxime » 5, jamais ensemble
    When  je touche « Max », puis « Fusionner avec… » et choisis « Maxime »
    Then  je lis « Les parties de Max seront comptées pour Maxime. » et « 3 parties seront modifiées. Cette action ne peut pas être annulée. »
    When  je touche « Oui »
    Then  le classement n'a plus qu'une ligne « Maxime » avec 8 parties
    And   l'historique affiche « Maxime » dans les 3 anciennes parties de « Max »   # [règle : ADR 003, réécriture de l'historique]

  Scenario: Fusion refusée entre deux joueurs d'une même partie
    Given « Max » et « Maxime » ont joué ensemble la partie du 2026-12-08
    When  je demande à fusionner « Max » avec « Maxime »
    Then  je lis « Max et Maxime ont joué ensemble le 08/12/2026 : ce sont deux joueurs différents. »
    And   l'historique est inchangé                                    # [règle : jamais deux personnes d'une même partie]

  Scenario: Renommer un joueur
    Given « Lea » a joué 4 parties
    When  je touche « Lea », puis « Renommer », saisis « Léa B. » et confirme
    Then  le classement affiche « Léa B. » avec les mêmes points, parties et victoires
    And   la liste mémorisée de la préparation propose « Léa B. » à la place de « Lea »

  Scenario: Corriger la casse seulement
    Given « max » a joué 2 parties
    When  je renomme « max » en « Max » et confirme
    Then  le classement affiche « Max » et « 2 parties mises à jour. »

  Scenario: Renommer vers un joueur existant propose la fusion
    Given les joueurs « Max » et « Maxime »
    When  je renomme « Max » en « maxime »
    Then  je lis « Maxime existe déjà : fusionner Max avec Maxime ? »   # [règle : même clé = même joueur]

  Scenario: Exporter avant de réécrire
    Given la confirmation de fusion ouverte
    When  je touche « Exporter d'abord »
    Then  le fichier de sauvegarde est téléchargé et la confirmation reste ouverte
    When  je touche « Non »
    Then  rien n'est modifié                                           # [règle : export proposé avant toute réécriture]

  Scenario: Nom invalide
    When  je renomme « Max » en un nom de 21 caractères
    Then  je lis « 20 caractères maximum » et rien n'est écrit

  Scenario: Un seul joueur au classement
    Given le classement ne compte que « Max »
    When  j'ouvre la fiche de « Max »
    Then  « Fusionner avec… » est désactivé avec la raison « Aucun autre joueur »

  Scenario: Stockage plein
    Given le stockage refuse l'écriture
    When  je confirme la fusion de « Max » avec « Maxime »
    Then  je lis « Impossible d'enregistrer la modification : espace de stockage plein. »
    And   l'historique est inchangé
    And   l'erreur « historique.renommerJoueur » est journalisée sans aucun nom

  Scenario: Pas de réécriture depuis le raccourci du bilan
    Given le bilan de la soirée ouvert depuis l'écran de fin
    When  je touche « Max »
    Then  sa fiche s'affiche sans « Renommer » ni « Fusionner avec… »

  Scenario: Import d'une sauvegarde antérieure
    Given « Max » fusionné avec « Maxime », puis l'import d'une sauvegarde d'avant la fusion
    When  j'ouvre le classement
    Then  les parties déjà présentes restent au nom de « Maxime »
    And   seules les parties absentes avant l'import apparaissent au nom de « Max »

  Scenario: Borne haute
    Given « Max » présent dans les 200 parties de l'historique, « Maxime » dans aucune avec lui
    When  je fusionne « Max » avec « Maxime »
    Then  « 200 parties mises à jour. » s'affiche sans indicateur de chargement

  Scenario: Textes en anglais
    Given la langue active est l'anglais
    When  j'ouvre la fiche de « Max »
    Then  je lis « Rename » et « Merge with… »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Domaine : renommer (même clé, autre clé), fusionner, refus même partie, nombre de parties modifiées, identifiants intacts, 200 parties (Req-2, Req-3) - `src/historique/domain/renommage.test.ts::renommerJoueur`, `src/historique/domain/cleDeJoueur.test.ts::cleDeJoueur`
- [x] Liste mémorisée réécrite et dédoublonnée (Req-2, Req-3) - `src/historique/domain/renommage.test.ts::renommerDansLaListe`
- [x] Cas d'usage : écriture tout ou rien, quota, échec de la liste non bloquant, journal sans nom (Req-4) - `src/historique/application/appliquerRenommage.test.ts::appliquerRenommage`, `src/historique/infrastructure/depotJoueursMemorises.test.ts::rend l’issue de l’écriture`
- [x] UI : fiche joueur, actions masquées depuis le raccourci F-020, champ, liste de fusion, confirmation avec « Exporter d'abord » (Req-1 à Req-4) - `src/ui/ecrans/RenommerFusionner.test.tsx::fusionner un joueur (F-023)`, `src/ui/ecrans/RenommerFusionner.test.tsx::renommer un joueur (F-023)`, `src/ui/ecrans/RenommerFusionner.test.tsx::depuis le raccourci du bilan`, `src/ui/ecrans/FicheJoueur.test.tsx::« Retour » ramène au classement, sur l’onglet quitté`
- [x] Clés FR / EN, accords (Req-6) - `src/ui/ecrans/RenommerFusionner.test.tsx::en anglais`, `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`

### E2E UI (`/e2e`)
- [x] Deux parties avec « Max » puis « Maxime », fusion confirmée, classement et historique vérifiés (Chromium, WebKit) - `e2e/fiche-joueur.spec.ts::fusion de « Max » avec « Maxime » confirmée`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Pièges :
  - La clé de joueur existe en deux exemplaires (`cleDuJoueur` du classement,
    `cleDeComparaison` de la partie) : n'en garder qu'une source pour F-023, F-020 et F-021.
  - Une partie n'a jamais deux joueurs de même clé (F-001 Req-1) : c'est ce qui rend le refus
    « même partie » suffisant pour ne jamais créer de doublon dans un résultat.
  - Amender F-004 (cartes cliquables, renvoi vers F-023) et NF-005 (noms réécrits) à la livraison.
- **Flux critique : oui** — réécrit la seule donnée conservée (historique) de façon irréversible ;
  déclaré dans `docs/specs/critical-flows.md` à la livraison (2026-12-11), avec l'e2e de la
  section Tests.
- Décision de l'utilisateur (2026-12-10) : réécriture, confirmée, export proposé avant (ADR 003).
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Fusion interdite** entre deux joueurs présents dans une même partie, raison et date
     affichées.
  2. **Pas d'annulation** : irréversible, l'export proposé avant (« Exporter d'abord ») est le
     filet ; réimporter un export antérieur ne défait pas la fusion des parties déjà présentes.
  3. **Liste des joueurs mémorisés** réécrite aussi ; paires perso, réglages et préférences
     jamais touchés ; l'export suit naturellement (noms réécrits).
  4. **Nom gardé à la fusion** : celui de la cible choisie.
  5. **Renommer vers le nom d'un autre joueur** = proposition de fusion (même clé = même joueur).
  6. **Point d'entrée** : fiche joueur ouverte en touchant une carte du classement (partagée avec
     F-021) ; actions masquées quand le classement est ouvert par le raccourci du bilan (F-020).
  7. **Écriture** : historique en une seule écriture (tout ou rien), puis liste mémorisée (échec
     non bloquant).
- Livré le 2026-12-11 (choix d'implémentation : `docs/arbitrages-autonomes.md`, « Implémentation ») :
  clé de joueur unique `cleDeJoueur` (`src/historique/domain/cleDeJoueur.ts`, reprise par
  `cleDuJoueur` du classement et `cleDeComparaison` de la partie) ; domaine
  `src/historique/domain/renommage.ts` (`renommerJoueur`, `renommerDansLaListe`) : une fusion est
  un renommage vers le nom affiché de la cible ; cas d'usage
  `src/historique/application/appliquerRenommage.ts` ; actions
  `src/ui/composants/ReecritureJoueur.tsx` sur la fiche de F-021.
