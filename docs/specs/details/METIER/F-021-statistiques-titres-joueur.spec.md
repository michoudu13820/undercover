---
id: F-021
title: Statistiques et titres par joueur (fiche joueur)
category: Metier
priority: Nice-to-Have
complexity: Moyen
status: Livré
depends_on: [F-003, F-004, F-023]
---

# F-021 — Statistiques et titres par joueur

## Contexte

- Situation actuelle : le classement (F-004) donne, par joueur, points, parties et victoires
  (partie où il a marqué des points). F-023 ouvre une **fiche joueur** en touchant une carte du
  classement (nom, points, parties, victoires, actions Renommer / Fusionner). L'historique garde
  200 parties au plus ; chaque résultat donne le rôle de chaque joueur, son tour d'élimination,
  ses rôles spéciaux (depuis F-007 ; absent = aucun, ADR 002), les éliminations par le Vengeur ou
  par le destin, le Mr. White gagnant éventuel.
- Problème identifié : les joueurs réguliers veulent leur parcours et des titres amusants pour
  alimenter les taquineries de la soirée (fiche `docs/specs/proposals/statistiques-titres-joueur.md`).
- Toutes les questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- Références : `docs/CONTEXT.md` (Classement, Fiche joueur, Titre, RG-8), ADR 002, specs F-003,
  F-004, F-020 (faits marquants : mêmes définitions de victoire), F-023 (fiche joueur, clé de
  joueur).

## Objectifs

- ✅ Voir dans la fiche joueur ses statistiques détaillées depuis toujours
- ✅ Voir les titres qu'il détient, et ce qui les lui vaut
- ✅ Calculer le tout à l'affichage depuis l'historique, sans rien stocker
- 🚫 Hors périmètre : comparaison entre joueurs, graphiques, partage hors de l'appareil (RG-9) ;
  statistiques limitées à une soirée (F-020 couvre le soir) ; titres liés aux rôles spéciaux ;
  badges dans la liste du classement

## Exigences fonctionnelles

### Req-1 — Statistiques de la fiche joueur

Toutes calculées sur les parties de l'historique où figure le joueur (même clé de nom que le
classement, F-004), depuis toujours.

**Critères d'acceptation**
- La fiche joueur (F-023 Req-1) affiche, sous le nom, la liste :
  - **Parties** jouées ; **Points** ; **Victoires** (parties à points, définition de F-004) et
    taux de victoire en pourcentage entier arrondi au plus proche ;
  - **Victoires par camp** : en Civil ; en infiltré (Undercover ou Mr. White) ;
  - **Rôles tenus** : nombre de parties Civil, Undercover, Mr. White ;
  - **Éliminé au 1er tour** : nombre de parties où il a été éliminé au tour 1 (quelle qu'en soit
    la cause) ;
  - **Parties finies en vie** ;
  - **Devinettes réussies** (Mr. White gagnant seul, `gagnantMrWhiteId`) ;
  - **Rôles spéciaux tenus** : nombre par rôle (Fantôme, Vengeur, Justicier, Cupidon), seulement
    les rôles tenus au moins une fois ; ligne absente s'il n'en a tenu aucun.
- Une ligne d'information sous la liste : « Sur les <n> parties enregistrées sur cet appareil. »,
  complétée, quand l'historique compte 200 parties, par « Les plus anciennes ne sont plus
  comptées. ».

**Cas limites**
- Parties d'avant F-007 / F-011 / F-012 : un rôle spécial absent vaut « aucun » (ADR 002) ; elles
  comptent dans toutes les statistiques, sans mention particulière.
- Joueur d'une seule partie perdue : 1 partie, 0 point, 0 victoire, taux 0 %.
- Taux : 1 victoire sur 3 parties = 33 % ; 2 sur 3 = 67 %.
- Joueur présent dans les 200 parties : statistiques sur 200.

### Req-2 — Titres

Un titre récompense **le meilleur** du groupe sur un critère, parmi tous les joueurs de
l'historique ; il est **exclusif** (ses détenteurs sont les joueurs à la meilleure valeur) et
**cumulable** (un joueur peut en détenir plusieurs).

