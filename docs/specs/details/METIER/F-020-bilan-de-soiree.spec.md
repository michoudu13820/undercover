---
id: F-020
title: Bilan de soirée (classement et faits marquants des parties du soir)
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [F-003, F-004]
---

# F-020 — Bilan de soirée

## Contexte

- Situation actuelle : le classement (F-004) cumule toutes les parties de l'historique depuis
  l'installation (200 au plus, F-001 Req-10). Il est calculé à l'affichage par
  `calculerClassement(historique)` (barème RG-8, même joueur = même nom sans casse ni accents,
  ex aequo de points et de victoires = même rang).
- Problème identifié : un groupe qui enchaîne les parties veut savoir qui mène **ce soir** ; les
  scores des semaines passées écrasent ceux du jour, et un joueur de passage n'y figure qu'avec
  ses anciennes parties (fiche `docs/specs/proposals/bilan-de-soiree.md`).
- Décisions de l'utilisateur (2026-12-10), qui tranchent les 4 questions de la fiche :
  1. **Soirée** déduite des dates : parties enchaînées sans pause de plus de 6 heures, minuit
     franchi sans effet ; **soirée en cours** = la série la plus récente, si sa dernière partie
     date de 6 heures au plus ; sinon, pas de soirée en cours.
  2. Un onglet « Ce soir » / « Depuis toujours » dans l'écran Classement, plus un **raccourci** à
     chaque relance de partie, avec retour exactement là où l'on était.
  3. Faits marquants : meilleur infiltré, plus longue série de victoires, Mr. White devin ; pas
     les rôles spéciaux ; un fait sans donnée ne s'affiche pas.
  4. Sur demande uniquement : jamais affiché d'office à l'écran de fin.
- Références : `docs/CONTEXT.md` (RG-8, RG-9, termes « Soirée », « Bilan de soirée », « Fait
  marquant »), ADR 001 (barème), ADR 002 (contrat `ResultatDePartie`, inchangé), specs F-001
  (Req-8 fin, Req-10 enregistrement), F-003, F-004, NF-005 (import : des parties importées peuvent
  être plus anciennes que les dernières enregistrées).

## Objectifs

- ✅ Voir le classement des seules parties de la soirée en cours, même barème et mêmes ex aequo
  que le classement général
- ✅ Voir un podium (rangs 1 à 3, rang écrit en texte) et jusqu'à 3 faits marquants
- ✅ Basculer entre « Ce soir » et « Depuis toujours » dans l'écran Classement
- ✅ Ouvrir le bilan d'un appui depuis l'écran de fin et depuis la préparation, puis revenir à
  l'écran quitté sans rien perdre
- ✅ Textes en FR et en EN
- 🚫 Hors périmètre : partage du bilan hors de l'appareil (RG-9) ; soirées nommées, archivées ou
  démarrées à la main ; bilan des soirées passées ; statistiques par joueur sur la durée (F-021) ;
  faits marquants sur les rôles spéciaux ; affichage automatique en fin de partie ; tout nouveau
  stockage ou changement du contrat `ResultatDePartie`

## Exigences fonctionnelles

### Req-1 — Découpage en soirées et soirée en cours

Les soirées se déduisent de la date des résultats (`ResultatDePartie.date`, instant de fin de la
partie), triés du plus ancien au plus récent ; rien n'est stocké.

