---
id: F-016
title: Catégories et niveau de difficulté des paires, choisis à la préparation
category: Metier
priority: Should-Have
complexity: Complexe
status: Livré
depends_on: [F-001, F-002, NF-004]
---

# F-016 — Catégories et niveaux des paires

## Contexte

- Situation actuelle : les banques intégrées (`src/mots/infrastructure/banque-fr.json`, 337
  paires ; `banque-en.json`, 317 paires, NF-004) sont des listes de couples de mots, sans thème ni
  niveau ; au lancement, une paire est tirée au hasard parmi la banque de la langue active et les
  paires perso (F-001 Req-3, F-002 Req-3). `docs/ARCHITECTURE.md` reportait les « catégories de
  mots » à une demande utilisateur : la voici.
- Problème identifié : adapter les mots au public du soir (enfants, débutants, joueurs aguerris,
  thème préféré) ; une même banque sert mal une soirée en famille et une soirée entre experts
  (fiche `docs/specs/proposals/categories-difficulte-paires.md`).
- Décisions de l'utilisateur (2026-12-10) :
  1. Le niveau (et les catégories) se choisissent à la **préparation** ; **par défaut aucun
     filtre** : toutes les paires, comme aujourd'hui.
  2. L'**étiquetage** des ~650 paires FR et EN est fait par l'agent qui implémente (une catégorie
     par paire, 3 niveaux facile / normal / subtil sauf meilleure raison) ; l'utilisateur le relit
     ensuite.
  3. La banque peut être **enrichie** de nouvelles paires.
- Les autres questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- Même étape que F-017 (« Seulement mes paires ») : section « Mots » commune de la préparation.
- Références : `docs/CONTEXT.md` (Paire de mots, Catégorie, Niveau), specs F-001 (Req-3), F-002,
  F-017, NF-004, ADR 004.

## Objectifs

- ✅ Chaque paire des banques FR et EN porte une catégorie et un niveau
- ✅ À la préparation, restreindre le tirage à certaines catégories et à un niveau, en voyant le
  nombre de paires disponibles
- ✅ Par défaut, aucun filtre : toutes les paires, paires perso comprises
- ✅ Empêcher un lancement sans paire disponible, raison affichée
- ✅ Retrouver ses filtres à la préparation suivante et avec « Rejouer »
- 🚫 Hors périmètre : étiquetage des paires perso par l'utilisateur ; plusieurs catégories par
  paire ; niveau adaptatif selon les parties jouées ; catégories propres à une langue ;
  filtre par mot ou recherche

## Exigences fonctionnelles

### Req-1 — Catégories et niveaux des banques intégrées

**Critères d'acceptation**
- Chaque paire de chaque banque porte **exactement une catégorie** parmi les 11 suivantes,
  identiques en FR et en EN (identifiant stable, libellé traduit), dans cet ordre d'affichage :

  | Identifiant | FR | EN | Contenu |
  |---|---|---|---|
  | `animaux` | Animaux | Animals | animaux, insectes, animaux marins |
  | `nourriture` | Nourriture et boissons | Food and drinks | fruits, légumes, plats, boissons |
  | `objets` | Objets et maison | Objects and home | meubles, ustensiles, outils, appareils, papeterie |
  | `vetements` | Vêtements et accessoires | Clothes and accessories | vêtements, chaussures, bijoux, sacs |
  | `transports` | Transports | Transport | véhicules, engins |
  | `lieux` | Lieux | Places | bâtiments, commerces, paysages, pays, villes, monuments |
  | `personnages` | Métiers et personnages | Jobs and people | métiers, figures historiques ou royales |
  | `imaginaire` | Imaginaire | Fantasy | créatures, contes, science-fiction |
  | `loisirs` | Sports, jeux et musique | Sports, games and music | sports, jeux, jouets, instruments, arts, écrans |
  | `nature` | Nature et météo | Nature and weather | plantes, météo, saisons, astres, matières |
  | `divers` | Divers | Miscellaneous | fêtes, couleurs, émotions, argent, tout le reste |

- Chaque paire porte **exactement un niveau** parmi 3 :
  - `facile` (Facile / Easy) : deux mots courants qu'un enfant de 8 ans connaît, à la différence
    nette (chat / tigre, voiture / camion) ;
  - `normal` (Normal / Normal) : mots courants mais proches, ou un mot moins courant (lac / étang,
    clou / vis) ;
  - `subtil` (Subtil / Tricky) : mots très proches, difficiles à départager, ou rares
    (hibou / chouette, pingouin / manchot, crocodile / alligator).
