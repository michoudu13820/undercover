---
id: F-025
title: Version de l'application et journal des versions
category: Metier
priority: Should-Have
complexity: Facile
status: Livré
depends_on: [F-022, NF-007]
---

# F-025 — Version de l'application et journal des versions

## Contexte

- Situation actuelle : l'app ne dit nulle part quelle version tourne sur le téléphone ;
  `package.json` porte `"version": "0.0.0"` depuis le scaffold (NF-001). Les livraisons sur `main`
  (PR #1 à #6, puis le lot poussé le 2026-12-11 en `231c45f`) partent en production par la CI
  (NF-007), et la nouvelle version s'applique sur l'accueil (F-005) : impossible de savoir si un
  téléphone a déjà reçu la dernière, ni ce qu'elle contient sans lire `docs/done.md`.
- Demande de l'utilisateur (2026-12-11) : « voir le numéro de version déployé + un changelog dans
  mon repo pour savoir ce qu'inclut chaque version ».
- Règle de maintenance déjà écrite (`AGENTS.md`, skills `backlog-refinement` étape 6 et
  `changelog` étape 6) : chaque item clos ajoute sa ligne sous `[Non publié]` de `CHANGELOG.md` ;
  une livraison sur `main` publie `[X.Y.Z] - date` et monte `version` dans `package.json`. Cette
  spec crée le fichier qu'elles supposent et l'affichage qui en dépend.
- Références : `docs/CONTEXT.md` (Version, Journal des versions, Livraison), spec F-022 (écran
  Réglages), NF-002 / F-005 (mise à jour de l'app installée), « Keep a Changelog » 1.1.0 et
  Semantic Versioning 2.0.0.

## Objectifs

- ✅ Voir la version de l'app en service sur le téléphone, depuis les Réglages et l'accueil
- ✅ Ouvrir le journal des versions depuis les Réglages
- ✅ Disposer dans le dépôt d'un `CHANGELOG.md` qui dit, version par version, ce qu'inclut chaque
  livraison, historique reconstitué depuis la v1
- ✅ Garder `package.json`, le journal et la version affichée cohérents, vérifié par un test
- 🚫 Hors périmètre : écran « Nouveautés » dans l'app (le journal reste sur GitHub) ; lecture de
  la version sur le réseau à l'exécution ; tags git `vX.Y.Z` et GitHub Releases (proposés par le
  skill `changelog`, jamais créés ici) ; numéro de build ou date de build affichés ; comparaison
  avec la dernière version publiée (« une mise à jour existe »), déjà couverte par F-005

## Exigences fonctionnelles

### Req-1 — Version affichée

**Critères d'acceptation**
- La **version affichée** est « Version X.Y.Z (abcdef1) » : `X.Y.Z` = `version` de
  `package.json` au moment du build, `abcdef1` = les 7 premiers caractères du commit construit.
  Les deux sont figés dans l'app au build ; aucune requête réseau n'est faite pour les obtenir.
- Elle reflète l'app **réellement en service** : tant qu'une mise à jour n'est pas appliquée
  (F-005), l'ancienne version reste affichée ; après application, la nouvelle.

**Cas limites**
- Build hors d'un dépôt git (archive, commit introuvable) : « Version X.Y.Z », sans parenthèses ni
  espace final.
- Commit fourni qui n'est pas un identifiant hexadécimal de 7 à 40 caractères : traité comme
  absent (version seule).
- Commit complet de 40 caractères : seuls les 7 premiers sont affichés.
- `version` de `package.json` qui n'est pas un semver `X.Y.Z` (ex. `1.6`, vide) : le build reste
  possible mais le test de structure de Req-4 échoue (la CI bloque la livraison).
- Build local avec des fichiers modifiés non commités : le commit affiché est celui de `HEAD`,
  sans marqueur « modifié » (cas de développement seulement).

### Req-2 — Section « À propos » des Réglages

**Critères d'acceptation**
- En bas de l'écran Réglages (F-022), après les réglages et avant la barre d'actions, une section
  titrée « À propos » montre la version affichée et un lien « Journal des versions ».
- Le lien mène à `https://github.com/michoudu13820/undercover/blob/main/CHANGELOG.md` et
  s'ouvre dans un nouvel onglet (`target="_blank"`, `rel="noopener noreferrer"`) ; son nom
  accessible signale l'ouverture : « Journal des versions (s'ouvre dans un nouvel onglet) ».