**Critères d'acceptation**
- Deux parties consécutives (dans l'ordre des dates) appartiennent à la même soirée si leurs
  dates sont séparées de **6 heures au plus** ; au-delà, la seconde ouvre une nouvelle soirée.
- La **soirée en cours** est la soirée la plus récente si sa dernière partie date de 6 heures au
  plus par rapport à l'instant courant (port `Horloge`) ; sinon, il n'y a pas de soirée en cours.
- Minuit, un changement de jour ou de date ne coupe pas une soirée.
- Le tri se fait sur les dates, pas sur l'ordre d'enregistrement : une partie importée (NF-005)
  rejoint la soirée de sa date.
- La soirée en cours est évaluée à l'ouverture de l'écran (ou au changement d'onglet) ; elle
  n'est pas recalculée en continu tant que l'écran reste ouvert.

**Cas limites**
- Historique vide : pas de soirée en cours.
- Écart d'exactement 6 h 00 min 00 s : même soirée (borne incluse), entre deux parties comme entre
  la dernière partie et l'instant courant.
- Une seule partie dans les 6 dernières heures : soirée en cours d'une partie.
- Historique plein (200 parties) toutes enchaînées à moins de 6 h : une soirée de 200 parties,
  toutes comptées.
- Partie datée après l'instant courant (horloge de l'appareil reculée) : comptée comme jouée à
  l'instant courant, donc dans la soirée en cours.
- Date illisible (texte non ISO 8601, accepté par la garde actuelle qui ne vérifie qu'un texte) :
  la partie est ignorée par le bilan de soirée ; elle reste comptée dans « Depuis toujours ».
- Deux parties à la même date : même soirée, ordre d'enregistrement conservé entre elles.

### Req-2 — Classement de la soirée

**Critères d'acceptation**
- Le classement de la soirée est le classement général (F-004 Req-1) appliqué aux seules parties
  de la soirée en cours : mêmes points (RG-8), même regroupement des noms (sans casse ni accents),
  même définition de la victoire (partie où le joueur a marqué des points), même tri et mêmes
  rangs ex aequo (1, 1, 3).
- Chaque joueur affiché : rang, nom (orthographe de sa partie la plus récente **de la soirée**),
  points, parties et victoires de la soirée.
- Un joueur absent de la soirée n'apparaît pas, quel que soit son total général.

**Cas limites**
- Joueur présent dans une seule partie de la soirée : 1 partie, ses points de cette partie.
- Joueur qui a perdu toutes ses parties de la soirée : il figure avec 0 point, 0 victoire, en fin
  de classement.
- 20 joueurs ex aequo au rang 1 (borne haute de RG-1) : tous au rang 1.

### Req-3 — Podium

**Critères d'acceptation**
- En tête de l'onglet « Ce soir », un podium montre les joueurs de rang 1, 2 et 3 (au sens de
  Req-2), puis les autres joueurs suivent dans le même format de carte que le classement général ;
  chaque joueur n'apparaît qu'une fois.
- Le rang est écrit en texte sur chaque marche (« 1er », « 2e », « 3e » ; « 1st », « 2nd », « 3rd »),
  jamais porté par la seule couleur ou la seule position.
- Ex aequo : tous les joueurs d'un même rang partagent la marche de ce rang (rangs 1, 1, 3 : deux
  joueurs sur la marche 1, aucun sur la marche 2, un sur la marche 3).

**Cas limites**
- Moins de 3 rangs distincts (1 ou 2 joueurs, ou ex aequo) : seules les marches occupées sont
  affichées.
- Plus de 3 joueurs sur les marches (ex aequo nombreux, jusqu'à 20) : tous listés sur leur marche,
  noms longs coupés à la ligne sans déborder de l'écran (largeur 320 px).

### Req-4 — Faits marquants

Sous le podium, au plus 3 faits, dans cet ordre ; un fait sans donnée n'est pas affiché ; aucun
fait affiché : la section n'apparaît pas.

**Critères d'acceptation**
- **Meilleur infiltré** : le ou les joueurs qui comptent le plus de victoires ce soir avec un rôle
  Undercover ou Mr. White (victoire = partie où il a marqué des points, donc infiltré survivant
  d'une victoire des Infiltrés ou Mr. White qui a deviné) ; affiché avec ce nombre (« Meilleur
  infiltré : Alice, 2 victoires »). Affiché seulement si ce nombre vaut au moins 1.
- **Plus longue série** : le ou les joueurs ayant la plus longue suite de victoires consécutives
  parmi **leurs** parties de la soirée, dans l'ordre des dates (une partie où il ne joue pas ne
  coupe ni n'allonge sa série) ; affiché avec sa longueur (« Plus longue série : Bob, 3 victoires
  d'affilée »). Affiché seulement si la série atteint au moins 2.
- **Mr. White devin** : le ou les joueurs ayant gagné ce soir le plus de parties par une devinette
  juste (`campGagnant = mrWhite`, `gagnantMrWhiteId`) ; affiché avec ce nombre (« Mr. White devin :
  Chloé, 1 devinette réussie »). Affiché seulement si ce nombre vaut au moins 1.
- Ex aequo sur un fait : tous les joueurs concernés sont nommés (« Alice et Bob », « Alice, Bob et
  Chloé »), dans l'ordre du classement de la soirée.
- Les rôles spéciaux (Fantôme, Vengeur, Justicier, Cupidon) n'entrent dans aucun fait ; une
  élimination par le Vengeur ou par le destin ne change rien aux victoires (le barème décide).
- Nombres accordés au singulier et au pluriel en FR et en EN.

**Cas limites**
- Aucune victoire d'infiltré ce soir : pas de « Meilleur infiltré ».
- Aucun joueur avec 2 victoires d'affilée : pas de « Plus longue série ».
- Aucune devinette réussie ce soir (les devinettes ratées ne sont pas enregistrées) : pas de
  « Mr. White devin ».
- Soirée d'une seule partie : au plus « Meilleur infiltré » et « Mr. White devin ».
- Nom regroupé (ex. « Alice » puis « alice ») : un seul joueur, orthographe la plus récente de la
  soirée.

### Req-5 — Onglets « Ce soir » / « Depuis toujours » de l'écran Classement

**Critères d'acceptation**
- L'écran Classement (bouton « Classement » de l'accueil) porte deux onglets, « Ce soir » et
  « Depuis toujours » (EN : « Tonight », « All time »).