- Volumes minimaux, **dans chaque langue** : au moins 15 paires par catégorie et au moins 60
  paires par niveau ; la banque peut être enrichie pour les atteindre (décision 3), toute paire
  ajoutée respectant les règles des paires (deux mots différents sans casse ni accents, 30
  caractères au plus chacun) et aucune paire de même identifiant n'existant deux fois.
- L'étiquetage est vérifié à la construction par un test : toute paire sans catégorie ou niveau
  connu, ou en double, fait échouer les tests.

**Cas limites**
- Paire qui pourrait relever de deux catégories (ex. « pirate / corsaire ») : une seule, la plus
  évidente pour un joueur ; à défaut, `divers`.
- Banque d'une langue sans aucune paire d'un niveau : impossible (volume minimal vérifié par test).

### Req-2 — Section « Mots » de la préparation

**Critères d'acceptation**
- La préparation porte une section « Mots », **repliée par défaut**, commune avec F-017 ; son
  résumé, visible replié, dit le filtre en cours et le nombre de paires disponibles :
  « Toutes les paires (348) », ou par ex. « Facile · 3 catégories (64 paires) ».
- Dépliée : les 11 catégories en cases à cocher (toutes cochées par défaut), deux boutons « Tout
  cocher » et « Tout décocher », puis le niveau en boutons radio « Tous niveaux » (défaut),
  « Facile », « Normal », « Subtil ».
- Le **nombre de paires disponibles** est mis à jour à chaque changement.
- « Aucun filtre » = toutes les catégories cochées **et** « Tous niveaux ».

**Cas limites**
- Banque de la langue en cours de chargement à l'ouverture de la préparation : le compte affiche
  « … » puis sa valeur ; la préparation reste utilisable.
- Banque indisponible (échec de chargement, journalisé) : la section dit « Banque de mots
  indisponible : seules vos paires perso seront jouées. », filtres désactivés ; le lancement suit
  F-002 Req-3 (paires perso s'il y en a, sinon refus).

### Req-3 — Tirage filtré

**Critères d'acceptation**
- Aucun filtre : candidates = banque + paires perso (F-002 Req-3, inchangé).
- **Filtre actif** (au moins une catégorie décochée, ou un niveau choisi) : candidates = paires de
  la banque dont la catégorie est cochée **et** dont le niveau est celui choisi (ou tout niveau) ;
  les **paires perso ne sont pas candidates** (non classées), ce que la section dit : « Vos paires
  perso ne sont pas comptées quand un filtre est actif. ».
- La règle anti-répétition (F-001 Req-3) s'applique aux candidates filtrées : une paire jouée lors
  des 50 dernières parties n'est pas retirée tant qu'il reste une candidate non jouée récemment ;
  sinon tirage parmi toutes les candidates.
- « Seulement mes paires » cochée (F-017) : les filtres sont ignorés (F-017 Req-4).

**Cas limites**
- Filtre donnant **0 paire** : « Lancer » est désactivé, raison « Aucune paire ne correspond à
  ces filtres. » ; aucune autre borne minimale (le cycle anti-répétition gère les petits
  ensembles).
- Toutes les catégories décochées : 0 paire, raison « Cochez au moins une catégorie. ».
- Filtre donnant 1 paire : lancement possible, la même paire revient à chaque partie.
- Changement de langue avec un filtre actif : le filtre (identifiants) est gardé et appliqué à la
  banque de la nouvelle langue ; le compte est recalculé.

### Req-4 — Mémorisation et « Rejouer »

**Critères d'acceptation**
- Catégories cochées et niveau sont mémorisés au lancement avec les autres réglages
  (`ReglagesMemorises`) et reproposés à la préparation suivante ; « Rejouer » relance avec les
  filtres de la partie qui vient de finir.
- Réglages d'avant F-016 (champs absents) : aucun filtre.

**Cas limites**
- Identifiant de catégorie ou de niveau inconnu dans les réglages mémorisés (version future,
  donnée altérée) : la catégorie inconnue est ignorée ; un niveau inconnu vaut « Tous niveaux » ;
  si aucune catégorie connue ne reste, toutes sont cochées.
- « Rejouer » avec un filtre qui ne donne plus aucune paire (impossible sans modification de la
  banque) : refus de lancement, retour à la préparation avec la raison de Req-3.

### Req-5 — Textes FR / EN

**Critères d'acceptation**
- Noms des catégories et des niveaux, résumé, raisons et mentions : clés `fr.json` / `en.json`,
  nombres accordés (« 1 paire », « 64 paires » ; « 1 pair », « 64 pairs »).

**Cas limites**
- Changement de langue section dépliée : état des cases et du niveau conservé, textes traduits.

## Exigences non-fonctionnelles

- **Performance** : filtrage et comptage purs sur au plus ~800 paires (banque enrichie + 500
  perso), < 50 ms à chaque changement ; la banque reste chargée à la demande (un fichier par
  langue, pré-caché hors ligne, NF-002), désormais dès l'ouverture de la préparation.
- **Sécurité** : aucune donnée ne quitte l'appareil (RG-9) ; garde de `ReglagesMemorises` étendue
  (liste de textes, texte), valeurs inconnues ignorées, jamais interprétées.
- **Compatibilité** : mêmes cibles que F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114,
  Firefox ≥ 115 ESR, portrait 360×640) ; e2e Chromium et WebKit ; aucune API nouvelle.