- La section n'est ni un réglage ni mémorisée ; elle ne change rien à `undercover:preferences`.

**Cas limites**
- Hors ligne : le lien s'ouvre quand même, le navigateur affiche son propre message ; l'app ne
  plante pas et reste sur les Réglages.
- App installée (mode `standalone`) : le lien s'ouvre dans le navigateur du téléphone, l'app reste
  ouverte sur les Réglages.
- Taille du texte « Très grande » (F-022 Req-4) à 320 px de large : version et lien coupés à la
  ligne, aucun défilement horizontal.

### Req-3 — Mention sur l'accueil

**Critères d'acceptation**
- En bas de l'accueil, sous les boutons, une mention discrète (texte secondaire, contraste ≥ 4,5:1
  dans les deux thèmes) reprend la version affichée, même format qu'en Req-1.
- Elle n'est pas interactive (ni lien ni bouton) et ne prend pas le focus.

**Cas limites**
- Rappel de sauvegarde (F-024) ou bouton « Installer l'app » affiché : la mention reste en dernier,
  sous eux.
- Écran de 360 × 640 : la mention peut demander un défilement, jamais au détriment de
  « Nouvelle partie », qui reste visible sans défiler.
- Pendant une partie : aucune mention (accueil seulement).

### Req-4 — Journal des versions (`CHANGELOG.md`)

**Critères d'acceptation**
- `CHANGELOG.md` à la racine du dépôt, en français, au format « Keep a Changelog » 1.1.0 et
  versions en semver : titre, une phrase d'introduction, puis `## [Non publié]` **en tête**, puis
  une section `## [X.Y.Z] - AAAA-MM-JJ` par version publiée, de la plus récente à la plus ancienne.
- Dans une section, les lignes sont rangées sous `### Ajouté`, `### Modifié`, `### Corrigé`,
  `### Supprimé` ou `### Sécurité` (rubriques vides omises) ; une ligne = un changement en langage
  utilisateur, une ligne, suivi entre parenthèses de l'ID de l'item (`(F-020)`) ou, sans ID, de
  sa source (`(audit UX/UI du 2026-12-04)`).
- Historique reconstitué : une version par **livraison** sur `main`, selon le plan de versions des
  Notes (1.0.0 = v1 du 2026-12-04, puis une mineure par livraison, jusqu'à 1.6.0 du 2026-12-11).
- `version` de `package.json` = la plus haute version publiée du journal (`1.6.0` à la livraison
  de F-025, puis montée à chaque publication).
- Les items purement techniques (scaffold NF-001, CI NF-007, tests, formatage, hooks, docs) n'y
  figurent pas.

**Cas limites**
- `[Non publié]` vide (juste après une publication) : la section reste présente, sans rubrique.
- Deux livraisons le même jour : deux versions de même date, la plus haute au-dessus.
- Version publiée sans aucune ligne : refusée par le test de structure.
- Versions en désordre, version en double, date mal formée ou plus récente qu'une version
  supérieure : refusé par le test de structure.

### Req-5 — Maintenance du journal

**Critères d'acceptation**
- Chaque item visible pour l'utilisateur ajoute sa ligne sous `[Non publié]` à sa clôture (skill
  `backlog-refinement`, étape 6).
- Une livraison sur `main` renomme `[Non publié]` en `[X.Y.Z] - date du push`, rouvre un
  `[Non publié]` vide au-dessus et monte `version` de `package.json` au même `X.Y.Z`, dans le
  commit livré (skill `changelog`, étape 6) : la version affichée en production est celle du
  journal.
- Semver : nouveauté visible → mineure ; corrections seules → correctif ; rupture (sauvegarde ou
  données incompatibles) → majeure.

**Cas limites**
- Livraison sans changement visible (docs, CI) : pas de nouvelle version, `[Non publié]` inchangé.
- Livraison oubliée (code sur `main` sans montée de version) : la version affichée reste
  l'ancienne avec un commit différent ; le commit suffit à identifier le build. Corrigé à la
  livraison suivante, sans réécrire l'historique.

