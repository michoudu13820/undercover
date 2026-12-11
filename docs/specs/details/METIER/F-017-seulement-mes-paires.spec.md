---
id: F-017
title: Jouer seulement avec mes paires (option de préparation)
category: Metier
priority: Should-Have
complexity: Facile
status: Livré
depends_on: [F-002]
---

# F-017 — Seulement mes paires

## Contexte

- Situation actuelle : au lancement, la paire est tirée parmi la banque intégrée (337 paires FR,
  317 EN) et les paires perso, fusionnées sans doublon (F-002 Req-3, `chargerCandidates`). Une
  paire jouée lors des 50 dernières parties n'est pas retirée tant qu'il en reste d'autres ; sinon
  le tirage se fait parmi toutes (F-001 Req-3). « Rejouer » relance avec les réglages de la partie
  finie, sans repasser par la préparation.
- Problème identifié : un groupe qui a saisi ses propres paires (thème d'anniversaire, blagues
  internes) ne les voit presque jamais sortir, noyées dans plus de 300 paires de la banque
  (fiche `docs/specs/proposals/jouer-avec-mes-paires.md`).
- Décision de l'utilisateur (2026-12-10) : une case « Seulement mes paires » à la préparation.
  Toutes les autres questions de la fiche ont été déléguées à l'agent le 2026-12-10 : ses choix
  sont listés dans les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- Même étape que F-016 (catégories et niveaux) : les deux réglages vivent dans la même section
  « Mots » de la préparation, décrite ici et dans la spec F-016.
- Références : `docs/CONTEXT.md` (Paire de mots, RG-2), specs F-001 (Req-3), F-002, F-016,
  ADR 004 (source des paires et filtres).

## Objectifs

- ✅ Cocher « Seulement mes paires » à la préparation pour ne tirer que parmi ses paires perso
- ✅ Voir pourquoi la case est indisponible quand il n'y a aucune paire perso
- ✅ Retrouver l'option à la préparation suivante et avec « Rejouer »
- ✅ Être prévenu quand toutes ses paires ont été jouées récemment (elles reviennent)
- 🚫 Hors périmètre : listes de paires multiples ou nommées ; partage de paires (F-018, écarté) ;
  étiquetage des paires perso (catégorie, niveau) ; mélange pondéré banque / perso

## Exigences fonctionnelles

### Req-1 — Case « Seulement mes paires »

**Critères d'acceptation**
- La préparation porte une section « Mots » (partagée avec F-016), repliée par défaut, dont le
  résumé dit la source du tirage : « Toutes les paires » ou « Seulement mes paires (<n>) ».
- Dans cette section, une case « Seulement mes paires », décochée par défaut, suivie du nombre de
  paires perso (« 12 paires perso »).
- Cochée : au lancement, la paire est tirée parmi les seules paires perso ; la banque intégrée
  n'est pas utilisée (ni chargée pour le tirage).
- Décochée : comportement de F-002 Req-3 inchangé (banque + paires perso).
- Avec au moins 1 paire perso, la case est utilisable ; aucun autre minimum.

**Cas limites**
- Aucune paire perso : la case est affichée **désactivée**, avec la raison « Ajoutez d'abord des
  paires dans « Mes paires ». » ; si l'option était mémorisée cochée, elle est affichée décochée
  et le tirage se fait sur toutes les paires.
- 1 seule paire perso : la case est utilisable ; chaque partie joue cette paire (le mot des
  Civils reste tiré au hasard entre ses deux mots, RG-2).
- 500 paires perso (borne haute de F-002) : la case et le compte (« 500 paires perso ») s'affichent
  sans délai perceptible.
- Paire perso de même identifiant qu'une paire de la banque : elle compte comme paire perso et
  peut être tirée avec l'option.

### Req-2 — Paires jouées récemment

La règle anti-répétition de F-001 Req-3 s'applique aux seules paires perso quand l'option est
cochée : une paire jouée lors des 50 dernières parties n'est pas retirée tant qu'il reste une
paire perso non jouée récemment.

**Critères d'acceptation**
- Option cochée et toutes les paires perso jouées lors des 50 dernières parties : le tirage se
  fait parmi toutes les paires perso (répétition assumée), le lancement n'est jamais bloqué.
