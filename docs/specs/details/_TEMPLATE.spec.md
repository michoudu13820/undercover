---
id: F-000
title: Titre court de la feature
category: Metier          # Metier | Technique | Securite | Qualite | Business
priority: Should-Have     # Must-Have | Should-Have | Nice-to-Have
complexity: Moyen         # Facile | Moyen | Complexe
status: TODO              # TODO | In Progress | Livré
depends_on: []            # [F-005, NF-003]
---

# F-000 — Titre complet de la feature

## Contexte

- Situation actuelle :
- Problème identifié :
- Références métier / légales applicables :

## Objectifs

- ⏳ Objectif 1 (action vérifiable)
- ⏳ Objectif 2
- 🚫 Hors périmètre : …

## Exigences fonctionnelles

### Req-1 — <titre>

Description.

**Critères d'acceptation**
- …

**Cas limites**
- Liste vide / valeur nulle / concurrence / permission refusée : …

### Req-2 — <titre>

…

## Exigences non-fonctionnelles

- **Performance** : seuils, index, cache (ou « aucune »)
- **Sécurité** : isolation, validation entrée/sortie, permissions (ou « aucune »)
- **Compatibilité** : navigateurs et appareils cibles (moteur et version minimale, ex. Safari iOS ≥ 17.2),
  versions runtime (ou « aucune ») ; les tests e2e couvrent chaque moteur cible

## Architecture

### Modèles / schémas

Changements de modèle de données (ou « aucun »).

### Workflow

```mermaid
flowchart LR
  A[…] --> B[…]
```

### API

| Méthode | Route | Rôle |
|---|---|---|
| GET | /api/… | … |

## Scénarios

```gherkin
Feature: <nom fonctionnel>

  Background:
    Given <contexte partagé>

  Scenario: <cas nominal>
    Given <précondition>
    When  <action>
    Then  <résultat attendu>          # [règle : …]

  Scenario: <cas d'erreur>
    Given <précondition>
    When  <action invalide>
    Then  <erreur attendue>

  Scenario: <cas limite>
    ...
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [ ] …

### E2E UI (`/e2e`)
- [ ] …

### E2E API (`/e2e-api`)
- [ ] …

Coverage attendue : …

## Notes

- Pièges :
- Arbitrages :
- À valider :
