---
id: F-019
title: Revote entre les ex aequo (option au lancement)
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [F-001, F-007]
---

# F-019 — Revote entre les ex aequo

## Contexte

- Situation actuelle : au vote, « Égalité » permet de sélectionner au moins 2 ex aequo ; l'app tire
  l'éliminé au sort parmi eux, puis demande « Éliminer <nom> ? » (NON : retour au vote) ; un
  Justicier en vie choisit à la place du tirage (ADR 001, RG-5, F-001 Req-6, F-007 Req-6).
- Problème identifié : beaucoup de groupes jouent la règle de table « en cas d'égalité, les ex
  aequo se défendent puis on revote entre eux » ; le tirage au sort leur paraît arbitraire
  (fiche `docs/specs/proposals/revote-ex-aequo.md`).
- Décisions de l'utilisateur (2026-12-10) : option **choisie au lancement** (préparation) ;
  **tirage au sort reste le défaut** ; la décision amende l'ADR 001 et RG-5 (amendement du
  2026-12-10 de l'ADR 001, RG-5 réécrite dans `docs/CONTEXT.md`).
- Les autres questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- F-015 (désigner puis révéler) change la confirmation de l'éliminé sur le même écran ; cette spec
  décrit le revote avec la confirmation actuelle, et F-015 s'y applique ensuite (voir Req-5).
- Références : `docs/CONTEXT.md` (RG-4, RG-5, RG-10, Égalité, Revote), ADR 001 (amendement
  F-019), ADR 002 (Justicier), specs F-001 (Req-5, Req-6), F-007 (Req-5, Req-6), F-015.

## Objectifs

- ✅ Choisir à la préparation « Égalité : revote entre les ex aequo », décochée par défaut
- ✅ Option cochée : à l'égalité, les ex aequo se défendent puis le groupe revote entre eux seuls
- ✅ Départager une nouvelle égalité au revote par tirage au sort
- ✅ Garder le Justicier prioritaire sur le revote
- ✅ Retrouver l'option à la préparation suivante et avec « Rejouer »
- 🚫 Hors périmètre : vote secret ou décompte des voix (ADR 001) ; plusieurs revotes ou nombre de
  revotes réglable ; minuteur de défense (F-013, écarté) ; option changée en cours de partie

## Exigences fonctionnelles

### Req-1 — Option à la préparation

**Critères d'acceptation**
- La préparation porte une section « Égalité au vote » avec une case « Revote entre les ex
  aequo », **décochée par défaut**, et son aide : « En cas d'égalité, les ex aequo se défendent
  puis le groupe revote entre eux. Sinon : tirage au sort. ».
- L'option est retenue au lancement et vaut pour toute la partie ; elle ne se change pas en cours
  de partie.
- Option décochée : égalité tranchée comme aujourd'hui (tirage au sort, ou Justicier).

**Cas limites**
- Partie lancée avant F-019 (champ absent) puis reprise : sans revote.
- 3 joueurs : option proposée comme pour tout nombre de joueurs (aucun minimum).

### Req-2 — Revote

**Critères d'acceptation**
- Option cochée, **sans Justicier en vie** : à l'égalité, la sélection d'au moins 2 ex aequo est
  inchangée ; le bouton de validation devient « Revoter entre eux » (au lieu de « Tirer au
  sort »).
- L'écran de vote passe en **revote** : titre « Revote », consigne « Égalité entre A, B et C :
  chacun se défend à tour de rôle, dans l'ordre de la liste, puis le groupe revote entre eux. »,
  visible sans défiler ; seules les cartes des ex aequo sont proposées, dans l'ordre de la liste.
- Toucher une carte d'ex aequo désigne l'éliminé comme au vote (confirmation actuelle, ou
  désignation de F-015 une fois livré) ; l'élimination est **une élimination au vote** (premier à
  parler au tour suivant : voisin de gauche de l'éliminé, RG-4 ; Vengeur, Cupidon, devinette
  inchangés).