**Critères d'acceptation**
- Cinq titres, chacun avec son critère et son **minimum** (en dessous, personne ne l'obtient) :

  | Titre (FR / EN) | Critère : le plus grand nombre de… | Minimum |
  |---|---|---|
  | Maître de l'infiltration / Master of disguise | victoires en infiltré (Undercover ou Mr. White) | 2 |
  | Devin / Mind reader | devinettes réussies | 1 |
  | Pilier des Civils / Pillar of the Civilians | victoires en Civil | 3 |
  | Toujours suspecté / Always suspected | éliminations au 1er tour | 2 |
  | Increvable / Unkillable | parties finies en vie | 3 |

- Ex aequo à la meilleure valeur : tous les ex aequo détiennent le titre.
- La fiche affiche, sous les statistiques, les titres du joueur avec leur raison (« Maître de
  l'infiltration : 4 victoires en infiltré ») ; aucun titre : la section n'apparaît pas.

**Cas limites**
- Historique d'une seule partie : seuls les titres dont le minimum est atteint (ex. « Devin » si
  Mr. White a deviné).
- Tous les joueurs à 0 sur un critère : personne ne détient ce titre.
- 20 joueurs ex aequo : tous détiennent le titre.

### Req-3 — Textes FR / EN

**Critères d'acceptation**
- Libellés, titres et raisons en clés `fr.json` / `en.json`, nombres accordés (« 1 victoire »,
  « 2 victoires » ; « 1 win », « 2 wins ») ; titres en forme neutre, sans accord de genre.

**Cas limites**
- Changement de langue fiche ouverte : contenu conservé, textes traduits.

## Exigences non-fonctionnelles

- **Performance** : statistiques et titres calculés à l'ouverture de la fiche sur au plus 200
  parties de 20 joueurs, < 100 ms, sans indicateur de chargement.
- **Sécurité** : lecture seule de l'historique ; aucune donnée ne quitte l'appareil (RG-9) ; noms
  affichés comme texte.
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640) ; e2e Chromium et WebKit ; aucune API nouvelle.
- **Accessibilité** : statistiques en liste de définitions lisible au lecteur d'écran (libellé
  puis valeur), titres en texte (pas d'icône seule), lisibles en thèmes clair et sombre.

## Architecture

### Modèles / schémas

Aucun changement : ni stockage, ni champ de `ResultatDePartie`, ni `schemaVersion`.

### Workflow

- Domaine pur (`src/classement/domain/`, exporté par `src/classement/index.ts`) :
  `statistiquesDe(historique, cleJoueur)` et `titres(historique)` (règles déclaratives : critère,
  minimum), sur `pointsDe` et la clé de joueur partagée (F-023).
- UI : sections « Statistiques » et « Titres » de la fiche joueur (F-023).

```mermaid
flowchart LR
  H[Historique] --> S[statistiquesDe joueur]
  H --> T[titres : meilleure valeur ≥ minimum]
  S --> F[Fiche joueur]
  T --> F
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Statistiques et titres par joueur

  Background:
    Given le classement ouvert depuis l'accueil

  Scenario: Statistiques d'un joueur
    Given « Alice » a joué 3 parties : Undercover gagnante en vie, Civile perdante éliminée au tour 1, Civile gagnante éliminée au tour 2
    When  j'ouvre la fiche d'« Alice »
    Then  je lis 3 parties, 2 victoires, 67 %, 1 victoire en Civil, 1 victoire en infiltré
    And   je lis 2 parties Civil, 1 Undercover, 0 Mr. White, 1 élimination au 1er tour, 1 partie finie en vie   # [règle : victoire = partie à points]

  Scenario: Rôles spéciaux tenus
    Given « Bob » a été Vengeur 2 fois et Fantôme 1 fois
    When  j'ouvre la fiche de « Bob »
    Then  je lis « Vengeur : 2 » et « Fantôme : 1 », sans ligne pour Justicier ni Cupidon

  Scenario: Parties anciennes sans rôle spécial
    Given « Chloé » a joué 2 parties enregistrées avant F-007
    When  j'ouvre la fiche de « Chloé »
    Then  ses 2 parties sont comptées et aucune ligne de rôles spéciaux n'est affichée   # [règle : champ absent = aucun rôle spécial (ADR 002)]

  Scenario: Titre au meilleur
    Given « Alice » a 4 victoires en infiltré et « Bob » 3
    When  j'ouvre la fiche d'« Alice »
    Then  je lis « Maître de l'infiltration : 4 victoires en infiltré »
    When  j'ouvre la fiche de « Bob »
    Then  il n'a pas ce titre                                          # [règle : titre exclusif au meilleur]

  Scenario: Titre partagé
    Given « Alice » et « Bob » ont chacun 3 éliminations au 1er tour, le maximum
    When  j'ouvre leurs fiches
    Then  tous deux détiennent « Toujours suspecté »                    # [règle : ex aequo partagent le titre]

  Scenario: Minimum non atteint
    Given le meilleur joueur n'a qu'1 victoire en infiltré
    When  j'ouvre sa fiche
    Then  il ne détient pas « Maître de l'infiltration »               # [règle : minimum par titre]

  Scenario: Titres cumulés
    Given « Chloé » a le plus de devinettes réussies (2) et le plus de parties finies en vie (5)
    When  j'ouvre la fiche de « Chloé »
    Then  je lis « Devin » et « Increvable »

  Scenario: Aucun titre
    Given « Damien » ne détient aucun titre
    When  j'ouvre sa fiche
    Then  la section des titres n'apparaît pas

  Scenario: Historique plein
    Given l'historique compte 200 parties
    When  j'ouvre une fiche
    Then  je lis « Sur les 200 parties enregistrées sur cet appareil. Les plus anciennes ne sont plus comptées. »

  Scenario: Noms regroupés
    Given « Zoé » a joué 1 partie et « zoe » 2 parties
    When  j'ouvre la fiche de « zoe »
    Then  je lis 3 parties                                              # [règle : même joueur = même nom sans casse ni accents]

  Scenario: Borne haute
    Given 200 parties de 20 joueurs
    When  j'ouvre une fiche
    Then  statistiques et titres s'affichent sans indicateur de chargement

  Scenario: Textes en anglais
    Given la langue active est l'anglais et « Alice » Maître de l'infiltration
    When  j'ouvre la fiche d'« Alice »
    Then  je lis « Master of disguise »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] `statistiquesDe` : chaque statistique, taux arrondi, parties anciennes, regroupement des noms, 200 parties (Req-1) - `src/classement/domain/statistiques.test.ts::statistiquesDe`
- [x] `titres` : meilleur, ex aequo, minimum, cumul, aucun, tous à 0 (Req-2) - `src/classement/domain/statistiques.test.ts::titres`
- [x] Fiche joueur : sections, mention des 200 parties, section des titres absente (Req-1, Req-2) - `src/ui/ecrans/FicheJoueur.test.tsx::fiche joueur : statistiques et titres (F-021)`
- [x] Clés FR / EN, accords (Req-3) - `src/ui/ecrans/FicheJoueur.test.tsx::changement de langue fiche ouverte`, `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`

### E2E UI (`/e2e`)
- [x] Historique injecté, fiche d'un joueur ouverte depuis le classement, statistiques et titre visibles (Chromium, WebKit) - `e2e/fiche-joueur.spec.ts::fiche joueur ouverte depuis le classement`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Pièges :
  - Réutiliser la clé de joueur et `pointsDe` de `classement` (pas de copie du barème).
  - « Éliminé au 1er tour » compte toute élimination au tour 1, y compris par le Vengeur ou le
    destin : simple et vérifiable sur `elimineAuTour`.
  - Amender F-004 (renvoi vers la fiche) à la livraison.
- Flux critique : non (vue en lecture seule, dérivée). Un e2e est demandé (Tests).
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Historique ancien** : tout est compté ; un champ absent vaut « aucun » (ADR 002), donc
     aucune donnée n'est réellement manquante, aucune mention particulière.
  2. **Cinq titres** (tableau de Req-2) sur des **nombres**, pas des taux (simple à comprendre,
     pas de seuil d'éligibilité en parties) ; chacun avec un minimum.
  3. **Titres exclusifs** au meilleur, **partagés** en cas d'ex aequo, **cumulables** par joueur.
  4. **Plafond de 200 parties** : mention affichée sur chaque fiche, complétée quand il est atteint.
  5. **Fiche** partagée avec F-023 (même écran) ; statistiques **depuis toujours**, quel que soit
     l'onglet du classement d'où elle est ouverte.
  6. **Pas de titre lié aux rôles spéciaux** (cohérent avec les faits marquants de F-020) ; les
     rôles spéciaux tenus figurent seulement en statistique.
  7. **Titres visibles dans la fiche seulement**, pas en badge dans la liste du classement.
- Livré le 2026-12-11 (choix d'implémentation : `docs/arbitrages-autonomes.md`, « Implémentation ») :
  domaine `src/classement/domain/statistiques.ts` (`statistiquesDe`, `titres`, règles
  déclaratives), écran `src/ui/ecrans/FicheJoueur.tsx` ouvert depuis `Classement.tsx`. La fiche
  (F-023 Req-1 : cartes en boutons « Fiche d’Alice », « Retour » sur l'onglet quitté) est livrée
  ici ; F-023 y ajoute « Renommer » et « Fusionner avec… ».
