---
id: F-022
title: Écran Réglages (langue, thème, taille du texte, animations, vibrations)
category: Metier
priority: Nice-to-Have
complexity: Moyen
status: Livré
depends_on: [NF-004]
---

# F-022 — Écran Réglages

## Contexte

- Situation actuelle : la topbar porte la langue (FR / EN) et un bouton de thème qui bascule
  clair / sombre ; au premier lancement, le thème suit `prefers-color-scheme`, puis le choix est
  mémorisé dans `undercover:preferences` (`{ langue, theme }`). La taille du texte dépend du seul
  réglage du téléphone ; les animations sont coupées par `prefers-reduced-motion` du système. Il
  n'existe ni son ni vibration.
- Problème identifié : régler l'app à son confort (texte plus grand, moins d'animations, retour
  tactile) au même endroit, sans dépendre des réglages système de chaque téléphone (fiche
  `docs/specs/proposals/ecran-reglages.md`).
- Décision de l'utilisateur (2026-12-10) : écran Réglages (langue, thème, taille du texte,
  animations, sons / vibrations) ; **aucune dépendance nouvelle ni fichier audio** sous licence
  douteuse ; si sons, Web Audio synthétisé ou rien — à trancher, recommandation : vibration et
  retour visuel, pas de son.
- Les autres questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- Références : `docs/CONTEXT.md` (Réglages), specs NF-004 (langues), NF-005 (export sans
  préférences), F-015 (révélation), WCAG 2.2 (1.4.4 redimensionnement du texte, 2.3.3 animations
  déclenchées par l'interaction).

## Objectifs

- ✅ Ouvrir un écran « Réglages » depuis l'accueil
- ✅ Y choisir la langue, le thème (clair / sombre / système), la taille du texte (3 crans), les
  animations (système / réduites) et les vibrations (activées / coupées)
- ✅ Voir chaque changement appliqué aussitôt et retrouvé au lancement suivant
- ✅ Garder les raccourcis langue et thème de la topbar
- 🚫 Hors périmètre : **sons** (aucun son, ni fichier ni synthèse) ; thèmes de couleurs
  personnalisés ; réglages par joueur ; animations forcées quand le système les réduit ;
  réglages inclus dans la sauvegarde ; bouton d'installation et état de protection (F-024)

## Exigences fonctionnelles

### Req-1 — Accès et application immédiate

**Critères d'acceptation**
- L'accueil porte un bouton secondaire « Réglages » ; l'écran Réglages a un titre et « Retour »
  vers l'accueil ; le retour du système (Android) vaut « Retour ».
- Chaque réglage s'applique **dès le changement**, sans bouton « Enregistrer », et est mémorisé
  (`undercover:preferences`) ; il est appliqué dès le démarrage suivant, avant le premier rendu
  (pas de flash d'un autre thème ou d'une autre taille).

**Cas limites**
- Écriture refusée par le stockage (quota) : le réglage s'applique pour la session, message non
  bloquant « Réglage non enregistré : espace de stockage plein. » ; erreur journalisée
  (`preferences.ecrire`, corrélation `app`).
- Préférences illisibles : mises de côté (lecture tolérante), valeurs par défaut.
- Réglages pendant une partie : l'écran Réglages ne s'ouvre que depuis l'accueil ; la topbar reste
  disponible partout pour la langue et le thème.

### Req-2 — Langue

**Critères d'acceptation**
- Deux choix, « Français » et « English », en boutons radio ; même effet que la topbar (NF-004) ;
  la topbar et l'écran restent synchronisés.

**Cas limites**
- Langue changée depuis la topbar, écran Réglages ouvert : le choix affiché suit.

### Req-3 — Thème

**Critères d'acceptation**
- Trois choix : « Clair », « Sombre », « Système » (suit `prefers-color-scheme`, y compris s'il
  change pendant que l'app est ouverte).
- **Défaut** pour une nouvelle installation : « Système ». Préférences existantes (« clair » ou
  « sombre » mémorisé) : gardées telles quelles.
- Le bouton de thème de la topbar reste : il bascule entre clair et sombre **explicites** (depuis
  « Système », il choisit l'inverse du thème affiché) ; son état « pressé » reflète le thème
  affiché.
- La couleur de la barre du navigateur (`theme-color`) suit le thème affiché.

**Cas limites**
- « Système » et un navigateur sans `prefers-color-scheme` : thème clair.

### Req-4 — Taille du texte

**Critères d'acceptation**
- Trois crans : « Normale » (défaut, 100 %), « Grande » (115 %), « Très grande » (130 %), appliqués
  **en plus** du réglage du téléphone (multiplicateur de la taille de base) ; un aperçu « Aa »
  montre la taille choisie.
- À « Très grande », sur un écran de 320 px de large, aucun écran de l'app ne défile
  horizontalement, aucun texte n'est tronqué ni superposé, et les barres d'actions fixes restent
  utilisables (UX-003).
- La mise en page tient aussi un zoom texte du navigateur à 200 % au cran « Normale » (WCAG 1.4.4).

**Cas limites**
- Prénom de 20 caractères à « Très grande » sur la carte de vote et la carte d'élimination : coupé
  à la ligne, jamais hors de la carte.
- Mot de 30 caractères (paire perso) révélé à « Très grande » : coupé à la ligne dans la carte.

### Req-5 — Animations

**Critères d'acceptation**
- Deux choix : « Comme le système » (défaut : animations sauf si le système demande de les
  réduire) et « Réduites » (aucune animation de retournement, d'apparition ni de transition,
  quel que soit le système).
- « Réduites » ne retire aucune information : chaque état final s'affiche directement.

**Cas limites**
- Système en mouvement réduit et « Comme le système » : animations réduites (inchangé).

### Req-6 — Vibrations

**Critères d'acceptation**
- Un interrupteur « Vibrations », **coupé par défaut**.
- Activé, le téléphone vibre brièvement à deux moments : à la **révélation du rôle d'un éliminé**
  (écran d'élimination, ou révélation de F-015) — une vibration de 200 ms ; à l'affichage de
  l'**écran de fin** — trois vibrations de 100 ms séparées de 100 ms. Le retour visuel actuel
  (grande carte, écran de fin) est inchangé.
- Aucun son n'est jamais émis par l'app.

**Cas limites**
- Appareil sans vibration (`navigator.vibrate` absent : Safari iOS, desktop) : l'interrupteur est
  affiché **désactivé** avec la raison « Non disponible sur cet appareil. ».
- Reprise d'une partie sur l'écran d'élimination ou de fin : pas de nouvelle vibration (une seule
  par moment de jeu).
- Mode silencieux du téléphone : le navigateur décide, l'app ne contourne rien.

### Req-7 — Textes FR / EN

**Critères d'acceptation**
- Tous les libellés et raisons en clés `fr.json` / `en.json` ; EN : « Settings », « Language »,
  « Theme », « Light », « Dark », « System », « Text size », « Normal », « Large », « Extra
  large », « Animations », « Like the system », « Reduced », « Vibrations ».

**Cas limites**
- Changement de langue sur l'écran Réglages : l'écran se traduit aussitôt, focus conservé sur le
  choix de langue.

## Exigences non-fonctionnelles

- **Performance** : application d'un réglage < 100 ms, sans recharger l'app ; aucun fichier
  téléchargé (ni audio, ni police) ; pas de dépendance nouvelle.
- **Sécurité** : garde de `Preferences` étendue (valeurs dans leurs listes, champs nouveaux
  facultatifs), valeur inconnue → défaut ; préférences hors de l'export (NF-005) ; RG-9.
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640, et 320 px de large pour Req-4) ; `navigator.vibrate` : Chrome / Firefox
  Android seulement (absent sur Safari iOS) ; `matchMedia` pour le thème système et les
  animations ; e2e Chromium et WebKit.
- **Accessibilité** : WCAG 2.2 AA ; groupes de radios avec `fieldset` / `legend`, interrupteur
  avec `role="switch"`, raison liée par `aria-describedby`, cibles ≥ 44 px ; Req-4 et Req-5
  améliorent 1.4.4 et 2.3.3.

## Architecture

### Modèles / schémas

- `Preferences` (`undercover:preferences`) : `theme: 'clair' | 'sombre' | 'systeme'`, plus
  `tailleTexte?: 'normale' | 'grande' | 'tresGrande'`, `animations?: 'systeme' | 'reduites'`,
  `vibrations?: boolean` (absents = défauts) ; lecture tolérante, pas de montée de `schemaVersion`.

### Workflow

- Application par attributs sur `<html>` (ex. `data-theme`, `data-taille-texte`,
  `data-animations`) et variables CSS de `src/styles/tokens.css` ; lecture des préférences avant
  le premier rendu (`main.tsx`).
- Port `Vibreur` (`src/partage/`) : `disponible`, `vibrer(motif)` ; adaptateur sur
  `navigator.vibrate`, câblé dans `main.tsx`, inerte en test ; appelé par l'UI aux deux moments
  de Req-6, une seule fois par moment (pas à la reprise).
- UI : écran `Reglages.tsx`, bouton à l'accueil ; topbar inchangée dans sa forme.

```mermaid
flowchart LR
  A[Accueil] -- Réglages --> R[Écran Réglages]
  R -- changement --> P[Préférences mémorisées]
  P --> H[Attributs html + variables CSS]
  P --> V[Vibreur actif ?]
  T[Topbar langue / thème] --> P
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Écran Réglages

  Background:
    Given l'accueil est affiché

  Scenario: Ouvrir les réglages
    When  je touche « Réglages »
    Then  l'écran « Réglages » affiche langue, thème, taille du texte, animations et vibrations
    When  je touche « Retour »
    Then  l'accueil est affiché

  Scenario: Thème système par défaut
    Given une première visite, système en mode sombre
    When  j'ouvre les réglages
    Then  le thème « Système » est choisi et l'app est sombre
    When  le système passe en mode clair
    Then  l'app passe en clair sans recharger                        # [règle : Système suit prefers-color-scheme]

  Scenario: Préférence existante gardée
    Given le thème « sombre » mémorisé avant F-022
    When  j'ouvre les réglages
    Then  le thème « Sombre » est choisi

  Scenario: Bouton de thème de la topbar depuis Système
    Given le thème « Système » et le système en clair
    When  je touche le bouton de thème de la topbar
    Then  l'app passe en sombre et les réglages montrent « Sombre »   # [règle : la topbar choisit un thème explicite]

  Scenario: Texte très grand
    When  je choisis « Très grande »
    Then  le texte de l'app passe à 130 % aussitôt
    And   à 320 px de large, la préparation, le vote et l'écran de fin ne défilent pas horizontalement

  Scenario: Prénom long en très grand
    Given la taille « Très grande » et un joueur nommé « Marie-Charlotte Dupo » (20 caractères)
    When  le vote s'affiche
    Then  son nom tient dans sa carte, coupé à la ligne

  Scenario: Animations réduites
    Given le système n'a pas demandé de réduire les animations
    When  je choisis « Réduites » puis révèle une carte à la distribution
    Then  la carte s'affiche retournée sans animation                # [règle : Réduites prime sur le système]

  Scenario: Vibrations activées
    Given un téléphone Android et « Vibrations » activées
    When  le rôle d'un éliminé est révélé
    Then  le téléphone vibre 200 ms
    When  la partie se termine
    Then  le téléphone vibre trois fois

  Scenario: Vibrations coupées par défaut
    Given une première visite
    When  le rôle d'un éliminé est révélé
    Then  le téléphone ne vibre pas                                  # [règle : vibrations coupées par défaut]

  Scenario: Pas de vibration disponible
    Given un iPhone (Safari iOS)
    When  j'ouvre les réglages
    Then  l'interrupteur « Vibrations » est désactivé avec « Non disponible sur cet appareil. »

  Scenario: Pas de nouvelle vibration à la reprise
    Given « Vibrations » activées et l'app fermée sur l'écran de fin
    When  je rouvre l'application
    Then  le téléphone ne vibre pas

  Scenario: Réglage gardé au redémarrage
    Given la taille « Grande » et le thème « Clair » choisis
    When  je ferme puis rouvre l'application
    Then  le texte est à 115 % et le thème clair dès le premier affichage

  Scenario: Stockage plein
    Given le stockage refuse l'écriture
    When  je choisis « Grande »
    Then  le texte passe à 115 % et je lis « Réglage non enregistré : espace de stockage plein. »

  Scenario: Préférence inconnue
    Given des préférences mémorisées avec la taille « enorme »
    When  l'app démarre
    Then  la taille « Normale » s'applique                            # [règle : valeur inconnue = défaut]

  Scenario: Aucun son
    Given toutes les options activées
    When  je joue une partie complète
    Then  l'app n'émet aucun son

  Scenario: Langue depuis les réglages
    When  je choisis « English »
    Then  l'écran devient « Settings » et la topbar montre EN sélectionné
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Garde `Preferences` : anciens formats, champs nouveaux, valeurs inconnues (Req-1) - `src/ui/preferences.test.ts::garde telles quelles des préférences d’avant F-022 et complète les champs absents par leurs défauts`, `src/ui/preferences.test.ts::remplace une valeur inconnue (%s) par son défaut, sans mettre de côté le reste`, `src/ui/Reglages.test.tsx::préférence inconnue (taille « enorme ») : la taille « Normale » s’applique`
- [x] Thème : système, changement du système, bascule de la topbar, `theme-color` (Req-3) - `src/partage/themeSysteme.test.ts::prévient à chaque changement du système, jusqu’à ce qu’on cesse d’écouter`, `src/ui/preferences.test.ts::la bascule de la topbar depuis %s (système sombre %s) choisit le thème explicite %s`, `src/ui/Reglages.test.tsx::première visite : « Système » choisi, l’app suit le système, y compris quand il change`, `src/ui/Reglages.test.tsx::le bouton de la topbar, depuis « Système » en clair, choisit « Sombre » explicite`, `src/ui/appliquerPreferences.test.ts::thème %s, système sombre %s : data-theme=%s et barre du navigateur %s`
- [x] Attributs appliqués avant le rendu ; quota non bloquant journalisé (Req-1, Req-4, Req-5) - `src/ui/appliquerPreferences.test.ts::taille du texte %s : data-taille-texte` (fonction appelée par `main.tsx` avant `createRoot`), `src/ui/Reglages.test.tsx::stockage plein : le réglage s’applique pour la session, message non bloquant, erreur journalisée`, `src/ui/defilement.test.ts::animations « Réduites » dans les réglages, système sans préférence : défile sans animation`
- [x] Port `Vibreur` : disponible ou non, motifs, une vibration par moment, pas à la reprise (Req-6) - `src/partage/vibreur.test.ts::indisponible sans navigator.vibrate (Safari iOS, desktop) : vibrer ne fait rien`, `src/ui/vibrations.test.ts::pas de vibration pour %s (une seule par moment de jeu)`, `src/ui/Reglages.test.tsx::activées : 200 ms à la révélation du rôle de l’éliminé, trois fois à la fin`, `src/ui/Reglages.test.tsx::reprise sur l’écran d’élimination : pas de nouvelle vibration`
- [x] Écran Réglages : radios, interrupteur, raison de désactivation, retour, clés FR / EN (Req-2, Req-7) - `src/ui/Reglages.test.tsx::s’ouvre depuis l’accueil et y revient par « Retour »`, `src/ui/Reglages.test.tsx::appareil sans vibration : interrupteur désactivé, avec sa raison`, `src/ui/Reglages.test.tsx::« English » traduit l’écran aussitôt, synchronise la topbar et garde le focus sur le choix`, `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`

### E2E UI (`/e2e`)
- [x] Ouvrir Réglages, choisir « Très grande » et « Sombre », vérifier l'absence de défilement horizontal à 320 px sur la préparation, le vote et la fin, puis redémarrage (Chromium, WebKit) - `e2e/reglages.spec.ts::réglages : texte très grand et thème sombre, rien ne défile à 320 px, gardés au redémarrage` (écrit le 2026-12-11, lancé à l'intégration, comme les 4 autres tests de `e2e/reglages.spec.ts`)

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Pièges :
  - Les tailles de `tokens.css` sont en `rem` : le multiplicateur s'applique à la taille de base
    de `<html>` (en pourcentage, pour respecter le réglage du téléphone).
  - `prefers-reduced-motion` est testé par des media queries CSS : « Réduites » doit couper les
    mêmes animations via l'attribut, sans dupliquer chaque règle à la main si possible.
  - La vibration de la révélation se déclenche à l'entrée sur l'écran d'élimination ; avec F-015,
    c'est le même écran (révélation).
  - Ajouter les champs à la clé `undercover:preferences` de `docs/ARCHITECTURE.md` (`/architect`) :
    fait à la livraison (2026-12-11).
- Flux critique : non (confort d'affichage, aucune donnée de jeu). Un e2e est demandé (Tests).
- Décision de l'utilisateur (2026-12-10) : voir Contexte.
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Pas de son** du tout (ni fichier, ni Web Audio) : **vibrations** seulement, plus le retour
     visuel existant ; sons reportés.
  2. **Vibrations coupées par défaut** (l'app ne vibre pas aujourd'hui ; rien ne change sans
     geste), à deux moments : révélation du rôle d'un éliminé et fin de partie.
  3. **Topbar** : langue et thème y restent en raccourci (thème : bascule clair / sombre
     explicite) ; l'écran Réglages ajoute « Système » et le reste.
  4. **Thème « Système »** par défaut pour une nouvelle installation ; préférences existantes
     gardées.
  5. **Taille du texte** : 3 crans 100 / 115 / 130 %, multipliés au réglage du téléphone.
  6. **Animations** : « Comme le système » / « Réduites » ; pas de « forcées » (on ne contredit
     pas un besoin d'accessibilité du système).
  7. **Réglages hors sauvegarde** (NF-005 exclut déjà les préférences).
  8. **Appareil sans vibration** : interrupteur affiché désactivé avec sa raison (convention du
     projet), pas masqué.
  9. **Installer l'app et état de protection** restent à l'accueil et sur l'écran Sauvegarde
     (F-024), pas dans les Réglages.