### Req-6 — Textes FR / EN

**Critères d'acceptation**
- Tous les textes en clés `fr.json` / `en.json` : « À propos » / « About », « Version {version} » /
  « Version {version} », « Journal des versions » / « Changelog », « (s'ouvre dans un nouvel
  onglet) » / « (opens in a new tab) ».
- Le journal lui-même reste en français (document du dépôt, pas un texte de l'app).

**Cas limites**
- Changement de langue sur les Réglages : « À propos » et le lien se traduisent aussitôt ; le
  numéro et le commit sont inchangés.

## Exigences non-fonctionnelles

- **Performance** : version et commit figés dans le code au build ; aucune requête réseau,
  aucune lecture de fichier à l'exécution, aucun coût mesurable au démarrage ; pas de dépendance
  nouvelle (ni lecteur de changelog, ni plugin de version).
- **Sécurité** : le commit court et la version ne sont pas des secrets (dépôt public) ; aucune
  donnée de jeu ni du téléphone affichée. Lien externe avec `rel="noopener noreferrer"` ; la CSP
  (`netlify.toml`) n'est pas modifiée (une navigation n'est pas une requête de la page).
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640, 320 px de large à « Très grande ») ; `target="_blank"` en mode `standalone`
  ouvre le navigateur système sur Android et iOS ; e2e Chromium et WebKit. Le build tourne en CI
  (GitHub Actions, `fetch-depth: 0`) et en local ; aucune variable propre à Netlify n'est requise.
- **Accessibilité** : WCAG 2.2 AA ; « À propos » est un titre de section (`h2`), le lien a un nom
  qui commence par son texte visible (2.5.3) et signale le nouvel onglet ; cible ≥ 44 px ; la
  mention de l'accueil est du texte simple, lu dans l'ordre du document.

## Architecture

### Modèles / schémas

- **Version de l'application** (valeur figée au build, pas stockée) : `numero` (semver
  `X.Y.Z`, depuis `package.json`) et `commit` (7 caractères hexadécimaux, ou absent) ; libellé
  `Version {numero}` + ` ({commit})` si présent.
- `CHANGELOG.md` : document du dépôt (Req-4), hors du bundle de l'app ; jamais lu par l'app.
- Aucun changement de `localStorage`, de la sauvegarde (NF-005) ni de `schemaVersion`.

### Workflow

- Au build, la configuration Vite injecte deux constantes (`define`) : le numéro lu dans
  `package.json` et le commit court (`git rev-parse --short=7 HEAD`, à défaut absent) ; un module
  de `src/partage/` les expose, validées (Req-1 cas limites), et formate le libellé.
- UI : section « À propos » dans `Reglages.tsx` (Req-2), mention en bas de `Accueil.tsx` (Req-3).
- Contrôle de cohérence : un test unitaire lit `CHANGELOG.md` et `package.json` (fichiers locaux,
  test étanche) et vérifie la structure de Req-4.
- Livraison : skill `changelog` (publication de `[Non publié]`, montée de `package.json`), puis
  push sur `main` et CI (NF-007) qui construit avec le commit livré.

```mermaid
flowchart LR
  I[Item clos] -- ligne --> N["CHANGELOG [Non publié]"]
  N -- livraison sur main --> V["[X.Y.Z] - date + package.json X.Y.Z"]
  V --> B[Build CI : numéro + commit figés]
  B --> R[Réglages : À propos + lien]
  B --> A[Accueil : mention]
  R -- lien --> G[CHANGELOG.md sur GitHub]
```

### API

Sans objet : aucune API HTTP (aucun back-end) ; le lien est une simple navigation vers GitHub.

## Scénarios

