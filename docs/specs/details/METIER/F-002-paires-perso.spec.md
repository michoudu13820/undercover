---
id: F-002
title: Paires de mots perso (ajout, suppression, tirage avec la banque)
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [F-001, NF-006]
---

# F-002 — Mes paires de mots

## Contexte

- Le tirage (F-001 Req-3) puise dans la banque intégrée ; le port `chargerCandidates` prévoyait
  déjà les paires perso (`undercover:pairesPerso`, `docs/ARCHITECTURE.md`).
- Problème : un groupe veut jouer avec ses propres mots (blagues internes, thèmes).
- Décision (2026-12-04) : paires perso tirées **avec** la banque (même tirage, même règle
  anti-répétition) ; ordre des deux mots sans importance (le mot des Civils reste tiré au sort).

## Objectifs

- ✅ Ajouter une paire (deux mots), la retirer
- ✅ Les paires perso entrent dans le tirage avec la banque, sans doublon
- 🚫 Hors périmètre : tirer seulement dans ses paires, catégories, partage de paires

## Exigences fonctionnelles

### Req-1 — Ajouter une paire

**Critères d'acceptation**
- Un bouton « Mes paires » de l'accueil ouvre l'écran ; « Retour » ramène à l'accueil.
- Deux champs (« Premier mot », « Second mot ») et « Ajouter la paire ». Mots normalisés
  (espaces de bord retirés, espaces internes réduits), casse et accents gardés.
- Refus, message sous le formulaire, rien n'est ajouté : mot vide ; plus de 30 caractères ;
  deux mots identiques (sans casse ni accents) ; paire déjà dans mes paires (même identifiant,
  quel que soit l'ordre) ; 500 paires déjà enregistrées.
- Ajout réussi : la paire apparaît en tête de liste, les champs sont vidés, le focus revient au
  premier champ.
- Écriture refusée par le stockage : message d'erreur actionnable, liste inchangée.

### Req-2 — Retirer une paire

**Critères d'acceptation**
- Chaque paire a un bouton « Retirer <mot 1> / <mot 2> » ; la paire disparaît aussitôt (action
  réversible : il suffit de la ressaisir, sans confirmation).
- Amendement audit UX/UI du 2026-12-10, constat 11 (2026-12-11) : après un retrait, la barre fixe
  affiche « Paire « <mot 1> / <mot 2> » retirée. » (`role="status"`) et « Annuler », qui
  réenregistre la paire à sa place ; l'annulation disparaît à l'action suivante (ajout, retrait)
  ou en quittant l'écran. Toujours sans confirmation.
- Aucune paire : « Aucune paire perso. Les parties utilisent la banque intégrée. »

### Req-3 — Tirage avec la banque

**Critères d'acceptation**
- Les candidates du tirage = banque intégrée + paires perso ; une paire perso de même identifiant
  qu'une paire de la banque n'est comptée qu'une fois.
- Banque indisponible ou vide et au moins une paire perso : la partie se lance avec une paire perso.
- Amendé le 2026-12-11 (F-016, F-017, ADR 004) : règle par défaut, sans filtre ni option. Un
  filtre de catégories ou de niveau actif exclut les paires perso (non classées, F-016 Req-3) ;
  « Seulement mes paires » cochée, seules les paires perso sont candidates (F-017 Req-1).

## Architecture

- `mots/domain/pairesPerso.ts` : `ajouterPairePerso`, `retirerPairePerso`, `fusionnerCandidates`,
  garde `estListePairesPerso` ; `mots/infrastructure/depotPairesPerso.ts` (clé `pairesPerso`) ;
  `mots/application/chargerCandidates.ts` (banque + perso, câblé dans `main.tsx`).
- `ui/ecrans/MesPaires.tsx`.

## Scénarios

```gherkin
Feature: Mes paires de mots

  Scenario: Jouer avec une paire perso
    Given la banque est vide
    And   j'ajoute la paire « pizza » / « quiche »
    When  je lance une partie
    Then  les mots distribués sont « pizza » et « quiche »
```

## Tests

### Unit / intégration
- [x] Règles d'ajout, de retrait et de fusion : `src/mots/domain/pairesPerso.test.ts::paires perso`
- [x] Dépôt et chargement des candidates : `src/mots/infrastructure/depotPairesPerso.test.ts::dépôt des paires perso`, `src/mots/application/chargerCandidates.test.ts::chargerCandidates`
- [x] Écran, erreurs, retrait, tirage d'une paire perso : `src/ui/ecrans/MesPaires.test.tsx::mes paires`

### E2E UI (`/e2e`)
- [x] `e2e/ecrans-hors-partie.spec.ts::une paire perso ajoutée`

Coverage attendue : 80 % des lignes modifiées.