- À l'ouverture : onglet « Ce soir » s'il y a une soirée en cours, sinon « Depuis toujours ».
- « Depuis toujours » est le classement général de F-004, inchangé (pas de podium ni de faits).
- L'onglet actif est annoncé comme sélectionné aux lecteurs d'écran (rôle d'onglet et état
  sélectionné) ; il se distingue des autres autrement que par la couleur seule.
- « Retour » ramène à l'accueil, comme aujourd'hui.

**Cas limites**
- Pas de soirée en cours, historique non vide, onglet « Ce soir » choisi : « Pas de soirée en
  cours : aucune partie dans les 6 dernières heures. » et un bouton « Voir le classement depuis
  toujours » qui active l'autre onglet.
- Historique vide : ouverture sur « Depuis toujours » avec le message actuel de F-004 ; « Ce soir »
  affiche l'état vide ci-dessus.
- Le choix d'onglet n'est pas mémorisé : chaque ouverture applique la règle ci-dessus.

### Req-6 — Raccourci « Bilan de la soirée » à la relance d'une partie

Validé par l'utilisateur le 2026-12-10 (voir Notes) : le raccourci figure sur les deux écrans d'où l'on relance
une partie, l'écran de fin (à côté de « Rejouer ») et la préparation.

**Critères d'acceptation**
- Écran de fin, résultat enregistré : un bouton secondaire « Bilan de la soirée » s'ajoute à
  « Rejouer » et « Accueil ». Il ouvre l'écran Classement sur l'onglet « Ce soir » ; la partie qui
  vient de finir y est comptée.
- Préparation (« Nouvelle partie » depuis l'accueil, ou retour en préparation après un lancement
  refusé) : un bouton « Bilan de la soirée » ouvre le même écran, sur « Ce soir ».
- Ouvert par le raccourci, l'écran remplace « Retour » par « Retour à la partie », qui ramène
  exactement à l'écran quitté : sur la fin, même résultat affiché, mêmes boutons, rien de
  réenregistré ; sur la préparation, joueurs saisis, répartition, rôles spéciaux et case de cumul
  tels qu'ils étaient, même non encore lancés, y compris un message de lancement refusé affiché.
- Le retour du système (Android) depuis le bilan ouvert par raccourci a le même effet que
  « Retour à la partie ».
- Le bilan ne s'ouvre jamais sans un appui sur le raccourci (décision 4).

**Cas limites**
- Pas de soirée en cours : le raccourci n'est pas affiché (ni à la fin, ni à la préparation).
- Fin dont l'enregistrement a échoué (« Réessayer » / « Continuer sans enregistrer ») : pas de
  raccourci tant que le résultat n'est pas enregistré (la partie ne serait pas comptée) ; après un
  « Réessayer » réussi, le raccourci apparaît.
- Lancement en cours (« Rejouer » ou « Lancer » appuyé, banque de mots en chargement) : le
  raccourci est inactif jusqu'à l'issue du lancement ; il n'interrompt jamais un lancement.
