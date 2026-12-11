---
id: F-004
title: Écran Classement (points cumulés par joueur)
category: Metier
priority: Should-Have
complexity: Simple
status: Livré
depends_on: [F-001, F-003]
---

# F-004 — Classement

## Contexte

- Les points d'une partie sont calculés par le barème (ADR 001) à l'affichage, jamais stockés
  (`docs/ARCHITECTURE.md`). Le classement cumulé n'est visible nulle part.
- Décision (2026-12-04) : classement dérivé de l'historique ; un même joueur d'une partie à
  l'autre = même nom, sans tenir compte de la casse ni des accents (règle d'unicité des noms,
  F-001 Req-1). Le réinitialiser = effacer l'historique (F-003 Req-3).

## Objectifs

- ✅ Voir le total des points de chaque joueur, du premier au dernier
- 🚫 Hors périmètre : classement par période ; statistiques par rôle (amendé le
  2026-12-11 : livrées par F-021 dans la fiche joueur,
  `docs/specs/details/METIER/F-021-statistiques-titres-joueur.spec.md`)

## Exigences fonctionnelles

### Req-1 — Classement cumulé

**Critères d'acceptation**
- Un bouton « Classement » de l'accueil ouvre l'écran ; « Retour » ramène à l'accueil.
- Une carte par joueur : rang, nom (orthographe de sa partie la plus récente), total des points,
  nombre de parties et de victoires (partie où il a marqué des points).
- Tri : points décroissants, puis victoires décroissantes, puis nom ; ex aequo de points et de
  victoires = même rang (1, 1, 3).
- Historique vide : « Aucune partie jouée pour l'instant. ».
- Amendement F-021 / F-023 (2026-12-11) : chaque carte est un bouton (« Fiche d’Alice ») qui ouvre
  la **fiche joueur** (statistiques et titres F-021 ; renommer / fusionner F-023), « Depuis
  toujours » comme « Ce soir » (F-020).

## Architecture

- `classement/domain/classement.ts` : `calculerClassement(historique)` pur, sur `pointsDe`.
- `ui/ecrans/Classement.tsx`.

## Scénarios

```gherkin
Feature: Classement

  Scenario: Points cumulés
    Given « Alice » a gagné 2 points puis « alice » 10 points
    When  j'ouvre le classement
    Then  « alice » est 1re avec 12 points, 2 parties, 2 victoires
```

## Tests

### Unit / intégration
- [x] Cumul, regroupement par nom, tri et rangs ex aequo : `src/classement/domain/classement.test.ts::calculerClassement`
- [x] Écran et état vide : `src/ui/ecrans/Classement.test.tsx::écran classement`

### E2E UI (`/e2e`)
- [x] `e2e/ecrans-hors-partie.spec.ts::historique et classement après une partie`

Coverage attendue : 80 % des lignes modifiées.