- **Accessibilité** : section repliable (`aria-expanded`), cases et radios natifs étiquetés dans
  des `fieldset` / `legend`, compte annoncé en région `aria-live="polite"`, cibles ≥ 44 px ; à
  360×640 la section dépliée ne masque pas « Lancer » (barre fixe, UX-003).
- **Poids** : chaque banque étiquetée reste sous 40 Ko non compressé.

## Architecture

### Modèles / schémas

Arbitré dans l'ADR 004 :
- Banques JSON : chaque entrée porte ses deux mots, sa catégorie et son niveau (format exact au
  choix de l'implémentation, garde de structure testée).
- `PaireDeMots` (contrat de `mots`) gagne deux champs **facultatifs** `categorie?` et `niveau?`,
  présents sur les paires de la banque, absents sur les paires perso. L'identifiant d'une paire
  ne change pas (les paires récentes et les doublons restent valides).
- `ReglagesMemorises` : `categories?: string[]` (cochées ; absent = toutes) et `niveau?: string`
  (absent = tous) ; lecture tolérante, pas de montée de `schemaVersion`.
- `ResultatDePartie` inchangé : les filtres ne sont pas consignés dans l'historique.

### Workflow

- `src/mots/domain/` : `filtrerPaires(paires, filtre)` et le compte, purs ; constantes des 11
  catégories et 3 niveaux.
- `src/mots/application/chargerCandidates.ts` : candidates = banque filtrée (+ perso sans filtre
  actif) ou perso seules (F-017).
- `src/mots/infrastructure/banqueIntegree.ts` : lecture du nouveau format.
- Préparation : section « Mots » (F-016 + F-017), état transmis à `surLancer` ; `App.tsx`
  mémorise et repasse les filtres à « Rejouer ».

```mermaid
flowchart LR
  B[Banque de la langue] --> F{Filtre actif ?}
  F -- non --> C1[Banque + paires perso]
  F -- oui --> C2[Banque filtrée : catégories cochées ∩ niveau]
  C1 --> T[Tirage anti-répétition]
  C2 --> N{0 paire ?}
  N -- oui --> X[Lancer désactivé + raison]
  N -- non --> T
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Catégories et niveaux des paires

  Background:
    Given la préparation est ouverte avec 5 joueurs et la langue française

  Scenario: Par défaut, aucun filtre
    Given 11 paires perso et aucun réglage mémorisé
    When  je regarde la section « Mots » repliée
    Then  je lis « Toutes les paires » avec le nombre de paires de la banque plus mes 11 paires perso
    And   toutes les catégories sont cochées et « Tous niveaux » est choisi   # [règle : aucun filtre par défaut]

  Scenario: Jouer facile, sur les animaux seulement
    When  je déplie « Mots », touche « Tout décocher », coche « Animaux » et choisis « Facile »
    Then  le compte affiche le nombre de paires « Animaux » de niveau facile
    When  je lance la partie
    Then  la paire tirée est une paire « Animaux » de niveau facile           # [règle : catégories cochées ∩ niveau]

  Scenario: Les paires perso sont exclues quand un filtre est actif
    Given la paire perso « Tata Jeanne / Tonton Paul »
    When  je choisis le niveau « Subtil »
    Then  je lis « Vos paires perso ne sont pas comptées quand un filtre est actif. »
    And   le compte n'inclut pas ma paire perso                              # [règle : paires perso non classées]

  Scenario: Aucune catégorie cochée
    When  je touche « Tout décocher »
    Then  « Lancer » est désactivé avec la raison « Cochez au moins une catégorie. »

  Scenario: Filtre sans paire
    Given une catégorie qui n'a aucune paire « Subtil » dans la banque de test
    When  je ne coche que cette catégorie et choisis « Subtil »
    Then  « Lancer » est désactivé avec la raison « Aucune paire ne correspond à ces filtres. »   # [règle : 0 paire = lancement bloqué]

  Scenario: Petit ensemble filtré
    Given un filtre ne donnant qu'une paire, jouée à la partie précédente
    When  je lance la partie
    Then  la partie démarre avec cette paire                                 # [règle : anti-répétition, repli sur toutes les candidates]

  Scenario: Anti-répétition dans le filtre
    Given un filtre donnant 3 paires dont 2 jouées lors des 50 dernières parties
    When  je lance la partie
    Then  la paire tirée est la paire non jouée récemment

  Scenario: Filtres mémorisés et repris par Rejouer
    Given une partie lancée avec « Animaux » et « Facile » vient de finir
    When  je touche « Rejouer »
    Then  la nouvelle paire est une paire « Animaux » de niveau facile
    When  j'ouvre ensuite la préparation depuis l'accueil
    Then  le résumé dit « Facile · 1 catégorie » avec son nombre de paires

  Scenario: Réglages d'avant F-016
    Given des réglages mémorisés sans catégories ni niveau
    When  j'ouvre la préparation
    Then  le résumé dit « Toutes les paires »

  Scenario: Réglage mémorisé inconnu
    Given des réglages mémorisés avec la catégorie « espace » et le niveau « extreme »
    When  j'ouvre la préparation
    Then  toutes les catégories sont cochées et « Tous niveaux » est choisi   # [règle : valeur inconnue ignorée]

  Scenario: Changement de langue avec un filtre
    Given « Animaux » seul coché et « Facile »
    When  je passe l'interface en anglais
    Then  le compte devient celui des paires EN « Animals » de niveau « Easy »
    And   la section affiche « Animals » cochée et « Easy » choisi

  Scenario: Banque indisponible
    Given le chargement de la banque échoue et j'ai 2 paires perso
    When  j'ouvre la section « Mots »
    Then  je lis « Banque de mots indisponible : seules vos paires perso seront jouées. »
    And   je peux lancer la partie avec une paire perso

  Scenario: Étiquetage complet des banques
    Given les banques intégrées FR et EN
    When  les tests de structure s'exécutent
    Then  chaque paire a exactement une catégorie parmi les 11 et un niveau parmi les 3
    And   chaque catégorie compte au moins 15 paires et chaque niveau au moins 60, dans chaque langue
    And   aucune paire n'apparaît deux fois                                  # [règle : étiquetage vérifié à la construction]

  Scenario: Textes en anglais
    Given la langue active est l'anglais
    When  je déplie « Words »
    Then  je lis « All pairs », « Food and drinks », « Easy », « Normal » et « Tricky »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Structure et volumes des banques FR et EN : catégorie et niveau connus, pas de doublon, minimums par catégorie et par niveau, poids (Req-1) - `src/mots/infrastructure/banqueIntegree.test.ts::chaque paire a exactement une catégorie parmi les 11 et un niveau parmi les 3`, `src/mots/infrastructure/banqueIntegree.test.ts::au moins 15 paires par catégorie et 60 par niveau`, `src/mots/infrastructure/banqueIntegree.test.ts::le fichier reste sous 40 Ko non compressé`, `src/mots/infrastructure/banqueIntegree.test.ts::contient plus de 200 paires, sans doublon, 2 mots distincts de 1 à 30 caractères`
- [x] `filtrerPaires` et compte : aucun filtre, catégories, niveau, intersection, 0 paire, paires perso exclues sous filtre (Req-3) - `src/mots/domain/filtreDePaires.test.ts::filtrerPaires`, `src/mots/domain/filtreDePaires.test.ts::raisonTirageImpossible`
- [x] Candidates et tirage filtré, anti-répétition dans le filtre (Req-3) - `src/mots/domain/filtreDePaires.test.ts::candidatesDuTirage`, `src/mots/application/chargerCandidates.test.ts::filtre actif : banque filtrée, paires perso exclues`, `src/ui/SectionMots.test.tsx::anti-répétition dans le filtre : la paire non jouée récemment est tirée`
- [x] Garde `ReglagesMemorises` : champs absents, valeurs inconnues ignorées ; « Rejouer » (Req-4) - `src/mots/domain/filtreDePaires.test.ts::lireFiltre (réglages mémorisés)`, `src/historique/infrastructure/depotJoueursMemorises.test.ts::catégorie ou niveau inconnus (version future) : réglages gardés, interprétés par le contexte mots`, `src/ui/SectionMots.test.tsx::filtres mémorisés reproposés ; valeurs inconnues ignorées`, `src/ui/SectionMots.test.tsx::relance avec l’option et les filtres de la partie qui vient de finir`
- [x] Préparation : section repliée, résumé, tout cocher / décocher, raisons de « Lancer », banque indisponible, changement de langue (Req-2, Req-5) - `src/ui/SectionMots.test.tsx::section « Mots » : catégories et niveau (F-016)`, `src/partie/domain/preparationMots.test.ts::section « Mots » de la préparation (F-016, F-017)`

### E2E UI (`/e2e`)
- [x] Choisir « Facile » et une catégorie, lancer, vérifier que le mot distribué appartient à cette catégorie et ce niveau (banque réelle) (Chromium, WebKit) - `e2e/mots.spec.ts::parcours des filtres « Animaux » et « Facile » sur la banque réelle`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Livré le 2026-12-11 : banques FR 454 paires (337 + 117 ajoutées), EN 436 (317 + 119),
  identifiants des paires existantes inchangés ; étiquetage à relire par l'utilisateur
  (`docs/audits/2026-12-11-etiquetage-banques.md`). Amendements : F-001 Req-3, F-002 Req-3, NF-004,
  `docs/ARCHITECTURE.md`.

- Pièges :
  - La banque est aujourd'hui chargée au lancement seulement ; le compte demande de la charger à
    l'ouverture de la préparation (import dynamique déjà pré-caché).
  - L'étiquetage est un travail éditorial : le faire par lots relisibles (un commit par langue),
    garder un ordre stable des paires dans le fichier pour faciliter la relecture de l'utilisateur.
  - `docs/ARCHITECTURE.md` (« Décisions reportées : Catégories de mots ») est à mettre à jour par
    `/architect` en renvoyant à l'ADR 004.
  - Amender F-001 Req-3, F-002 Req-3 et NF-004 (format des banques) à la livraison.
- Flux critique : non (réglage de tirage) ; le flux « Partie complète » reste couvert. Un e2e est
  demandé (Tests).
- Décisions de l'utilisateur (2026-12-10) : décisions 1 à 3 du Contexte.
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **11 catégories** identiques en FR et EN (tableau de Req-1), dont `divers` pour ce qui ne
     rentre nulle part ; une seule catégorie par paire.
  2. **3 niveaux** facile / normal / subtil (EN : Easy / Normal / Tricky), critères de Req-1.
  3. **Volumes minimaux** par langue : 15 paires par catégorie, 60 par niveau, atteints au besoin
     en enrichissant la banque.
  4. **Paires perso exclues** dès qu'un filtre est actif (non classées) ; sans filtre, elles sont
     candidates comme aujourd'hui ; avec « Seulement mes paires » (F-017), filtres ignorés.
  5. **Seuil** : seul « 0 paire » bloque « Lancer », raison affichée ; pas de repli silencieux sur
     toutes les paires (le groupe ne saurait pas pourquoi ses filtres sont ignorés).
  6. **Filtres mémorisés** et repris par « Rejouer », comme les autres réglages de préparation ;
     le résumé visible sur la section repliée évite d'oublier un filtre d'une soirée précédente.
  7. **Interface** : catégories en cases (toutes cochées = aucun filtre, « Tout cocher » /
     « Tout décocher »), niveau en radio unique (« Tous niveaux » par défaut) ; pas de choix de
     plusieurs niveaux à la fois.
  8. **Historique** : filtres non consignés dans le résultat (contrat `ResultatDePartie` inchangé).
  9. **ADR 004** écrit pour le contrat `PaireDeMots` étendu et le format des banques (décision
     reportée de l'architecture).