- Préparation modifiée puis bilan puis « Retour à la partie » : aucune confirmation de perte
  demandée (rien n'est perdu) ; « Retour » de la préparation garde ensuite son comportement actuel.
- Pendant une partie (distribution, discussion, vote…) : pas de raccourci.

### Req-7 — Textes FR / EN

**Critères d'acceptation**
- Tous les textes de Req-3 à Req-6 sont des clés des catalogues `fr.json` et `en.json`, aucun en
  dur ; la langue active s'applique sans recharger l'écran.

**Cas limites**
- Changement de langue avec le bilan ouvert : onglet actif et contenu conservés, textes traduits.

## Exigences non-fonctionnelles

- **Performance** : découpage, classement et faits calculés à l'affichage sur au plus 200 parties
  de 20 joueurs ; ouverture de l'onglet ou du raccourci sans attente perceptible (< 100 ms sur un
  téléphone milieu de gamme, aucun indicateur de chargement).
- **Sécurité** : aucune donnée ne quitte l'appareil (RG-9) ; aucune écriture dans le stockage
  (lecture seule de l'historique) ; les noms de joueurs sont affichés comme texte, jamais
  interprétés.
- **Compatibilité** : mêmes cibles que l'application (Chromium Android et desktop, WebKit / Safari
  iOS, Firefox ; versions des tests e2e Chromium et WebKit) ; calcul des dates par `Date.parse`
  sur ISO 8601 UTC, sans dépendance nouvelle ni API récente.
- **Accessibilité** : rang du podium en texte, onglets annoncés (rôle et état), cible tactile des
  onglets et du raccourci d'au moins 44 × 44 px, lisible en thème clair et sombre.

## Architecture

### Modèles / schémas

Aucun changement : ni stockage nouveau, ni champ ajouté à `ResultatDePartie` (ADR 002 inchangé),
ni montée de `schemaVersion`. Le classement de la soirée et les faits sont calculés à l'affichage.

### Workflow

- Domaine pur dans `src/classement/domain/` (exporté par `src/classement/index.ts`) :
  - découpage : historique + instant courant → parties de la soirée en cours (ou aucune), règle
    des 6 h (Req-1) ;
  - classement de la soirée : `calculerClassement` appliqué à ces parties (Req-2), sans copie du
    barème ni de la clé de joueur ;
  - faits marquants : dérivés des parties de la soirée et de `pointsDe` (Req-4).
- UI : `src/ui/ecrans/Classement.tsx` gagne les onglets, le podium, les faits et l'état vide ; il
  reçoit l'instant courant (port `Horloge`, déjà dans les dépendances de `App`).
- Navigation (`src/ui/App.tsx`, sans routeur) : le raccourci ouvre le bilan **par-dessus** l'écran
  de fin ou de préparation, sans changer l'écran courant ni démonter son état ; « Retour à la
  partie » le referme. Le détail (panneau superposé ou écran mémorisant l'écran d'origine) relève
  de l'implémentation, tant que Req-6 est tenu.