- Le revote propose « Retour au vote » : ramène au vote complet, sans élimination (comme NON après
  un tirage aujourd'hui).
- Le Fantôme éliminé vote aussi au revote ; l'app le rappelle comme au vote (F-007 Req-5).
- Un ex aequo peut voter et se désigner lui-même : le vote reste oral (ADR 001).

**Cas limites**
- Tous les joueurs en vie sélectionnés comme ex aequo (ex. 3 en vie, 3 ex aequo) : revote entre
  tous, accepté.
- Moins de 2 ex aequo sélectionnés : validation refusée, raison « Sélectionnez au moins 2
  joueurs » (inchangé).
- Rechargement ou fermeture pendant le revote : reprise sur le revote, mêmes ex aequo.
- Abandon pendant le revote : possible, confirmé (F-001 Req-12).

### Req-3 — Nouvelle égalité au revote

**Critères d'acceptation**
- Le revote porte un bouton « Encore égalité » : il ouvre la sélection d'au moins 2 joueurs
  **parmi les ex aequo du revote**, puis « Tirer au sort » : l'app tire l'éliminé parmi eux, comme
  aujourd'hui. Il n'y a **jamais de second revote**.
- Après ce tirage, la confirmation et son NON suivent F-001 Req-6 (NON : retour au vote complet).
  Amendé le 2026-12-11 : depuis F-015, le tiré au sort est désigné (Req-5) ; « Annuler » ramène
  au vote complet.

**Cas limites**
- Moins de 2 joueurs sélectionnés à « Encore égalité » : tirage refusé, même raison.
- Un joueur hors des ex aequo du revote ne peut pas être sélectionné (sa carte n'est pas
  proposée).

### Req-4 — Justicier

**Critères d'acceptation**
- **Justicier en vie** : il tranche l'égalité **d'emblée**, comme aujourd'hui (F-007 Req-6), que
  l'option soit cochée ou non ; pas de revote.
- Justicier éliminé ou absent : l'option s'applique (revote).

**Cas limites**
- Justicier en vie et option cochée : la consigne d'égalité reste celle du Justicier
  (« le Justicier choisira parmi eux »), bouton « Le Justicier tranche ».

### Req-5 — Articulation avec F-015 (désigner puis révéler)

**Critères d'acceptation**
- Une fois F-015 livré, toute désignation faite au revote (carte d'ex aequo ou tirage de « Encore
  égalité ») passe par l'écran « désigné » de F-015. « Annuler » y ramène : au revote (mêmes ex
  aequo) après une désignation au revote ; au vote complet après un tirage (règle de F-015).

**Cas limites**
- Rechargement sur l'écran « désigné » issu d'un revote, puis « Annuler » : retour au revote,
  mêmes ex aequo.

### Req-6 — Mémorisation, « Rejouer », historique

**Critères d'acceptation**
- L'option est mémorisée au lancement avec les autres réglages (`ReglagesMemorises`), reproposée
  à la préparation suivante et reprise par « Rejouer ».
- L'historique ne consigne ni l'option ni les revotes : le résultat ne change pas (éliminations
  par tour, inchangées).
- L'écran « Règles du jeu » (FR / EN) décrit l'option dans son paragraphe sur l'égalité.

**Cas limites**
- Réglages d'avant F-019 (champ absent) : option décochée.

### Req-7 — Textes FR / EN

**Critères d'acceptation**
- Tous les textes de Req-1 à Req-6 en clés `fr.json` / `en.json` ; liste des ex aequo écrite avec
  « et » (« A, B et C » ; « A, B and C »).
- EN : « Tie: revote between tied players », « Revote », « Back to the vote », « Tie again ».

**Cas limites**
- Changement de langue pendant le revote : mêmes ex aequo, textes traduits.

## Exigences non-fonctionnelles

- **Performance** : transitions < 100 ms comme F-001 ; aucune requête réseau.
- **Sécurité** : noms affichés en texte ; garde de la partie en cours et de `ReglagesMemorises`
  étendues (option : `true` ou absente ; ex aequo du revote : identifiants de joueurs en vie,
  sinon partie mise de côté par la lecture tolérante, F-001 Req-11).
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640) ; e2e Chromium et WebKit ; aucune API nouvelle.
- **Accessibilité / mobile** : consigne du revote visible sans défiler à 360×640 avec 20 ex aequo
  (cartes compactes au-delà de 6, comme UX-012) ; « Encore égalité » et « Retour au vote » dans la
  barre fixe, cibles ≥ 44 px ; titre « Revote » lu en premier.

