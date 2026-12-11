---
id: F-015
title: Vote - désigner l'éliminé, puis révéler son rôle
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [F-001, F-007]
---

# F-015 — Désigner puis révéler

## Contexte

- Situation actuelle : au vote, toucher un joueur ouvre « Éliminer <nom> ? » OUI / NON ; OUI
  élimine et révèle aussitôt le rôle sur la grande carte d'élimination (UX-005). Après un tirage
  d'égalité ou le choix du Justicier, la même confirmation s'affiche ; NON ramène au vote complet
  (F-001 Req-6, F-007 Req-6). La confirmation du tirage est persistée (`vote.tirage`), celle d'une
  désignation directe ne l'est pas. La cible du Vengeur a sa propre confirmation (F-007 Req-7) ;
  le lié de Cupidon est emporté sans choix (F-011).
- Problème identifié : pas de suspense entre « on élimine Léa » et « Léa était… », et une erreur
  de doigt vue une seconde trop tard ne se rattrape plus, le rôle ayant été vu de tous (fiche
  `docs/specs/proposals/vote-designer-puis-reveler.md`).
- Toutes les questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11. La fiche
  recommandait de **remplacer** la confirmation actuelle (aucune étape ajoutée) : retenu.
- Amende l'ADR 001 (« l'éliminé est désigné dans l'app avec confirmation ») : amendement du
  2026-12-10 ; RG-5 réécrite dans `docs/CONTEXT.md`.
- Références : `docs/CONTEXT.md` (RG-5, Désignation, Révélation), ADR 001, ADR 002, specs F-001
  (Req-6), F-007 (Req-4, Req-6, Req-7, Req-12), F-019 (revote), UX-005, UX-012.

## Objectifs

- ✅ Désigner l'éliminé sans dévoiler son rôle, puis le révéler par un geste distinct
- ✅ Annuler une désignation avant la révélation, sans aucun effet sur la partie
- ✅ Garder exactement le nombre d'appuis d'aujourd'hui (la désignation remplace la confirmation)
- ✅ Appliquer les effets de l'élimination (devinette, vengeance, destin, victoire) à la seule
  révélation
- 🚫 Hors périmètre : vote secret ou dépouillement (ADR 001) ; son ou vibration de la révélation
  (F-022) ; désignation pour la cible du Vengeur ou le lié de Cupidon ; option pour revenir à
  l'ancienne confirmation

## Exigences fonctionnelles

### Req-1 — Écran « désigné »

**Critères d'acceptation**
- Au vote, toucher la carte d'un joueur en vie ouvre l'écran **« désigné »** (il remplace la
  confirmation « Éliminer <nom> ? ») : titre « Vote », grande carte **face cachée** (même gabarit
  que la carte d'élimination d'UX-005) portant « <nom> est désigné·e », le rôle n'étant ni affiché
  ni présent dans la page.
- Deux actions : « Révéler son rôle » (principale, focus placé dessus) et « Annuler ».
- « Abandonner la partie » reste disponible (F-001 Req-12).
- La désignation est **enregistrée** : fermeture ou rechargement → retour sur le même écran
  « désigné », rôle toujours caché.

**Cas limites**
- Double appui rapide sur une carte du vote : un seul écran « désigné ».
- Un rôle spécial déjà révélé du désigné (ex. Justicier qui a tranché) reste affiché sous son nom,
  comme sur la carte du vote ; aucun autre.
- Mr. White désigné : rien ne le distingue avant la révélation.

### Req-2 — Révéler

**Critères d'acceptation**
- « Révéler son rôle » élimine le joueur et affiche l'écran d'élimination actuel (rôle, rôles
  spéciaux, lien du destin, F-001 Req-6, F-007 Req-4) ; l'annonce du rôle est lue par les
  lecteurs d'écran (région `aria-live`).
- L'élimination et **tous ses effets** n'ont lieu qu'à ce moment : devinette de Mr. White,
  vengeance, élimination par le destin, test de victoire, enregistrement de l'élimination et du
  tour (ordre de F-007 / F-012 inchangé).