```mermaid
flowchart LR
  A[Accueil] -- Classement --> C{Soirée en cours ?}
  C -- oui --> S[Onglet Ce soir]
  C -- non --> T[Onglet Depuis toujours]
  F[Fin, résultat enregistré] -- Bilan de la soirée --> S2[Bilan, onglet Ce soir]
  P[Préparation] -- Bilan de la soirée --> S2
  S2 -- Retour à la partie --> F
  S2 -- Retour à la partie --> P
  F -- Rejouer --> D[Distribution]
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Bilan de soirée

  Background:
    Given l'instant courant est le 2026-12-10 à 23:00
    And   le barème RG-8 et le classement de F-004

  Scenario: Soirée découpée par une pause de plus de 6 heures
    Given une partie finie le 2026-12-09 à 22:00 où « Alice » a marqué 10 points
    And   des parties finies le 2026-12-10 à 20:00 et 22:30
    When  j'ouvre le classement
    Then  l'onglet « Ce soir » est actif
    And   seules les parties de 20:00 et 22:30 sont comptées       # [règle : pause > 6 h = nouvelle soirée]

  Scenario: Une soirée qui passe minuit
    Given l'instant courant est le 2026-12-11 à 01:30
    And   des parties finies le 2026-12-10 à 22:00, 23:40 et le 2026-12-11 à 01:10
    When  j'ouvre le classement
    Then  l'onglet « Ce soir » compte ces 3 parties                # [règle : minuit ne coupe pas la soirée]

  Scenario: Écart d'exactement 6 heures
    Given des parties finies à 11:00 et 17:00 le 2026-12-10
    When  j'ouvre le classement
    Then  les deux parties sont dans la soirée en cours            # [règle : 6 h au plus = même soirée]

  Scenario: Pas de soirée en cours
    Given la dernière partie a fini le 2026-12-10 à 16:59
    When  j'ouvre le classement
    Then  l'onglet « Depuis toujours » est actif
    When  je touche l'onglet « Ce soir »
    Then  je lis « Pas de soirée en cours : aucune partie dans les 6 dernières heures. »
    When  je touche « Voir le classement depuis toujours »
    Then  l'onglet « Depuis toujours » est actif                   # [règle : dernière partie > 6 h = pas de soirée en cours]

  Scenario: Historique vide
    Given aucune partie enregistrée
    When  j'ouvre le classement
    Then  l'onglet « Depuis toujours » affiche « Le classement apparaîtra après la première partie enregistrée. »

  Scenario: Même barème et mêmes ex aequo que le classement général
    Given ce soir « Alice » et « Bob » ont 12 points et 2 victoires chacun, « Chloé » 4 points
    And   avant ce soir, « Chloé » a 100 points
    When  j'ouvre l'onglet « Ce soir »
    Then  « Alice » et « Bob » sont sur la marche « 1er », « Chloé » sur la marche « 3e »
    And   aucune marche « 2e » n'est affichée                       # [règle : ex aequo de points et victoires = même rang (1, 1, 3)]

  Scenario: Noms regroupés sans casse ni accents
    Given ce soir « Zoé » a gagné 2 points puis « zoe » 10 points
    When  j'ouvre l'onglet « Ce soir »
    Then  « zoe » est 1re avec 12 points, 2 parties, 2 victoires    # [règle : même joueur = même nom sans casse ni accents]

  Scenario: Joueur absent ce soir
    Given « Damien » n'a joué qu'avant ce soir
    When  j'ouvre l'onglet « Ce soir »
    Then  « Damien » n'y figure pas
    When  je touche l'onglet « Depuis toujours »
    Then  « Damien » y figure avec ses points

  Scenario: Faits marquants
    Given ce soir, dans l'ordre : « Alice » Undercover survivante gagnante, « Alice » Civile gagnante,
          « Alice » Civile gagnante, « Chloé » Mr. White qui a deviné le mot des Civils
    When  j'ouvre l'onglet « Ce soir »
    Then  je lis « Meilleur infiltré » avec « Alice » et 1 victoire et « Chloé » et 1 victoire
    And   je lis « Plus longue série » avec « Alice » et 3 victoires d'affilée
    And   je lis « Mr. White devin » avec « Chloé » et 1 devinette réussie   # [règle : faits dérivés des victoires (points > 0) et de gagnantMrWhiteId]

  Scenario: Un fait sans donnée n'est pas affiché
    Given ce soir 2 parties gagnées par les Civils, aucun joueur gagnant les deux
    When  j'ouvre l'onglet « Ce soir »
    Then  ni « Meilleur infiltré », ni « Plus longue série », ni « Mr. White devin » ne s'affichent
    And   la section des faits marquants n'apparaît pas              # [règle : fait sans donnée masqué ; série ≥ 2]

  Scenario: Une partie sans le joueur ne coupe pas sa série
    Given ce soir « Bob » gagne, ne joue pas la partie suivante, puis gagne encore
    When  j'ouvre l'onglet « Ce soir »
    Then  « Plus longue série » cite « Bob » avec 2 victoires d'affilée   # [règle : série sur ses propres parties]

  Scenario: Les rôles spéciaux n'entrent pas dans les faits
    Given ce soir « Eve » Civile Vengeresse a éliminé un Undercover et les Civils ont gagné une fois
    When  j'ouvre l'onglet « Ce soir »
    Then  aucun fait ne cite le Vengeur ni un rôle spécial           # [règle : faits marquants hors rôles spéciaux]

  Scenario: Raccourci depuis l'écran de fin, puis retour
    Given une partie vient de finir et son résultat est enregistré
    When  je touche « Bilan de la soirée »
    Then  l'onglet « Ce soir » est actif et compte la partie qui vient de finir
    When  je touche « Retour à la partie »
    Then  je retrouve l'écran de fin, même résultat, avec « Rejouer »  # [règle : bilan sur demande, retour sans perte]

  Scenario: Raccourci depuis la préparation, saisie conservée
    Given une soirée en cours
    And   sur la préparation, j'ai ajouté « Fanny » et coché les rôles spéciaux, sans lancer
    When  je touche « Bilan de la soirée » puis « Retour à la partie »
    Then  la préparation montre « Fanny » et les rôles spéciaux cochés
    And   aucune confirmation de perte n'a été demandée

  Scenario: Retour du système depuis le bilan ouvert par raccourci
    Given le bilan ouvert depuis l'écran de fin
    When  j'utilise le retour du système (Android)
    Then  je retrouve l'écran de fin

  Scenario: Le bilan n'est jamais imposé
    Given une partie vient de finir et son résultat est enregistré
    When  l'écran de fin s'affiche
    Then  le bilan de la soirée n'est pas affiché                     # [règle : sur demande uniquement]

  Scenario: Pas de raccourci sans soirée en cours
    Given la dernière partie a fini il y a plus de 6 heures
    When  j'ouvre la préparation
    Then  le bouton « Bilan de la soirée » n'est pas affiché

  Scenario: Pas de raccourci tant que le résultat n'est pas enregistré
    Given une partie vient de finir et l'enregistrement a échoué
    When  l'écran de fin s'affiche
    Then  le bouton « Bilan de la soirée » n'est pas affiché
    When  je touche « Réessayer » et l'enregistrement réussit
    Then  le bouton « Bilan de la soirée » est affiché

  Scenario: Partie importée rangée selon sa date
    Given ce soir 2 parties jouées, puis une sauvegarde importée contenant une partie du mois dernier
    When  j'ouvre l'onglet « Ce soir »
    Then  la partie du mois dernier n'est pas comptée                # [règle : soirée déduite des dates, pas de l'ordre d'enregistrement]

  Scenario: Date de partie illisible
    Given l'historique contient une partie dont la date n'est pas une date ISO 8601
    When  j'ouvre l'onglet « Ce soir »
    Then  cette partie n'est pas comptée ce soir
    And   elle reste comptée dans « Depuis toujours »

  Scenario: Borne haute, historique plein en une soirée
    Given 200 parties de 20 joueurs, chacune finie moins de 6 heures après la précédente, la dernière il y a 1 heure
    When  j'ouvre le classement
    Then  l'onglet « Ce soir » compte les 200 parties et s'affiche sans indicateur de chargement

  Scenario: Podium lisible sans la couleur
    Given une soirée en cours avec 4 joueurs de rangs 1, 2, 3 et 4
    When  j'ouvre l'onglet « Ce soir »
    Then  chaque marche porte son rang en texte (« 1er », « 2e », « 3e »)
    And   le 4e joueur suit sous le podium, une seule fois

  Scenario: Textes en anglais
    Given la langue active est l'anglais et une soirée en cours
    When  j'ouvre le classement
    Then  je lis les onglets « Tonight » et « All time » et le rang « 1st »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Découpage en soirées et soirée en cours : pause, minuit, borne 6 h, date future, date illisible, ordre des dates, historique vide et plein (Req-1) - `src/classement/domain/soiree.test.ts::partiesDeLaSoireeEnCours`
- [x] Classement de la soirée = `calculerClassement` sur les parties de la soirée : ex aequo, regroupement des noms, joueur absent (Req-2) - `src/classement/domain/soiree.test.ts::bilanDeSoiree`
- [x] Faits marquants : chaque fait, seuils (≥ 1, série ≥ 2), ex aequo, partie sans le joueur, rôles spéciaux ignorés, aucun fait (Req-4) - `src/classement/domain/faitsMarquants.test.ts::faitsMarquants`
- [x] Écran Classement : onglet initial, bascule, état vide et lien, podium avec rangs en texte et marches vides, onglets accessibles, faits affichés (Req-3, Req-4, Req-5) - `src/ui/ecrans/Classement.test.tsx::bilan de soirée : onglets « Ce soir » / « Depuis toujours »`
- [x] Raccourci : fin enregistrée ou non, préparation conservée, retour du système, absence sans soirée en cours, inactif pendant un lancement (Req-6) - `src/ui/BilanDeSoiree.test.tsx::raccourci depuis l’écran de fin`, `src/ui/BilanDeSoiree.test.tsx::raccourci depuis la préparation`, `src/ui/BilanDeSoiree.test.tsx::raccourci absent ailleurs`
- [x] Clés FR et EN présentes dans les deux catalogues, accords singulier / pluriel (Req-7) - `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`, `src/ui/ecrans/Classement.test.tsx::faits marquants : nombres au pluriel, en FR et en EN`

### E2E UI (`/e2e`)
- [x] Deux parties jouées, « Bilan de la soirée » depuis la fin, « Retour à la partie », puis onglets « Ce soir » / « Depuis toujours » depuis l'accueil (Chromium, WebKit) - `e2e/ecrans-hors-partie.spec.ts::soirée de deux parties : bilan depuis la fin puis retour, onglets du classement depuis l’accueil`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Pièges :
  - `ResultatDePartie.date` est l'instant de **fin** de partie : la « pause entre la fin d'une
    partie et la suivante » se mesure donc de fin à fin, ce qui inclut la durée de la partie
    suivante (quelques minutes à 1 h). Écart jugé négligeable devant 6 h ; aucun champ de début
    n'est ajouté (contrat inchangé).
  - L'historique est rangé par ordre d'enregistrement, pas par date (import NF-005) : trier.
  - La préparation garde sa saisie dans l'état local du composant : la démonter pour afficher le
    bilan la perdrait (Req-6).
  - `calculerClassement` prend l'orthographe de la dernière partie parcourue : lui passer les
    parties de la soirée dans l'ordre des dates.
- Flux critique : non. Le bilan est une vue en lecture seule, dérivée, sans écriture ni donnée
  nouvelle ; sa panne ne perd rien. Il n'est donc pas ajouté à `docs/specs/critical-flows.md` ; un
  e2e est tout de même demandé (Tests).
- Arbitrages de l'utilisateur (2026-12-10) : décisions 1 à 4 du Contexte.
- Choix proposés puis validés par l'utilisateur le 2026-12-10 :
  1. **Endroits du raccourci** : écran de fin (à côté de « Rejouer », résultat enregistré
     seulement) et préparation ; pas pendant la partie, pas sur l'accueil (le bouton
     « Classement » y suffit). « Rejouer » lançant directement la partie sans passer par la
     préparation, la fin est le seul moment « avant de relancer » de ce chemin.
  2. **Raccourci masqué sans soirée en cours**, plutôt qu'un bouton menant à un état vide.
  3. **Bornes de 6 h incluses** (« 6 heures au plus ») pour l'écart entre parties comme pour la
     soirée en cours ; une partie datée dans le futur compte comme jouée à l'instant courant.
  4. **Partie à date illisible** ignorée par le bilan, gardée dans « Depuis toujours ».
  5. **Podium** = rangs 1 à 3 au sens du classement (ex aequo partagent une marche, marche vide
     masquée) ; les autres joueurs suivent dessous, chacun une seule fois.
  6. **Faits marquants** : victoire = partie à points (définition de F-004) ; ex aequo, tous
     nommés ; seuils d'affichage : 1 victoire d'infiltré, série de 2, 1 devinette ; ordre fixe
     (meilleur infiltré, série, Mr. White devin).
  7. **Série** : comptée sur les seules parties du joueur (une partie sans lui ne la coupe pas).
  8. **Bilan ouvert par raccourci** : même écran que l'onglet (onglets disponibles), ouvert sur
     « Ce soir », seul « Retour » devient « Retour à la partie » ; retour du système = retour à la
     partie ; aucune confirmation de perte.
  9. **Onglet non mémorisé** entre deux ouvertures du classement.
- Livraison (2026-12-10), choix d'implémentation tranchés au plus simple :
  1. **Date illisible** : seule une date commençant par `AAAA-MM-JJTHH:MM` (ISO 8601) est lue par
     `Date.parse` ; tout autre texte (même accepté par `Date.parse`, ex. « 10/12/2026 ») est
     ignoré par le bilan.
  2. **Bilan par raccourci** : rendu par-dessus l'écran de fin ou de préparation, masqué
     (`hidden`) sans être démonté ; ouvert sur « Ce soir », onglets disponibles.
  3. **Raccourci de la préparation** : sous le titre « Joueurs », pour ne pas charger la barre
     fixe « Retour » / « Lancer » ; sur la fin, entre « Rejouer » et « Accueil ».
  4. **Soirée en cours du raccourci** : évaluée à chaque rendu de la fin enregistrée ou de la
     préparation (lecture de l'historique), pas en continu.
  5. **Faits marquants** : une ligne de texte par fait (« Meilleur infiltré : Alice et Chloé,
     1 victoire ») ; ex aequo énumérés « A, B et C » (EN « A, B and C »).
  6. **Podium** : libellé de liste « Podium du soir » (EN « Tonight’s podium »), le texte
     « Podium » seul étant identique dans les deux langues (test de parité des catalogues).