```gherkin
Feature: Version de l'application et journal des versions

  Scenario: Version et commit dans les Réglages
    Given une app construite depuis package.json en 1.6.0 au commit 231c45f
    When  j'ouvre les Réglages
    Then  la section « À propos » affiche « Version 1.6.0 (231c45f) »
    And   un lien « Journal des versions » mène au CHANGELOG.md de main sur GitHub, dans un nouvel onglet

  Scenario: Mention sur l'accueil
    Given une app construite en 1.6.0 au commit 231c45f
    When  l'accueil s'affiche
    Then  je lis « Version 1.6.0 (231c45f) » en bas, sous les boutons
    And   la mention n'est ni un lien ni un arrêt de tabulation

  Scenario: Version alignée sur package.json
    Given package.json en version 1.7.0
    When  l'app est construite
    Then  les Réglages et l'accueil affichent « Version 1.7.0 » suivi du commit   # [règle : la version affichée est celle de package.json]

  Scenario: Build hors git
    Given une app construite sans commit disponible
    When  j'ouvre les Réglages
    Then  je lis « Version 1.6.0 » sans parenthèses                               # [règle : commit absent → version seule]

  Scenario: Commit invalide
    Given une app construite avec le commit « inconnu »
    When  l'accueil s'affiche
    Then  je lis « Version 1.6.0 » sans parenthèses                               # [règle : commit non hexadécimal = absent]

  Scenario: Commit complet raccourci
    Given une app construite avec un commit de 40 caractères commençant par 231c45f
    When  j'ouvre les Réglages
    Then  je lis « Version 1.6.0 (231c45f) »

  Scenario: Ancienne version tant que la mise à jour n'est pas appliquée
    Given l'app installée en 1.5.0 et la 1.6.0 publiée mais pas encore appliquée
    When  j'ouvre les Réglages
    Then  je lis « Version 1.5.0 » suivi de son commit
    When  la mise à jour est appliquée sur l'accueil (F-005)
    Then  je lis « Version 1.6.0 » suivi du nouveau commit                       # [règle : la version affichée est celle en service]

  Scenario: Textes en anglais
    Given l'app en anglais
    When  j'ouvre les réglages
    Then  je lis « About », « Version 1.6.0 (231c45f) » et le lien « Changelog »
    And   son nom accessible se termine par « (opens in a new tab) »

  Scenario: Texte très grand à 320 px
    Given la taille du texte « Très grande » et un écran de 320 px de large
    When  j'ouvre les Réglages et descends jusqu'à « À propos »
    Then  la version et le lien sont lisibles sans défilement horizontal

  Scenario: Lien hors ligne
    Given l'app hors ligne
    When  je touche « Journal des versions »
    Then  un nouvel onglet s'ouvre et l'app reste sur les Réglages, sans erreur

  Scenario: Structure du journal des versions
    Given le CHANGELOG.md du dépôt
    Then  sa première section de version est « [Non publié] »
    And   chaque section suivante est « [X.Y.Z] - AAAA-MM-JJ », en semver strictement décroissant, dates non croissantes
    And   chaque version publiée a au moins une ligne sous une rubrique Ajouté, Modifié, Corrigé, Supprimé ou Sécurité
    And   la version de package.json est la plus haute version publiée              # [règle : package.json = dernière version publiée]

  Scenario: Journal incohérent refusé
    Given package.json en 1.7.0 et un CHANGELOG.md dont la plus haute version publiée est 1.6.0
    When  les tests unitaires tournent
    Then  le test de structure échoue en citant les deux versions                    # [règle : une livraison publie le journal et monte package.json ensemble]

  Scenario: Non publié vide après une publication
    Given un CHANGELOG.md dont la section « [Non publié] » est vide
    Then  le test de structure passe
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Libellé de version : avec commit, sans commit, commit invalide, commit de 40 caractères (Req-1) - `src/partage/version.test.ts::numéro suivi du commit court entre parenthèses`, `src/partage/version.test.ts::commit absent : numéro seul, sans parenthèses ni espace final`, `src/partage/version.test.ts::commit invalide (%j) : traité comme absent`, `src/partage/version.test.ts::commit complet de 40 caractères : seuls les 7 premiers`, `src/partage/version.test.ts::bornes de longueur : 7 et 40 acceptés`
- [x] Réglages : section « À propos », libellé, lien (URL, `target`, `rel`, nom accessible) (Req-2) - `src/ui/Version.test.tsx::titre « À propos », version affichée et lien vers le journal, dans un nouvel onglet`, `src/ui/Version.test.tsx::placée après les réglages et avant la barre d’actions ; rien de mémorisé`
- [x] Accueil : mention en bas, non focalisable, sous le bouton « Installer l'app » et le rappel (Req-3) - `src/ui/Version.test.tsx::en bas de l’accueil, sous les boutons : texte simple, ni lien ni bouton, hors tabulation`, `src/ui/Version.test.tsx::sous le bouton « Installer l’app » et le rappel de sauvegarde`, `src/ui/Version.test.tsx::pendant une partie : aucune mention`
- [x] Textes FR / EN : clés présentes dans les deux catalogues, traduction au changement de langue (Req-6) - `src/ui/Version.test.tsx::« English » : section et lien traduits aussitôt, numéro et commit inchangés`, `src/i18n/I18nProvider.test.tsx::a un catalogue EN aux mêmes clés que le FR, chaque texte traduit`
- [x] Structure de `CHANGELOG.md` et cohérence avec `package.json` : `[Non publié]` en tête, en-têtes, ordre semver, dates, rubriques, version la plus haute = `package.json` ; cas refusés sur un journal fabriqué (Req-4) - `src/test/journalDesVersions.test.ts::le CHANGELOG.md du dépôt est bien formé et sa plus haute version est celle de package.json`, `src/test/journalDesVersions.test.ts::journal fabriqué conforme : aucune erreur, y compris [Non publié] vide et deux versions le même jour`, `src/test/journalDesVersions.test.ts::semver comparé en nombres : 1.10.0 au-dessus de 1.9.0 est conforme`, `src/test/journalDesVersions.test.ts::package.json plus haut que la plus haute version publiée : refusé en citant les deux`, `src/test/journalDesVersions.test.ts::version de package.json non semver (%j) : refusée`, `src/test/journalDesVersions.test.ts::[Non publié] absent ou pas en tête : refusé`, `src/test/journalDesVersions.test.ts::%s : refusé`

### E2E UI (`/e2e`)
- [x] Version de `package.json` (et commit) sur l'accueil et dans les Réglages ; à « Très grande » et 320 px, « À propos » ne défile pas horizontalement (Chromium, WebKit, serveur de dev : même `define` que le build) - `e2e/version.spec.ts::version de package.json sur l’accueil puis dans Réglages → À propos, sans défilement à 320 px en « Très grande »`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Flux critique : non (information d'affichage, aucune donnée de jeu ni personnelle).
- Pièges :
  - Le commit vient du build : en CI (NF-007) le checkout fournit `HEAD` ; un build de preview
    de PR montre le commit de la PR (attendu). Ne pas dépendre d'une variable de Netlify (le
    build se fait dans GitHub Actions).
  - Les constantes injectées doivent être déclarées pour TypeScript (`src/vite-env.d.ts`) et
    avoir une valeur en test (Vitest lit la même configuration) ; le test du libellé passe les
    valeurs en paramètre plutôt que de dépendre du commit courant.
  - `CHANGELOG.md` est hors de `src/` : le test de structure le lit depuis la racine du dépôt.
    Une modification du seul `CHANGELOG.md` n'a pas de CI (`paths-ignore`) ; la publication monte
    aussi `package.json`, donc la CI tourne.
  - À la livraison de F-025 elle-même, sa ligne va sous `[Non publié]` et la livraison sur `main`
    publiera `1.7.0` (Req-5) : la production affichera alors « Version 1.7.0 (…) ».
- **Choix de l'agent** (demande de l'utilisateur du 2026-12-11, au plus simple) :
  1. Version = `version` de `package.json` (semver) + commit court du build, figés au build par
     Vite (`define`), jamais lus sur le réseau ; commit absent → version seule.
  2. Affichage : section « À propos » en bas des **Réglages** (version + lien vers le journal sur
     GitHub, nouvel onglet) et mention discrète en bas de l'**accueil** ; textes FR / EN.
  3. `CHANGELOG.md` à la racine, « Keep a Changelog » + semver, en français, `## [Non publié]` en
     tête ; historique reconstitué depuis `docs/done.md` et les PR fusionnées ; une version par
     livraison sur `main` (1.0.0 = v1 du 2026-12-04, puis mineures) ; lignes en langage
     utilisateur avec l'ID de l'item ; `package.json` passe à la dernière version publiée (1.6.0).
  4. Maintenance : chaque item clos ajoute sa ligne sous `[Non publié]` ; une livraison sur `main`
     publie `[X.Y.Z] - date` et monte `package.json` (déjà dans `AGENTS.md` et les skills).
  5. Même libellé sur l'accueil et dans les Réglages (commit compris) ; seul les Réglages portent
     le lien ; le journal n'est pas affiché dans l'app.
  6. Items techniques (NF-001 scaffold, NF-007 CI, hooks, formatage, docs) absents du journal ;
     PR #1 (docs seules) fondue dans 1.1.0 avec PR #2, fusionnées à la même minute.
