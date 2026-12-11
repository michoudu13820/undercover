---
id: F-003
title: Écran Historique des parties (liste, détail, effacement)
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [F-001]
---

# F-003 — Historique des parties

## Contexte

- Situation actuelle : chaque partie terminée est enregistrée (`undercover:historique`, 200 au
  plus, F-001 Req-10), mais rien ne permet de la revoir.
- Problème identifié : le groupe veut retrouver les parties jouées (qui avait quel rôle, quels
  mots, qui a gagné) et pouvoir repartir de zéro.
- Décision (2026-12-04, demande « implémenter tout le backlog ») : écran accessible depuis
  l'accueil, détail d'une partie identique à l'écran de fin, effacement confirmé.

## Objectifs

- ✅ Voir la liste des parties jouées, de la plus récente à la plus ancienne
- ✅ Ouvrir une partie : mots, joueurs, rôles, points
- ✅ Effacer tout l'historique (et donc le classement), après confirmation
- 🚫 Hors périmètre : suppression d'une seule partie, recherche, filtres

## Exigences fonctionnelles

### Req-1 — Liste des parties

**Critères d'acceptation**
- Un bouton « Historique » de l'accueil ouvre l'écran ; « Retour » ramène à l'accueil.
- Chaque partie est une carte : date et heure (format de la langue active), camp gagnant, les deux
  mots, nombre de joueurs ; la plus récente en premier.
- Historique vide : « Aucune partie jouée pour l'instant. », pas de bouton d'effacement.

### Req-2 — Détail d'une partie

**Critères d'acceptation**
- Toucher une carte ouvre le détail : camp gagnant, les deux mots, chaque joueur avec son rôle et
  ses points (barème de `classement`, calculé à l'affichage), gagnants en tête — même présentation
  que l'écran de fin.
- « Retour » ramène à la liste.

### Req-3 — Effacement

**Critères d'acceptation**
- « Effacer l'historique » demande confirmation (« Les parties et le classement seront perdus. »).
- OUI : l'historique est vidé, l'écran affiche l'état vide. NON ou Échap : rien ne change.
- Écriture refusée par le stockage : message d'erreur actionnable, historique conservé.
- Amendement F-024 Req-5 (2026-12-11) : la confirmation propose aussi « Exporter d'abord » (export
  de NF-005, date du dernier export mémorisée) et reste ouverte ; OUI / NON inchangés.

## Architecture

- `historique/application/effacerHistorique.ts` (cas d'usage) ; `plusRecentesDAbord` (domaine).
- `ui/ecrans/Historique.tsx` ; détail partagé avec la fin : `ui/composants/DetailResultat.tsx`.
- Aucun changement du stockage.

## Scénarios

```gherkin
Feature: Historique des parties

  Scenario: Revoir une partie
    Given deux parties terminées
    When  j'ouvre l'historique depuis l'accueil
    Then  la plus récente est en premier
    When  je touche une partie
    Then  je vois ses mots, ses joueurs, leurs rôles et leurs points

  Scenario: Effacer l'historique
    Given une partie terminée
    When  j'efface l'historique et confirme
    Then  « Aucune partie jouée pour l'instant. » s'affiche
```

## Tests

### Unit / intégration
- [x] Liste, détail, retour, état vide (Req-1, Req-2) : `src/ui/ecrans/Historique.test.tsx::historique des parties`
- [x] Effacement confirmé, annulé, en échec (Req-3) : `src/ui/ecrans/Historique.test.tsx::effacement de l’historique`
- [x] Ordre et effacement (domaine, cas d'usage) : `src/historique/application/effacerHistorique.test.ts::effacerHistorique`

### E2E UI (`/e2e`)
- [x] Partie jouée puis revue dans l'historique et le classement : `e2e/ecrans-hors-partie.spec.ts::historique et classement après une partie`

Coverage attendue : 80 % des lignes modifiées.
