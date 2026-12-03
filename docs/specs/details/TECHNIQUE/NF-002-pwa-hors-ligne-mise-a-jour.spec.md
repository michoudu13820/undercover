---
id: NF-002
title: PWA installable, hors ligne, mise à jour automatique hors partie
category: Technique
priority: Must-Have
complexity: Moyen
status: Livré
depends_on: [NF-001]
---

# NF-002 (et F-005) — Application installable, jouable hors ligne, mise à jour toute seule

## Contexte

- Situation actuelle : site statique sans manifest ni service worker ; rien ne permet de
  l'installer sur l'écran d'accueil ni d'y jouer sans réseau ; une nouvelle version publiée n'est
  vue qu'en rechargeant la page.
- Problème identifié : le jeu se joue sur un téléphone, souvent sans réseau fiable ; une fois
  installé, il doit se mettre à jour sans que le joueur supprime puis réinstalle l'application
  (F-005, fiche `docs/specs/proposals/mise-a-jour-auto-pwa.md`).
- Décisions de l'utilisateur (2026-12-03) : dépendance `vite-plugin-pwa` acceptée ; mise à jour
  **automatique hors partie** (pas de bouton, jamais en pleine partie).

## Objectifs

- ✅ Installer l'application sur l'écran d'accueil (nom, icône d'espion, plein écran)
- ✅ Jouer une partie complète sans réseau après une première visite
- ✅ Appliquer une nouvelle version toute seule, sans réinstallation, jamais en pleine partie
- 🚫 Hors périmètre : notes de version, version minimale imposée, notifications push

## Exigences fonctionnelles

### Req-1 — Application installable

**Critères d'acceptation**
- Un manifest web est servi et référencé : nom « Undercover », langue `fr`, affichage
  `standalone`, orientation portrait, couleurs du thème, icônes 192 et 512 px (dont une
  « maskable ») tirées de l'icône d'espion (F-006).
- Un service worker est enregistré en production (pas en développement).

### Req-2 — Hors ligne

**Critères d'acceptation**
- Après une première visite, l'app shell, la banque de mots (chargée à la demande) et les icônes
  sont pré-cachés : sans réseau, l'application s'ouvre et une partie peut être lancée et jouée.
- Aucune requête réseau n'est nécessaire en partie (déjà vrai : tout est local).

### Req-3 — Mise à jour automatique hors partie (F-005)

**Critères d'acceptation**
- Quand une nouvelle version est disponible (vérifiée à l'ouverture et au retour au premier plan),
  elle est téléchargée en arrière-plan.
- Elle est appliquée (activation et rechargement) **seulement sur l'accueil** : tout de suite si
  l'accueil est affiché, sinon dès le retour à l'accueil, ou à l'ouverture suivante.
- Jamais pendant une partie (distribution → fin), ni sur la préparation (liste en cours de
  saisie perdue), ni sur l'écran de fin (points sous les yeux des joueurs).
- Aucune donnée perdue : tout l'état utile est déjà dans le `localStorage`.

**Cas limites**
- « Rejouer » enchaîne les parties sans repasser par l'accueil : la mise à jour attend l'accueil
  ou la prochaine ouverture.
- Hors ligne : aucune nouvelle version n'est trouvée ; l'app reste sur la version en cache.

## Exigences non-fonctionnelles

- **Performance** : pré-cache limité aux fichiers du build (quelques centaines de Ko).
- **Sécurité** : `sw.js` jamais mis en cache HTTP (SEC-001), sinon la nouvelle version n'est pas
  vue ; service worker de même origine uniquement.
- **Compatibilité** : Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR ; e2e du hors
  ligne sur Chromium (build de production servi par `vite preview`).

## Architecture

### Modèles / schémas

Aucun changement du stockage.

### Workflow

```mermaid
flowchart LR
  A[Nouvelle version publiée] --> B[SW installé en arrière-plan, en attente]
  B --> C{Écran = accueil ?}
  C -- oui --> D[Activation + rechargement]
  C -- non --> E[Attente du retour à l'accueil ou de la prochaine ouverture]
  E --> C
```

- `vite-plugin-pwa` (`registerType: 'prompt'` : l'activation est pilotée par l'app, pas
  inconditionnelle). Port `MiseAJourApp` (`src/partage/`) : `ecouter(rappel)` signale une version
  en attente, `appliquer()` l'active et recharge ; adaptateur `virtual:pwa-register` câblé dans
  `main.tsx`, faux en test.
- Règle pure « appliquer seulement sur l'accueil » dans `src/ui/App.tsx` (état d'écran).

## Scénarios

```gherkin
Feature: Application installable, hors ligne et à jour

  Scenario: Mise à jour sur l'accueil
    Given l'accueil est affiché
    When  une nouvelle version est prête
    Then  elle est appliquée aussitôt

  Scenario: Mise à jour différée pendant une partie
    Given une partie est en cours
    When  une nouvelle version est prête
    Then  rien ne change pendant la partie
    When  le groupe revient à l'accueil
    Then  la nouvelle version est appliquée

  Scenario: Jouer sans réseau
    Given l'application a été ouverte une fois avec le réseau
    When  elle est rouverte sans réseau
    Then  l'accueil s'affiche et une partie peut être lancée
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Mise à jour appliquée sur l'accueil seulement, différée en partie, en préparation et en fin (Req-3) : `src/ui/MiseAJour.test.tsx::mise à jour automatique hors partie`, `src/partage/miseAJourServiceWorker.test.ts::adaptateur service worker de la mise à jour`

### E2E UI (`/e2e`)
- [x] Manifest servi, service worker actif, application rouverte et partie lancée hors ligne (Req-1, Req-2) : `e2e/pwa.spec.ts::manifest servi`, `e2e/pwa.spec.ts::après une première visite`
- [x] En-têtes de sécurité et `sw.js` jamais mis en cache (SEC-001) : `e2e/pwa.spec.ts::netlify.toml`, `e2e/pwa.spec.ts::l’application fonctionne sous la CSP`

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Pièges : le service worker n'est pas actif en développement ; l'e2e du hors ligne tourne sur
  le build de production (`vite preview`).
- Arbitrages : décision `registerType: 'prompt'` de `docs/ARCHITECTURE.md` conservée, complétée
  par l'application automatique gardée (décision utilisateur du 2026-12-03).