- **Plan de versions** (reconstitué le 2026-12-11 depuis `git log --first-parent main`, les PR
  GitHub et `docs/done.md` ; dates = jour de la fusion ou du push sur `main`, heure de Paris) :

  | Version | Date | Livraison | Items |
  |---|---|---|---|
  | 1.0.0 | 2026-12-04 | v1, push direct (`ba3836f`) | F-001 (partie complète : préparation, distribution, tour de parole, vote, élimination, devinette de Mr. White, points, reprise), NF-006 (banque de 337 paires FR), F-002, F-003, F-004, NF-002, F-005, F-006, NF-003, NF-004, NF-005, SEC-001, UX-001 à UX-010 |
  | 1.1.0 | 2026-12-04 | PR #1 et #2 (`65fbcc5`) | F-007 (Fantôme, Vengeur, Justicier) ; corrections de l'audit UX/UI du 2026-12-04 (débordement à 360 px, contrastes en sombre, confirmation au premier plan, retour Android, réglages de la dernière partie reproposés, écran gardé allumé) |
  | 1.2.0 | 2026-12-10 | PR #3 (`086310d`) | F-008, F-009, F-010, UX-011, F-011, F-012, UX-012 ; corrections des audits UX/UI du 2026-12-07 et du 2026-12-10 (constats 1 à 5, 7, 8) |
  | 1.3.0 | 2026-12-10 | PR #4 (`b3fed8b`) | F-020 |
  | 1.4.0 | 2026-12-11 | PR #5 (`1b4ad04`) | F-017, F-016 (banques étiquetées et enrichies : FR 454, EN 436 paires) |
  | 1.5.0 | 2026-12-11 | PR #6 (`8b9eef9`) | F-024 |
  | 1.6.0 | 2026-12-11 | push direct (`231c45f`) | F-015, F-019, F-021, F-023, F-022 ; audit UX/UI du 2026-12-10 (constats 6, 9 à 12) ; A11Y-FOCUS-MONTER, A11Y-001 à A11Y-013 |