- Dans ce cas, la section « Mots » affiche une information non bloquante : « Toutes vos paires
  ont été jouées récemment : elles vont revenir. »
- La liste des paires jouées récemment reste commune à la banque et aux paires perso (une seule
  liste de 50 identifiants) ; une paire perso jouée compte comme jouée dès le lancement.

**Cas limites**
- 3 paires perso, option cochée, 3 parties jouées : la 4e partie rejoue l'une des 3 et
  l'information est affichée à la préparation.
- Option décochée : jamais d'information sur les paires récentes.

### Req-3 — Mémorisation et « Rejouer »

**Critères d'acceptation**
- L'état de la case est mémorisé au lancement avec les autres réglages de la partie
  (`ReglagesMemorises`) et reproposé à la préparation suivante.
- « Rejouer » (écran de fin) relance avec l'option de la partie qui vient de finir.
- Réglages mémorisés d'avant F-017 (champ absent) : option décochée.

**Cas limites**
- « Rejouer » avec l'option alors que toutes les paires perso ont été retirées entre-temps (autre
  écran, import) : lancement refusé, comme un tirage sans paire (F-001 Req-3) ; retour à la
  préparation avec le message « Aucune paire perso : décochez « Seulement mes paires » ou
  ajoutez des paires. ».
- Valeur mémorisée illisible (autre chose qu'un booléen) : réglages mis de côté par la lecture
  tolérante (F-001 Req-11), option décochée.

### Req-4 — Articulation avec les filtres de F-016

**Critères d'acceptation**
- Option cochée : les filtres de catégories et de niveau de F-016 restent visibles mais
  **désactivés**, avec la mention « Sans effet sur vos paires perso (non classées). » ; ils ne
  changent rien au tirage. Leurs valeurs sont conservées et s'appliquent de nouveau quand l'option
  est décochée.
- Le nombre de paires disponibles affiché par F-016 vaut alors le nombre de paires perso.

**Cas limites**
- Filtre F-016 donnant 0 paire, puis option cochée : le lancement redevient possible (le filtre
  est ignoré).

### Req-5 — Textes FR / EN

**Critères d'acceptation**
- Libellés, raisons et informations de Req-1 à Req-4 en clés `fr.json` / `en.json`, nombres
  accordés (« 1 paire perso », « 2 paires perso » ; « 1 custom pair », « 2 custom pairs »).
- EN : « Only my pairs ».

**Cas limites**
- Changement de langue sur la préparation : case et compte conservés, textes traduits.

## Exigences non-fonctionnelles

- **Performance** : le compte des paires perso et des paires récentes se calcule à l'affichage
  sur au plus 500 paires et 50 identifiants, sans attente perceptible (< 50 ms).
- **Sécurité** : aucune donnée ne quitte l'appareil (RG-9) ; les mots perso sont affichés comme
  texte. Garde de `ReglagesMemorises` étendue : le champ, s'il existe, est un booléen.
- **Compatibilité** : mêmes cibles que F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114,
  Firefox ≥ 115 ESR, portrait 360×640) ; e2e Chromium et WebKit ; aucune API nouvelle.
- **Accessibilité** : case native étiquetée, raison de désactivation liée par
  `aria-describedby`, cible ≥ 44 px ; section repliable annoncée (bouton avec `aria-expanded`).

## Architecture

### Modèles / schémas

- `ReglagesMemorises` : champ facultatif `seulementMesPaires?: boolean` (absent = non) ; garde
  `estReglagesMemorises` étendue. Pas de montée de `schemaVersion` (lecture tolérante, comme
  `cumulRolesSpeciaux`).
- Aucun changement de `PaireDeMots`, des paires perso ni de `ResultatDePartie` : la source du
  tirage n'est pas consignée dans l'historique.

### Workflow

- `src/mots/application/chargerCandidates.ts` : la source des candidates dépend de l'option
  (banque + perso ; ou perso seules, sans charger la banque).
- `src/mots/domain/` : compte des paires perso non jouées récemment (pur).
- Préparation (`src/ui/ecrans/Preparation.tsx`, `src/partie/domain/preparation.ts`) : état de la
  case, transmis à `surLancer` ; `App.tsx` le mémorise et le passe à « Rejouer » (lu dans
  `ReglagesMemorises`, la dernière partie lancée étant celle qui vient de finir).

