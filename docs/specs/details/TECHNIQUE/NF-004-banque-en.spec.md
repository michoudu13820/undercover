---
id: NF-004
title: Interface EN et banque de mots EN
category: Technique
priority: Could-Have
complexity: Moyen
status: Livré
depends_on: [NF-001, NF-006]
---

# NF-004 — Jouer en anglais

## Contexte

- L'interface est traduite en anglais depuis NF-001 (chaque clé ajoutée en FR et en EN, parité
  vérifiée par `scripts/validate_i18n_parity_convention.sh` et `src/i18n/I18nProvider.test.tsx`).
- Manque : la banque de mots n'existe qu'en français ; une partie en anglais distribue des mots
  français (`docs/ARCHITECTURE.md`, décision reportée « Banque de mots en anglais »).

## Exigences fonctionnelles

### Req-1 — Banque de mots selon la langue

**Critères d'acceptation**
- Une banque intégrée EN (`src/mots/infrastructure/banque-en.json`) : plus de 200 paires, aucun
  doublon, 2 mots distincts de 1 à 30 caractères par paire (mêmes règles que la banque FR).
- Au lancement, la banque tirée est celle de la langue active de l'interface (préférence
  `langue`) ; les paires perso s'y ajoutent quelle que soit la langue (F-002).
- Chaque banque est un fichier chargé à la demande, pré-caché hors ligne (NF-002).
- Amendé le 2026-12-11 (F-016, ADR 004) : chaque entrée des banques porte ses deux mots, sa
  catégorie et son niveau (`{"mots": [a, b], "categorie", "niveau"}`) ; banques enrichies (FR 454
  paires, EN 436), identifiants des paires existantes inchangés, chaque fichier sous 40 Ko.

## Tests

### Unit / intégration
- [x] Banque EN conforme et choisie par langue : `src/mots/infrastructure/banqueIntegree.test.ts::banque intégrée EN`

### E2E UI (`/e2e`)
- [x] Partie lancée en anglais avec des mots de la banque EN : `e2e/ecrans-hors-partie.spec.ts::en anglais`

Coverage attendue : 80 % des lignes modifiées.