- Un 2e appui d'un double tap sur « Révéler son rôle » qui arrive sur l'écran d'élimination est
  ignoré (protection actuelle conservée).

**Cas limites**
- Révélation du dernier infiltré : fin de partie comme aujourd'hui (test de victoire).
- Révélation d'un Vengeur : écran de vengeance ensuite, comme aujourd'hui.

### Req-3 — Annuler

**Critères d'acceptation**
- « Annuler » (ou Échap, ou le retour du système) ramène au vote **sans aucun effet** : aucun
  joueur éliminé, tour, ordre de parole, éliminations et historique inchangés.
- Retour selon l'origine de la désignation :
  - carte touchée au vote → vote ;
  - carte touchée au revote (F-019) → revote, mêmes ex aequo ;
  - **tirage au sort** d'une égalité → **vote complet** (comme NON aujourd'hui) ; un nouveau
    tirage reste possible ;
  - **choix du Justicier** → **vote complet** (comme NON aujourd'hui) ; le Justicier reste révélé.

**Cas limites**
- Annuler puis désigner un autre joueur : seul le second est désigné.
- Annuler après un rechargement sur l'écran « désigné » : même retour que sans rechargement.

### Req-4 — Égalité et Justicier

**Critères d'acceptation**
- Après « Égalité » et le tirage au sort, l'écran « désigné » s'ouvre directement avec la mention
  « Tiré au sort parmi les ex aequo » ; il remplace l'annonce « Le sort désigne <nom> » suivie de
  la confirmation.
- Après le choix du Justicier, l'écran « désigné » s'ouvre avec la mention « Choisi par le
  Justicier ».

**Cas limites**
- Le Justicier se désigne lui-même : écran « désigné » à son nom, mention « Choisi par le
  Justicier ».

### Req-5 — Vengeur et Cupidon

**Critères d'acceptation**
- Seul l'éliminé **du vote** (vote, revote, tirage, Justicier) passe par l'écran « désigné ».
- La cible du Vengeur garde sa confirmation « Éliminer <nom> ? » puis l'écran d'élimination
  (F-007 Req-7, inchangé).
- Le lié de Cupidon est emporté sans désignation, après la révélation qui le déclenche (F-011,
  inchangé).

**Cas limites**
- Révélation d'un Cupidon dont le lié est le Vengeur (cumul F-012) : ordre de F-012 inchangé,
  aucune désignation supplémentaire.

### Req-6 — Règles du jeu et textes

**Critères d'acceptation**
- L'écran « Règles du jeu » (FR / EN) dit que l'éliminé est désigné puis son rôle révélé, et que
  la désignation peut être annulée avant la révélation.
- Textes en clés `fr.json` / `en.json`. L'app ne connaît pas le genre des joueurs : formulation
  épicène « <nom> est désigné·e » en FR, « <name> has been chosen » en EN ; « Révéler son rôle » /
  « Reveal role » ; « Annuler » / « Cancel ».

**Cas limites**
- Nom de 20 caractères : tient sur la carte à 320 px de large, coupé à la ligne sans déborder.

## Exigences non-fonctionnelles

- **Performance** : transitions < 100 ms comme F-001.
- **Sécurité / confidentialité** : à l'écran « désigné », le rôle et les rôles spéciaux non
  encore révélés ne sont **pas dans le DOM** (même règle que le mot à la distribution) ; garde de
  la partie en cours étendue au nouvel état (identifiant d'un joueur en vie, origine connue),
  sinon partie mise de côté par la lecture tolérante (F-001 Req-11).
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640) ; e2e Chromium et WebKit ; aucune API nouvelle.
- **Accessibilité** : focus sur « Révéler son rôle » à l'ouverture, Échap = Annuler, cibles
  ≥ 44 px, titre lu en premier, annonce du rôle en `aria-live` ; animation de retournement
  désactivée avec `prefers-reduced-motion`.

## Architecture

### Modèles / schémas

- Nouvel état persisté `designation { joueurId, origine: 'vote' | 'revote' | 'tirage' |
  'justicier' }` (avec les ex aequo du revote si `origine = 'revote'`), entre `vote` et
  `elimination` ; il remplace l'attente `vote.tirage` et l'attente du Justicier après son choix.
- Actions : `designer` (vote, revote, choix du Justicier), `reveler`, `annulerDesignation` ; le
  tirage d'égalité mène directement à `designation`.
- Lecture tolérante d'une partie enregistrée avant F-015 dans l'état `vote.tirage` (en attente de
  confirmation) : reprise sur l'écran « désigné » (origine `tirage`).
- `ResultatDePartie` et ADR 002 inchangés.

### Workflow

```mermaid
stateDiagram-v2
  Vote --> Designation: carte touchée (origine vote)
  Revote --> Designation: carte touchée (origine revote)
  Vote --> Designation: égalité → tirage (origine tirage)
  ChoixJusticier --> Designation: choix (origine justicier)
  Designation --> Elimination: révéler (effets appliqués)
  Designation --> Vote: annuler (origine vote, tirage, justicier)
  Designation --> Revote: annuler (origine revote)
  Elimination --> DevinetteMrWhite
  Elimination --> Vengeance
  Elimination --> TestVictoire
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Désigner puis révéler

  Background:
    Given une partie de 5 joueurs « Alice », « Bob », « Chloé », « Damien », « Eve », au vote du tour 1
    And   « Bob » est Undercover

  Scenario: Désigner puis révéler
    When  je touche la carte « Bob »
    Then  l'écran affiche « Bob est désigné·e » sur une carte face cachée, sans son rôle
    And   le focus est sur « Révéler son rôle »
    When  je touche « Révéler son rôle »
    Then  l'écran d'élimination affiche « Son rôle : Undercover »   # [règle : RG-5, rôle révélé à la révélation seulement]

  Scenario: La désignation remplace la confirmation
    When  je touche la carte « Bob »
    Then  aucune question « Éliminer Bob ? » n'est posée              # [règle : même nombre d'appuis qu'avant]

  Scenario: Annuler une erreur de doigt
    Given j'ai touché « Bob » au lieu de « Chloé »
    When  je touche « Annuler »
    Then  le vote est affiché avec les 5 joueurs en vie
    And   le tour, l'ordre de parole et les éliminations sont inchangés
    When  je touche « Chloé » puis « Révéler son rôle »
    Then  seule « Chloé » est éliminée                              # [règle : annuler avant la révélation, sans effet]

  Scenario: Le rôle n'est pas dans la page avant la révélation
    When  je touche la carte « Bob »
    Then  le texte « Undercover » n'est présent nulle part dans la page   # [règle : confidentialité, rôle absent du DOM]

  Scenario: Reprise sur l'écran désigné
    Given « Bob » est désigné
    When  je ferme puis rouvre l'application
    Then  l'écran « désigné » de « Bob » est affiché, rôle caché

  Scenario: Désignation par tirage au sort
    Given aucun Justicier en jeu
    When  je déclare une égalité entre « Alice » et « Bob » et touche « Tirer au sort »
    Then  l'écran « désigné » du joueur tiré s'affiche avec « Tiré au sort parmi les ex aequo »
    When  je touche « Annuler »
    Then  le vote complet est affiché, sans élimination              # [règle : annuler après un tirage = retour au vote]

  Scenario: Désignation par le Justicier
    Given « Eve » Justicière en vie et une égalité entre « Alice » et « Bob »
    When  « Eve » choisit « Alice »
    Then  l'écran « désigné » d'« Alice » s'affiche avec « Choisi par le Justicier »
    When  je touche « Annuler »
    Then  le vote complet est affiché et « Eve » reste affichée comme Justicière

  Scenario: Annuler au revote
    Given l'option de revote (F-019) et un revote entre « Alice » et « Bob »
    When  je touche « Alice » puis « Annuler »
    Then  le revote entre « Alice » et « Bob » est de nouveau affiché

  Scenario: Les effets n'arrivent qu'à la révélation
    Given « Damien » est Vengeur
    When  je touche « Damien »
    Then  aucun écran de vengeance n'est affiché
    When  je touche « Révéler son rôle » puis « Continuer »
    Then  l'écran de vengeance s'affiche                            # [règle : effets de l'élimination à la révélation]

  Scenario: Mr. White révélé puis devinette
    Given « Chloé » est Mr. White
    When  je touche « Chloé » puis « Révéler son rôle » puis « Continuer »
    Then  l'écran de devinette s'affiche

  Scenario: La cible du Vengeur garde sa confirmation
    Given « Damien » Vengeur vient d'être révélé et choisit de se venger
    When  il touche « Alice »
    Then  la question « Éliminer Alice ? » est posée, sans écran « désigné »   # [règle : désignation pour le vote seulement]

  Scenario: Lié de Cupidon emporté sans désignation
    Given « Alice » et « Eve » liées par Cupidon
    When  je désigne « Alice » et révèle son rôle
    Then  « Eve » est éliminée par le destin sans écran « désigné »

  Scenario: Révéler le dernier infiltré
    Given « Bob » est le seul infiltré en vie
    When  je désigne « Bob » et touche « Révéler son rôle » puis « Continuer »
    Then  la partie se termine par la victoire des Civils

  Scenario: Double appui sur Révéler
    Given « Bob » est désigné
    When  je touche deux fois très vite « Révéler son rôle »
    Then  l'écran d'élimination de « Bob » reste affiché, sans passer à la suite

  Scenario: Partie enregistrée avant F-015 en attente d'un tirage
    Given une partie enregistrée avant F-015 en attente de confirmation du tirage de « Alice »
    When  je la reprends
    Then  l'écran « désigné » d'« Alice » s'affiche avec « Tiré au sort parmi les ex aequo »

  Scenario: Abandon depuis l'écran désigné
    Given « Bob » est désigné
    When  je touche « Abandonner la partie » et confirme
    Then  la partie est abandonnée, rien n'est enregistré dans l'historique

  Scenario: Textes en anglais
    Given la langue active est l'anglais
    When  je touche la carte « Bob »
    Then  je lis « Bob has been chosen », « Reveal role » et « Cancel »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Machine à états : désigner, révéler, annuler selon l'origine (vote, revote, tirage, Justicier), effets à la révélation seulement, refus des actions invalides (Req-1 à Req-4) - `src/partie/domain/designation.test.ts::désigner puis révéler (F-015)`, `src/partie/domain/partieVote.test.ts::égalité : tire l’éliminé parmi les ex aequo et le désigne ; annuler revient au vote ; révéler l’élimine`
- [x] Vengeur et Cupidon inchangés (Req-5) - `src/partie/domain/designation.test.ts::le lié de Cupidon est emporté sans désignation, après la révélation`, `src/partie/domain/designation.test.ts::la cible du Vengeur est éliminée directement, sans désignation`, `src/ui/RolesSpeciaux.test.tsx::le Vengeur éliminé élimine un joueur en vie, après confirmation`, `src/ui/Cupidon.test.tsx::l’élimination d’un lié emporte l’autre, annoncé ; la fin le montre`
- [x] Garde de la partie en cours : nouvel état, partie d'avant F-015 en `vote.tirage` (Req-1) - `src/partie/infrastructure/depotPartieEnCours.test.ts::partie en cours avec une désignation (F-015)`, `src/ui/Designation.test.tsx::partie d’avant F-015 en attente du tirage : reprise sur l’écran « désigné » du tiré au sort`
- [x] Écran « désigné » : rôle absent du DOM, focus, Échap, double appui, mention de l'origine (Req-1, Req-2, Req-4) - `src/ui/Designation.test.tsx::écran « désigné » (F-015)`, `src/ui/ecrans/TourDeVote.test.tsx::égalité : l’app tire l’éliminé parmi les ex aequo et le désigne ; « Annuler » ramène au vote`
- [x] Règles du jeu et clés FR / EN (Req-6) - `src/ui/ecrans/Regles.test.tsx::s’ouvrent depuis l’accueil : rôles, tour de parole, vote, Mr. White et points ; « Retour » ramène à l’accueil`, `src/ui/Designation.test.tsx::en anglais : « has been chosen », « Reveal role », « Cancel »`, `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`

### E2E UI (`/e2e`)
- [x] Partie complète avec une désignation annulée puis une désignation révélée (Chromium, WebKit) ; mise à jour de `e2e/distribution.spec.ts` et `e2e/roles-speciaux.spec.ts` (la confirmation « Éliminer ? » du vote disparaît) - `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils : l’intrus repéré par son mot est éliminé`, `e2e/roles-speciaux.spec.ts::partie avec rôles spéciaux : Justicier, Fantôme et Vengeur jusqu’à la fin et l’historique`, `e2e/ergonomie.spec.ts::écran « désigné » à 320 px : prénom de 20 caractères dans la carte, sans défilement horizontal` (écrits ou adaptés le 2026-12-11, exécutés à l'intégration de la branche)

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Livré le 2026-12-11 : état persisté `designation { joueurId, origine, revote? }` (domaine
  `src/partie/domain/partie.ts`), actions `designer`, `reveler`, `annulerDesignation` ; `vote.tirage`
  supprimé (le tirage désigne directement), lu d'une partie d'avant F-015 et repris sur la
  désignation « tirage » (`src/partie/infrastructure/depotPartieEnCours.ts`) ; `eliminer` réservé à
  la cible du Vengeur ; « Retour au vote » du revote (F-019) devient `retourAuVote`. Écran
  `src/ui/ecrans/Designation.tsx`. Choix d'implémentation : `docs/arbitrages-autonomes.md`
  (« Implémentation », F-015). Amendements : F-001 Req-6, F-007 Req-6, F-019 Req-5,
  `docs/ARCHITECTURE.md`, `docs/specs/critical-flows.md`.
- Pièges :
  - Les e2e existants qui répondent « Oui » à « Éliminer <nom> ? » au vote sont à adapter
    (« Révéler son rôle ») ; ceux du Vengeur ne changent pas.
  - La désignation directe n'était pas persistée (état d'interface) : elle le devient.
  - Le Justicier se révèle quand il tranche (F-007 Req-4) : « Annuler » ne le recache pas.
  - Amender F-001 Req-6, F-007 Req-6 et l'écran « Règles du jeu » à la livraison.
- **Flux critique : oui** — modifie le vote des flux « Partie complète » et « Partie avec rôles
  spéciaux » ; à mettre à jour dans `docs/specs/critical-flows.md` à l'implémentation (non modifié
  ici pour ne pas bloquer la gate de la branche F-020 en cours).
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Remplace** la confirmation « Éliminer <nom> ? » au vote (un seul écran de garde, pas
     d'étape ajoutée).
  2. **Comportement par défaut**, pas d'option de préparation.
  3. **Après un tirage** ou **un choix du Justicier**, « Annuler » ramène au vote complet, comme
     NON aujourd'hui (un nouveau tirage reste possible) ; « le hasard a parlé » n'est pas imposé.
  4. **Vengeur et Cupidon** : seule l'élimination du vote passe par la désignation ; la cible du
     Vengeur garde sa confirmation, le lié de Cupidon reste automatique.
  5. **Désignation persistée** : un rechargement ne révèle rien et n'annule rien.
  6. **Formulation épicène** « <nom> est désigné·e » (l'app ne connaît pas le genre des joueurs).
  7. **Mention de l'origine** (« Tiré au sort parmi les ex aequo », « Choisi par le Justicier »)
     sur l'écran « désigné », à la place de l'annonce actuelle du tirage.
