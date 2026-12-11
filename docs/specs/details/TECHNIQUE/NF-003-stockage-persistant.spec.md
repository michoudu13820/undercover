---
id: NF-003
title: Demander le stockage persistant
category: Technique
priority: Could-Have
complexity: Simple
status: Livré
depends_on: [F-001]
---

# NF-003 — Stockage persistant

## Contexte

- Un stockage non persistant peut être effacé par le navigateur (pression d'espace, Safari après
  inactivité) : historique, classement et paires perso perdus (`docs/ARCHITECTURE.md`, « Risques »).
- Décision (2026-12-04) : demander `navigator.storage.persist()` **après la première partie
  enregistrée** plutôt qu'à l'ouverture : le navigateur l'accorde plus volontiers à un site
  utilisé, et une éventuelle invite (Firefox) arrive quand l'enjeu est clair.

## Exigences fonctionnelles

### Req-1 — Demande de persistance

**Critères d'acceptation**
- Après l'enregistrement réussi d'un résultat (écran de fin), l'application demande la
  persistance, une fois par session, seulement si le stockage n'est pas déjà persistant.
- API absente (navigateur ancien) : rien ne se passe. Refus ou erreur : le jeu continue ;
  une erreur est journalisée (opération `stockage.persister`, corrélation `app`).

## Architecture

- Port `StockagePersistant` (`src/partage/stockagePersistant.ts`) et adaptateur sur
  `navigator.storage`, câblé dans `main.tsx` ; inerte par défaut (tests).
- Amendement F-024 Req-4 (2026-12-11) : lecture `estPersistant(): Promise<boolean | null>`
  (`persisted()` ; `null` si l'API est absente ou en erreur, journalisée `stockage.lirePersistance`,
  corrélation `app`), affichée sur l'écran Sauvegarde ; inerte : `null`.

## Tests

### Unit / intégration
- [x] Adaptateur : déjà persistant, demande, API absente, erreur journalisée : `src/partage/stockagePersistant.test.ts::stockage persistant`
- [x] Demandé une fois après une partie enregistrée : `src/ui/ecrans/Fin.test.tsx::stockage persistant demandé`
- [x] Lecture de la persistance (F-024) : oui, non, API absente, erreur journalisée : `src/partage/stockagePersistant.test.ts::estPersistant en erreur : inconnu (null), erreur « stockage.lirePersistance » journalisée`

Coverage attendue : 80 % des lignes modifiées.