```mermaid
flowchart LR
  P[Préparation] --> Q{Seulement mes paires ?}
  Q -- non --> F[Banque filtrée F-016 + paires perso sans filtre actif]
  Q -- oui --> M[Paires perso seules]
  F --> T[Tirage anti-répétition]
  M --> T
  T -- aucune paire --> R[Lancement refusé, retour à la préparation]
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Seulement mes paires

  Background:
    Given la préparation est ouverte avec 4 joueurs

  Scenario: Jouer avec ses seules paires
    Given les paires perso « pizza / quiche » et « Tata Jeanne / Tonton Paul »
    When  j'ouvre la section « Mots », coche « Seulement mes paires » et lance la partie
    Then  la paire tirée est l'une de mes 2 paires perso         # [règle : option cochée = paires perso seules]

  Scenario: Option décochée, comportement inchangé
    Given la banque intégrée et 1 paire perso
    When  je lance la partie sans cocher l'option
    Then  la paire est tirée parmi la banque et la paire perso   # [règle : F-002 Req-3 par défaut]

  Scenario: Aucune paire perso
    Given aucune paire perso
    When  j'ouvre la section « Mots »
    Then  la case « Seulement mes paires » est désactivée
    And   je lis « Ajoutez d'abord des paires dans « Mes paires ». »   # [règle : au moins 1 paire perso]

  Scenario: Une seule paire perso
    Given la seule paire perso « pizza / quiche » et l'option cochée
    When  je lance deux parties de suite
    Then  les deux parties jouent « pizza / quiche »

  Scenario: Toutes mes paires jouées récemment
    Given 3 paires perso, toutes jouées lors des 50 dernières parties, et l'option cochée
    When  j'ouvre la section « Mots »
    Then  je lis « Toutes vos paires ont été jouées récemment : elles vont revenir. »
    When  je lance la partie
    Then  la partie démarre avec l'une des 3 paires               # [règle : répétition assumée, jamais bloquant]

  Scenario: Anti-répétition parmi mes paires
    Given 3 paires perso dont 2 jouées récemment, et l'option cochée
    When  je lance la partie
    Then  la paire tirée est la paire non jouée récemment          # [règle : F-001 Req-3 appliquée aux paires perso]

  Scenario: Option mémorisée
    Given j'ai lancé une partie avec « Seulement mes paires » cochée
    When  j'ouvre la préparation suivante
    Then  la case est cochée et le résumé dit « Seulement mes paires (2) »

  Scenario: Rejouer garde l'option
    Given une partie lancée avec « Seulement mes paires » vient de finir
    When  je touche « Rejouer »
    Then  la nouvelle partie joue une de mes paires perso

  Scenario: Rejouer après le retrait de toutes mes paires
    Given l'option mémorisée cochée et plus aucune paire perso
    When  je touche « Rejouer »
    Then  le lancement est refusé et la préparation affiche « Aucune paire perso : décochez « Seulement mes paires » ou ajoutez des paires. »

  Scenario: Filtres de F-016 sans effet
    Given le niveau « Subtil » choisi et 2 paires perso
    When  je coche « Seulement mes paires »
    Then  les filtres de catégories et de niveau sont désactivés avec « Sans effet sur vos paires perso (non classées). »
    And   le nombre de paires disponibles est 2
    When  je décoche l'option
    Then  le niveau « Subtil » est de nouveau appliqué            # [règle : filtres ignorés, conservés]

  Scenario: Réglages d'avant F-017
    Given des réglages mémorisés sans le champ de l'option
    When  j'ouvre la préparation
    Then  la case « Seulement mes paires » est décochée

  Scenario: Borne haute de paires perso
    Given 500 paires perso
    When  j'ouvre la section « Mots »
    Then  je lis « 500 paires perso » sans indicateur de chargement

  Scenario: Textes en anglais
    Given la langue active est l'anglais et 1 paire perso
    When  j'ouvre la section « Mots »
    Then  je lis « Only my pairs » et « 1 custom pair »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Source des candidates selon l'option, banque non chargée avec l'option (Req-1) - `src/mots/application/chargerCandidates.test.ts::seulement mes paires : paires perso seules, banque jamais chargée`, `src/mots/domain/filtreDePaires.test.ts::candidatesDuTirage`, `src/partie/application/creerPartie.test.ts::tire la paire dans la source choisie à la préparation`
- [x] Anti-répétition parmi les paires perso, compte des non-jouées, information (Req-2) - `src/mots/domain/filtreDePaires.test.ts::toutesJoueesRecemment`, `src/ui/SectionMots.test.tsx::anti-répétition parmi les paires perso : la paire non jouée récemment est tirée`, `src/ui/SectionMots.test.tsx::toutes les paires perso jouées récemment : information non bloquante, une d’elles rejouée`
- [x] Garde `ReglagesMemorises` (champ absent, booléen, autre valeur) ; « Rejouer » avec l'option, refus sans paire perso (Req-3) - `src/historique/infrastructure/depotJoueursMemorises.test.ts::l’option « Seulement mes paires », les catégories et le niveau sont mémorisés`, `src/historique/infrastructure/depotJoueursMemorises.test.ts::option « Seulement mes paires » non booléenne`, `src/ui/SectionMots.test.tsx::option gardée par « Rejouer » ; sans paire perso, lancement refusé avec un message dédié`, `src/ui/SectionMots.test.tsx::option mémorisée : cochée à la préparation suivante`
- [x] Préparation : case désactivée avec raison, résumé, filtres F-016 désactivés et conservés (Req-1, Req-4) - `src/ui/SectionMots.test.tsx::section « Mots » : seulement mes paires (F-017)`, `src/partie/domain/preparationMots.test.ts::cocher l’option conserve les filtres`
- [x] Clés FR / EN, accords (Req-5) - `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`, `src/ui/SectionMots.test.tsx::en anglais : « Only my pairs », accord « 1 custom pair »`

### E2E UI (`/e2e`)
- [x] Ajouter une paire perso, cocher « Seulement mes paires », lancer : le mot distribué est celui de la paire perso (Chromium, WebKit) - `e2e/mots.spec.ts::parcours « Seulement mes paires » : la paire perso ajoutée est la paire distribuée`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Livré le 2026-12-11 avec F-016 ; F-002 Req-3 et F-001 Req-3 amendés (renvoi vers F-016 / F-017).

- Pièges :
  - `chargerCandidates` charge aujourd'hui toujours la banque ; avec l'option, ne pas la charger
    (inutile et source d'erreur si elle échoue).
  - « Rejouer » lit aujourd'hui ses réglages dans le `ResultatDePartie` (`pourRejouer`) ; l'option
    n'y figure pas (contrat inchangé) : la lire dans `ReglagesMemorises`.
  - Amender F-002 Req-3 (renvoi vers F-017) à la livraison.
- Flux critique : non (réglage de tirage, sans donnée nouvelle) ; le flux « Partie complète »
  reste couvert par son e2e. Un e2e est demandé (Tests).
- Décision de l'utilisateur (2026-12-10) : case « Seulement mes paires » à la préparation.
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Minimum** : 1 paire perso suffit ; sans paire perso, la case est **affichée désactivée
     avec sa raison** (convention du projet : un contrôle indisponible dit pourquoi), pas masquée.
  2. **Paires épuisées** : le cycle recommence (règle actuelle de F-001 Req-3), jamais de blocage ;
     une information non bloquante prévient le groupe à la préparation.
  3. **Mémorisée** d'une partie à l'autre et reprise par « Rejouer », comme la répartition, les
     rôles spéciaux et le cumul.
  4. **F-016** : avec l'option, filtres de catégories et de niveau ignorés (paires perso non
     classées), affichés désactivés, valeurs conservées.
  5. **« Rejouer » sans paire perso** : refusé comme un tirage sans paire, avec un message
     dédié, plutôt que de rebasculer en silence sur la banque.
  6. **Libellé** « Seulement mes paires » (mot de l'utilisateur) plutôt que « Uniquement mes
     paires » (fiche).
  7. **Historique** : la source du tirage n'est pas consignée dans le résultat (contrat inchangé).