- **Choix d'implémentation (2026-12-11)** :
  - Module `src/partage/version.ts` : `formaterVersion(numero, commit)` pur (commit valide =
    `^[0-9a-f]{7,40}$`, git l'écrit en minuscules ; majuscules traitées comme invalides) et
    `VERSION_APP`, figée au build par les constantes `__APP_VERSION__` / `__APP_COMMIT__`
    (`vite.config.ts`, `define` ; déclarées dans `src/vite-env.d.ts`). En mode `test` (Vitest),
    le commit vaut `231c45f` : les tests d'écran ne dépendent pas de `HEAD`.
  - Lien : nom accessible porté par `aria-label` (« Journal des versions (s’ouvre dans un nouvel
    onglet) »), qui commence par le texte visible (2.5.3) ; un texte masqué dans le lien perdait
    l'espace dans le calcul du nom accessible de jsdom.
  - Contrôle de structure : `src/test/journalDesVersions.ts` (outil de test, hors couverture comme
    tout `src/test/`), le journal lu par `?raw` (aucun accès disque à l'exécution).
  - Liens de comparaison en bas du journal omis : aucun tag `vX.Y.Z` n'existe.
- Points à valider par l'utilisateur : créer ou non les tags `v1.0.0` à `v1.6.0` sur les commits
  ci-dessus (push de tags = action sur GitHub, non faite) ; libellés EN (« About », « Changelog »).