## Architecture

### Modèles / schémas

- `Partie.revoteExAequo?: true` (option retenue au lancement ; absente : tirage) — lecture
  tolérante, pas de montée de `schemaVersion`, comme `cumulRolesSpeciaux`.
- État `vote` : ex aequo du revote en cours (`revote?: identifiants`), persisté.
- `ReglagesMemorises.revoteExAequo?: boolean`.
- `ResultatDePartie` inchangé ; « Rejouer » lit l'option dans `ReglagesMemorises`.

### Workflow

Amendé le 2026-12-11 (aligné sur `src/partie/domain/partie.ts`) : depuis F-015, le tirage
désigne directement le joueur tiré (état `designation`, origine « tirage ») ; l'état `Tirage`
avec OUI / NON de la version du 2026-12-10 n'existe plus (`vote.tirage` supprimé). Le choix du
Justicier et le revote restent des variantes de l'état `vote` (`exAequo`, `revote`).

```mermaid
stateDiagram-v2
  Vote --> Vote_Revote: égalité, option cochée, pas de Justicier en vie
  Vote --> ChoixJusticier: égalité, Justicier en vie
  Vote --> Designation: égalité, option décochée, pas de Justicier en vie (tirage au sort)
  ChoixJusticier --> Designation: carte d'un ex aequo
  Vote_Revote --> Designation: carte d'un ex aequo
  Vote_Revote --> Designation: encore égalité (≥ 2 parmi les ex aequo, tirage au sort)
  Vote_Revote --> Vote: retour au vote
  Designation --> Elimination: révéler
  Designation --> Vote_Revote: annuler, désignation par une carte au revote
  Designation --> Vote: annuler, désignation par un tirage
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Revote entre les ex aequo

  Background:
    Given une partie de 6 joueurs « Alice », « Bob », « Chloé », « Damien », « Eve », « Fanny », au vote

  Scenario: Par défaut, tirage au sort
    Given la partie lancée sans cocher « Revote entre les ex aequo »
    When  je déclare une égalité entre « Alice » et « Bob »
    Then  le bouton de validation est « Tirer au sort »             # [règle : RG-5, tirage par défaut]

  Scenario: Revote entre les ex aequo
    Given la partie lancée avec « Revote entre les ex aequo » cochée, sans rôle spécial
    When  je déclare une égalité entre « Alice » et « Bob » et touche « Revoter entre eux »
    Then  l'écran « Revote » dit « Égalité entre Alice et Bob : chacun se défend à tour de rôle, dans l'ordre de la liste, puis le groupe revote entre eux. »
    And   seules les cartes « Alice » et « Bob » sont proposées
    When  je désigne « Bob » et confirme
    Then  « Bob » est éliminé et son rôle révélé                     # [règle : RG-5, revote si l'option est cochée]

  Scenario: L'éliminé au revote compte comme éliminé au vote
    Given le revote entre « Bob » et « Chloé », option cochée
    When  « Chloé » est éliminée au revote et la partie continue
    Then  le premier à parler au tour suivant est « Damien »         # [règle : RG-4, voisin de gauche de l'éliminé au vote]

  Scenario: Nouvelle égalité au revote
    Given le revote entre « Alice », « Bob » et « Chloé »
    When  je touche « Encore égalité », sélectionne « Alice » et « Chloé » et touche « Tirer au sort »
    Then  l'éliminé est tiré au sort entre « Alice » et « Chloé »
    And   aucun second revote n'est proposé                         # [règle : égalité au revote = tirage]

  Scenario: Sélection insuffisante à la nouvelle égalité
    Given le revote entre « Alice » et « Bob »
    When  je touche « Encore égalité » et ne sélectionne que « Alice »
    Then  « Tirer au sort » est désactivé avec la raison « Sélectionnez au moins 2 joueurs »

  Scenario: Retour au vote depuis le revote
    Given le revote entre « Alice » et « Bob »
    When  je touche « Retour au vote »
    Then  le vote complet est affiché, avec les 6 joueurs en vie, et personne n'est éliminé

  Scenario: Le Justicier tranche d'emblée
    Given la partie lancée avec l'option cochée et « Eve » Justicière en vie
    When  je déclare une égalité entre « Alice » et « Bob »
    Then  le bouton est « Le Justicier tranche » et aucun revote n'a lieu   # [règle : Justicier prioritaire sur le revote]

  Scenario: Justicier éliminé, le revote s'applique
    Given la partie lancée avec l'option cochée et la Justicière « Eve » éliminée
    When  je déclare une égalité entre « Alice » et « Bob »
    Then  le bouton est « Revoter entre eux »

  Scenario: Le Fantôme vote au revote
    Given « Fanny » Fantôme éliminée et un revote entre « Alice » et « Bob »
    When  l'écran « Revote » s'affiche
    Then  je lis « Vote aussi : Fanny (Fantôme) »

  Scenario: Reprise pendant le revote
    Given le revote entre « Alice » et « Bob »
    When  je ferme puis rouvre l'application
    Then  l'écran « Revote » est affiché avec « Alice » et « Bob »

  Scenario: Option mémorisée et reprise par Rejouer
    Given une partie lancée avec l'option cochée vient de finir
    When  je touche « Rejouer »
    Then  une égalité dans la nouvelle partie propose « Revoter entre eux »
    When  j'ouvre ensuite la préparation depuis l'accueil
    Then  la case « Revote entre les ex aequo » est cochée

  Scenario: Partie d'avant F-019 reprise
    Given une partie en cours enregistrée avant F-019
    When  je la reprends et déclare une égalité
    Then  le bouton est « Tirer au sort »                            # [règle : champ absent = tirage]

  Scenario: Borne haute, 20 ex aequo
    Given 20 joueurs en vie, l'option cochée
    When  je déclare une égalité entre les 20 et touche « Revoter entre eux »
    Then  la consigne du revote et « Encore égalité » restent visibles sans défiler à 360×640

  Scenario: Textes en anglais
    Given la langue active est l'anglais et un revote entre « Alice », « Bob » et « Chloé »
    When  l'écran s'affiche
    Then  je lis « Revote » et « Alice, Bob and Chloé »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Machine à états : égalité → revote (option, sans Justicier), désignation limitée aux ex aequo, encore égalité → tirage parmi eux, retour au vote, Justicier prioritaire, champ absent (Req-2, Req-3, Req-4) - `src/partie/domain/revote.test.ts::revote entre les ex aequo (F-019)`, `src/partie/application/creerPartie.test.ts::garde l’option « Revote entre les ex aequo » retenue au lancement ; absente sans elle`
- [x] Ordre de parole après une élimination au revote (RG-4) (Req-2) - `src/partie/domain/revote.test.ts::l’éliminé au revote compte comme éliminé au vote : son voisin de gauche parle en premier`, `src/ui/Revote.test.tsx::désigner un ex aequo puis révéler son rôle l’élimine ; son voisin de gauche parle en premier ensuite`
- [x] Gardes de la partie en cours et de `ReglagesMemorises` ; « Rejouer » (Req-6) - `src/partie/infrastructure/depotPartieEnCours.test.ts::partie en cours avec le revote entre les ex aequo (F-019)`, `src/historique/infrastructure/depotJoueursMemorises.test.ts::l’option « Revote entre les ex aequo » est mémorisée`, `src/ui/Revote.test.tsx::« Rejouer » relance avec l’option des réglages mémorisés`
- [x] Préparation : case et aide ; écran de vote en revote, consigne, Fantôme, barre fixe (Req-1, Req-2) - `src/partie/domain/preparationRevote.test.ts::option « Revote entre les ex aequo » à la préparation (F-019)`, `src/ui/Revote.test.tsx::option à la préparation (F-019)`, `src/ui/Revote.test.tsx::revote entre les ex aequo (F-019)`
- [x] Règles du jeu et clés FR / EN, liste « A, B et C » (Req-6, Req-7) - `src/ui/ecrans/Regles.test.tsx::s’ouvrent depuis l’accueil : rôles, tour de parole, vote, Mr. White et points ; « Retour » ramène à l’accueil`, `src/ui/enumeration.test.ts::sépare par des virgules et relie les deux derniers par le mot donné`, `src/ui/Revote.test.tsx::en anglais : « Revote », liste des ex aequo avec « and », boutons traduits`, `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`

### E2E UI (`/e2e`)
- [x] Partie avec l'option : égalité, revote, encore égalité, tirage, fin de partie (Chromium, WebKit) - `e2e/revote.spec.ts::partie avec le revote : égalité, revote, encore égalité, tirage, jusqu’à la fin`, `e2e/revote.spec.ts::revote entre 20 ex aequo : la consigne et « Encore égalité » visibles sans défiler` (écrits le 2026-12-11, exécutés à l'intégration de la branche)

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Livré le 2026-12-11 : `Partie.revoteExAequo?: true`, état `vote.revote` (ex aequo rangés dans
  l'ordre de la liste), garde de la partie en cours et de `ReglagesMemorises.revoteExAequo?: true`,
  section « Égalité au vote » de la préparation, écran de vote en revote (`src/ui/ecrans/Vote.tsx`),
  liste « A, B et C » (`src/ui/enumeration.ts`, clé `commun.et`). Choix d'implémentation :
  `docs/arbitrages-autonomes.md` (« Implémentation », F-019). Amendements : F-001 Req-6, F-007
  Req-6, `docs/ARCHITECTURE.md`, `docs/specs/critical-flows.md`. F-015 livré ensuite (Req-5) :
  la carte d'un ex aequo et le tirage de « Encore égalité » passent par l'écran « désigné »
  (« Annuler » : au revote, ou au vote complet après un tirage) ; « Retour au vote » est l'action
  `retourAuVote`.
- Pièges :
  - L'état `vote` porte déjà `tirage` et `exAequo` (Justicier) : le revote est un troisième cas,
    exclusif des deux autres ; ne pas permettre deux attentes à la fois. (2026-12-11 : `tirage`
    supprimé par F-015 ; restent `exAequo` et `revote`, exclusifs.)
  - `testerVictoire` cherche le dernier éliminé « au vote » (ni Vengeur, ni destin) : l'éliminé au
    revote doit en être un.
  - Amender F-001 Req-6, F-007 Req-6 et l'écran « Règles du jeu » à la livraison.
- **Flux critique : oui** — modifie le vote du flux « Partie complète » ; à déclarer dans
  `docs/specs/critical-flows.md` au démarrage de l'implémentation (ligne non ajoutée ici pour ne pas
  bloquer la gate de la branche F-020 en cours), avec l'e2e de la section Tests.
- Décisions de l'utilisateur (2026-12-10) : voir Contexte ; amendement de l'ADR 001 et RG-5.
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Égalité au revote** : tirage au sort parmi les ex aequo du revote, sélectionnés de nouveau ;
     **un seul revote**, jamais « personne n'est éliminé ».
  2. **Justicier en vie** : il tranche **d'emblée**, pas de revote (son pouvoir reste intact et le
     code du Justicier inchangé) ; le revote ne remplace que le tirage.
  3. **Tour de défense** : consigne affichée (« chacun se défend à tour de rôle, dans l'ordre de
     la liste »), sans tour de parole géré par l'app ni minuteur.
  4. **Historique** : ni l'option ni les revotes consignés (contrat `ResultatDePartie` inchangé) ;
     « Rejouer » lit l'option dans `ReglagesMemorises`.
  5. **« Retour au vote »** disponible pendant le revote (erreur de sélection des ex aequo),
     cohérent avec NON après un tirage.
  6. **Éliminé au revote = éliminé au vote** pour l'ordre de parole (RG-4) et les rôles spéciaux.
  7. **Option fixée au lancement**, non modifiable en cours de partie.
