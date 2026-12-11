# Audit accessibilité WCAG 2.2 AA - tout le frontend - 2026-12-11

- **Branche** : `main` (commit `be553d6`), arbre de travail sans modification de `src/`.
- **Périmètre** : `index.html`, `src/ui/` en entier (`App.tsx`, `Topbar.tsx`, 11 composants,
  17 écrans), `src/styles/tokens.css`, `src/styles/app.css`, `src/index.css`,
  `src/i18n/I18nProvider.tsx`, `src/i18n/fr.json`, `src/i18n/en.json`. Attention particulière aux
  écrans récents : Réglages (F-022), fiche joueur et renommer / fusionner (F-021, F-023),
  désignation puis révélation (F-015), revote (F-019), bilan de soirée et onglets (F-020), section
  « Mots » (F-016, F-017), « Installer l'app », feuille de consigne et rappel de sauvegarde (F-024).
- **Hors périmètre, non re-signalé** : focus perdu quand « Monter » amène un joueur en tête
  (correctif en cours dans une autre branche).
- **Outil `a11y_audit`** : non exposé ; collecte par lecture des sources.
- **Mesures automatisées** : script Playwright ponctuel (Chromium headless, sans dépendance
  nouvelle, serveur Vite de dev sur un port dédié, arrêté à la fin), 320 × 568,
  `prefers-reduced-motion: reduce`. Aucun axe-core dans le dépôt : pas de balayage axe. Suite e2e
  non lancée. Aucun lecteur d'écran réel utilisé.

## Résumé exécutif

La base est solide : chaque écran a son `<main>` et un seul `<h1>`, `lang` suit la langue,
le focus est visible partout (`:focus-visible` des tokens, jamais d'`outline: none`), les
contrastes de tous les tokens passent en clair et en sombre, la page ne déborde jamais à 320 px,
même en taille de texte « Très grande », les cibles font 44 px, les champs ont leur `<label>`, et
les erreurs sont reliées (`aria-invalid`, `aria-describedby`, `role="alert"`). La feuille
d'installation (F-024) est la modale de référence : focus piégé, Échap, focus rendu au bouton.
Les manques sont tous dans **la gestion dynamique du focus et des annonces** : la fenêtre de
confirmation et la pop-up « C'est ton tour » laissent sortir le focus (mesuré : Tab mène au
sélecteur de langue derrière le voile, et Échap ne ferme plus la confirmation) ; le focus tombe
sur `<body>` à chaque changement d'écran ou de vue et à la fermeture d'une confirmation ; un
élément focalisé peut disparaître entièrement sous la barre d'actions fixe (mesuré en
préparation) ; la révélation du rôle (F-015) repose sur une région `aria-live` insérée en même
temps que son contenu ; les cartes du classement et du podium remplacent par un `aria-label`
leurs points et leur détail. 5 constats 🟠, 8 🟡, 3 🔵, aucun 🔴.

## Findings par catégorie

### 1 - Structure et sémantique

🟡 MOYEN

**🟡 src/ui/composants/DetailResultat.tsx:38** - Critère WCAG 1.3.1 - Sur l'écran de fin et le
détail de l'historique, l'élimination d'un joueur n'est rendue que par le nom barré
(`.carte-fin--elimine .carte-fin__nom { text-decoration: line-through }`, `src/styles/app.css:667`).
Un lecteur d'écran ne lit pas le barré : « éliminé » n'existe pas dans le texte de la carte.
→ Ajouter un texte dans la carte, visible ou en classe visuellement masquée
(`<span className="carte-fin__detail">{t('fin.elimine')}</span>` quand `elimineAuTour !== null`),
clé i18n FR/EN.

> ✅ **Traité le 2026-12-11 (A11Y-006)** : texte « Éliminé » visible sur la carte (clé `fin.elimine` FR / EN) ; test `bug:A11Y-006` (`docs/done.md`).

✅ Bonnes pratiques en place : `<header>` (bannière) puis un `<main>` par écran, un seul visible
(l'écran sous le bilan est `hidden`, `src/ui/App.tsx:526`) ; un `<h1>` par écran, `<h2>` pour les
sections (préparation, fiche, faits marquants, règles), `<h3>` pour les sous-sections des règles,
aucun niveau sauté ; listes sémantiques (`ol` pour l'ordre de parole et le classement, `ul` sinon,
toutes nommées) ; `<dl>` pour les statistiques de la fiche ; `fieldset` / `legend` pour les
réglages, l'égalité et les filtres de mots ; `lang` de `<html>` mis à jour à chaque changement
de langue (`src/i18n/I18nProvider.tsx:15`). Aucun tableau de données (sans objet).

### 2 - Clavier et focus

🟠 ÉLEVÉ

**🟠 src/ui/composants/Confirmation.tsx:31** - Critères WCAG 2.4.3, 2.1.1 - La confirmation
(`role="alertdialog"`, `aria-modal="true"`) ne piège pas le focus et n'écoute Échap que sur
elle-même (ligne 37). Mesuré en préparation : focus sur NON, puis Tab → OUI → `<body>` →
« Français » → « Anglais » (boutons de la topbar, derrière le voile) ; Échap pressé là ne ferme
plus la fenêtre (toujours ouverte). Pendant ce temps, les contrôles derrière restent actionnables
au clavier (une carte du vote, « Lancer »…). Même défaut pour la pop-up « C'est ton tour »
(`src/ui/composants/AnnonceJoueur.tsx:26`) : mesuré, Tab depuis « C'est moi » → `<body>` →
« Français » → « Anglais » → « Thème sombre » ; seul `.ecran__actions` est rendu `inert`
(`src/ui/ecrans/Distribution.tsx:127`), pas la topbar.
→ Reprendre le piège de `FeuilleInstallation.tsx:84-89` dans `Confirmation` et `AnnonceJoueur`
(cycle Tab / Maj+Tab entre premier et dernier bouton), ou plus simplement rendre `inert` tout ce
qui est hors de la modale (topbar et écran) tant qu'elle est ouverte ; écouter Échap au niveau
du document pendant l'ouverture.

> ✅ **Traité le 2026-12-11 (A11Y-001)** : piège de focus et Échap sur le document (`usePiegeDuFocus.ts`) ; test `bug:A11Y-001` (`docs/done.md`).

**🟠 src/ui/App.tsx:241** - Critères WCAG 2.4.3, 2.4.2 - Le focus tombe sur `<body>` chaque fois
que le contrôle activé disparaît : changement d'écran (`allerA`, aucun focus posé sur le nouvel
écran - mesuré : « Règles du jeu » + Entrée → focus `BODY`), fermeture d'une confirmation par NON
ou Échap (mesuré : focus `BODY`, rien ne le rend au bouton déclencheur), ouverture et fermeture
de la fiche joueur (`src/ui/ecrans/Classement.tsx:63`) et du bilan (`src/ui/App.tsx:480`),
« Renommer », « Fusionner avec… », « Annuler » de la fiche (`src/ui/composants/ReecritureJoueur.tsx:203`,
`:181`, `:199`, `:100`), « Retirer » d'un joueur (`src/ui/ecrans/Preparation.tsx:266`, mesuré :
focus `BODY`), « Égalité » / « Annuler » / validation de l'égalité (`src/ui/ecrans/Vote.tsx:145`,
`:165`, `:170`), « Retirer » d'une paire (`src/ui/ecrans/MesPaires.tsx:112`), OUI de « Je
confirme… » sur une tuile (`src/ui/composants/TuilesJoueurs.tsx:104`). Le titre du document reste
« Undercover » sur tous les écrans (`index.html:10`, mesuré). Au lecteur d'écran, rien n'annonce
le nouvel écran ; au clavier, la tabulation repart d'un point imprévisible.
→ À chaque changement d'écran ou de vue, porter le focus sur le `<h1>` (`tabIndex={-1}` +
`ref.focus()` dans un `useEffect` sur `cleEcran`, comme le fait déjà `Designation`) et poser
`document.title` (« Règles du jeu - Undercover ») ; dans `Confirmation`, mémoriser
`document.activeElement` à l'ouverture et le refocaliser à la fermeture (s'il existe encore) ;
quand le contrôle activé disparaît (Retirer, Renommer, Annuler), focaliser le contrôle logique
suivant (ligne suivante, champ de saisie, bouton d'origine).

> ✅ **Traité le 2026-12-11 (A11Y-002)** : focus sur le `<h1>` quand le focalisé disparaît, déclencheur refocalisé, titre du document (`FocusEtTitre.tsx`) ; test `bug:A11Y-002` (`docs/done.md`).

**🟠 src/styles/app.css:137** - Critère WCAG 2.4.11 (Focus non masqué, minimum) - La barre
d'actions fixe (`position: sticky; bottom: 0`) recouvre les éléments que le navigateur fait
défiler juste au-dessus du bord bas : rien ne réserve sa hauteur (`scroll-padding-bottom` absent
des feuilles de style). Mesuré en préparation, 12 joueurs, 320 × 568, tabulation depuis le
champ : 18 arrêts de focus masqués, dont « Monter Farid », « Descendre Farid », « Retirer Farid »
entièrement sous la barre (haut à 524 px, barre à 495 px), et ceux d'Emma à moitié. Le même
gabarit sert au classement, à l'historique, aux règles, à la fiche, aux réglages, à la vengeance.
→ `html { scroll-padding-bottom: <hauteur de la barre> }` (custom property mise à jour par un
`ResizeObserver` sur `.ecran__actions--fixes`, ou valeur majorée en rem), ou, au focus d'un
élément hors barre, `amenerAuDessusDe(element, barre)` (déjà dans `src/ui/defilement.ts:16`).

> ✅ **Traité le 2026-12-11 (A11Y-003)** : focus clavier amené au-dessus de la barre (`useFocusAuDessusDeLaBarre.ts`), e2e à 320 × 568 ; test `bug:A11Y-003` (`docs/done.md`).

**🟡 src/ui/ecrans/Classement.tsx:107** - Critère WCAG 2.1.1 (motif ARIA « tabs ») - Les onglets
« Ce soir » / « Depuis toujours » ont les bons rôles (`tablist`, `tab`, `aria-selected`,
`tabpanel`) mais pas la navigation attendue : les deux onglets sont dans l'ordre de tabulation,
les flèches gauche / droite ne font rien. Utilisable au Tab + Entrée, mais un utilisateur de
lecteur d'écran à qui l'on annonce « onglet 1 sur 2 » essaiera les flèches.
→ Tabindex itinérant (`tabIndex={onglet === o ? 0 : -1}`), `onKeyDown` flèches / Début / Fin qui
focalisent et activent l'onglet voisin.

> ✅ **Traité le 2026-12-11 (A11Y-007)** : tabindex itinérant, flèches / Origine / Fin (`ongletVoisin`) ; test `bug:A11Y-007` (`docs/done.md`).

✅ Bonnes pratiques en place : focus visible global (`src/styles/tokens.css:119`, contour 2 px
`--color-accent`, décalé de 2 px, ≥ 3:1 sur fond clair et sombre), repris sur l'import de fichier
(`:focus-within`, `src/styles/app.css:1224`) ; aucun `tabindex` positif ; contenu masqué non
focalisable (`hidden` + `display: none`) ; focus posé à dessein sur « Révéler son rôle »
(`Designation.tsx:47`), sur la première carte libre après la pop-up (`Distribution.tsx:46-50`),
sur le premier champ après ajout d'une paire (`MesPaires.tsx:61`), sur « Fermer » de la feuille
d'installation, rendu au bouton « Installer l'app » à sa fermeture (`BoutonInstaller.tsx:29`).
Lien d'évitement : absent, mais sans objet - seule la topbar (3 boutons) précède le contenu et
les repères `banner` / `main` suffisent au critère 2.4.1 (technique ARIA11).

### 3 - Contrôles et labels

🟠 ÉLEVÉ

**🟠 src/ui/ecrans/Classement.tsx:173** - Critère WCAG 1.3.1 - Chaque carte du classement est un
bouton dont l'`aria-label` (« Fiche d'Alice ») remplace tout son contenu : rang, points, nombre
de parties et de victoires disparaissent pour un lecteur d'écran. Même chose sur le podium du
bilan (`Classement.tsx:251` : points et détail masqués, seul le rang, hors du bouton, reste lu).
C'est le contenu même de l'écran (F-004, F-020).
→ Retirer l'`aria-label` et laisser le contenu nommer le bouton, en ajoutant « Fiche » par un
texte visuellement masqué, ou garder le nom court et relier le détail par `aria-describedby` vers
les spans rang / points / détail (ids `useId`).

> ✅ **Traité le 2026-12-11 (A11Y-005)** : nom « Fiche de … » gardé, rang / points / détail en `aria-describedby` ; test `bug:A11Y-005` (`docs/done.md`).

**🟡 src/ui/Topbar.tsx:29** - Critère WCAG 2.5.3 - En interface française, le bouton visible
« EN » s'appelle « Anglais » : le nom accessible ne contient pas le texte visible (commande
vocale « appuyer sur EN » sans effet). En anglais, « FR » / « French » passe.
→ Nommer chaque langue par son autonyme commençant par le code (« English », « Français ») avec
`lang` sur le bouton (`lang="en"` pour English), ou retirer l'`aria-label` et ajouter
l'autonyme en texte masqué.

> ✅ **Traité le 2026-12-11 (A11Y-010)** : noms « FR - Français » / « EN - Anglais » (« FR - French » / « EN - English » en anglais), commençant par le texte visible ; test `bug:A11Y-010` (`docs/done.md`).

**🟡 src/ui/composants/TuilesJoueurs.tsx:70** - Critère WCAG 1.3.1 - L'`aria-label` des tuiles
du tour de parole (« 1. Alice ») masque le rôle spécial déjà révélé affiché dessous (Justicier
qui a tranché, `carte__aide` ligne 84) ; un joueur au lecteur d'écran ne le connaît pas, les
autres le voient.
→ Inclure les rôles révélés dans le libellé, ou retirer l'`aria-label` (le numéro est déjà
`aria-hidden`) et laisser le contenu nommer le bouton.

> ✅ **Traité le 2026-12-11 (A11Y-008)** : rôle spécial révélé en `aria-describedby` de la tuile ; test `bug:A11Y-008` (`docs/done.md`).

**🟡 src/ui/ecrans/Designation.tsx:74** - Critère WCAG 1.3.1 / 2.4.6 - Le focus arrive sur
« Révéler son rôle » sans que le nom du joueur désigné soit lu (le paragraphe « Alice est
désigné·e » n'est ni le nom ni la description du bouton).
→ `aria-describedby={idCarte}` sur le bouton « Révéler son rôle ».

> ✅ **Traité le 2026-12-11 (A11Y-009)** : `aria-describedby` vers la carte du joueur désigné ; test `bug:A11Y-009` (`docs/done.md`).

**🔵 src/ui/ecrans/Reglages.tsx:47** - Critère WCAG 3.1.2 - L'autonyme « English » (radio de la
langue) est lu avec la prononciation française en interface FR, et réciproquement.
→ `lang={langue}` sur le `<span>` du libellé quand le groupe est celui de la langue.

✅ Bonnes pratiques en place : boutons-icônes tous nommés et contextualisés (« Monter Alice »,
« Retirer la paire … », « Moins d'Undercover ») ; icônes `aria-hidden` ; bouton de thème
`aria-pressed` ; interrupteurs `role="switch"` + `aria-checked` ; boutons désactivés reliés à
leur raison (`aria-describedby`, ex. `Preparation.tsx:411`, `Vote.tsx:169`,
`ReecritureJoueur.tsx:206`, `Reglages.tsx:115`) ; section « Mots » en disclosure
(`aria-expanded`, `SectionMots.tsx:85`).

### 4 - Formulaires

🟡 MOYEN

**🟡 src/ui/ecrans/Preparation.tsx:468** - Critère WCAG 4.1.3 - Les compteurs −/+ de la
répartition changent la valeur (et celle des Civils, ligne 287) sans aucune annonce : au lecteur
d'écran, appuyer sur « Plus d'Undercover » ne dit pas le nouveau nombre.
→ `aria-live="polite"` sur un résumé de la répartition, ou `aria-describedby` du bouton vers la
valeur (relue au focus), ou message `role="status"` « 2 Undercover ».

> ✅ **Traité le 2026-12-11 (A11Y-011)** : région `role="status"` polie présente dès le rendu, remplie à chaque −/+ par la répartition (Civils compris) ; test `bug:A11Y-011` (`docs/done.md`).

**🟡 src/ui/ecrans/MesPaires.tsx:77** - Critères WCAG 3.3.1, 4.1.2 - En erreur (« Les deux mots
sont obligatoires », « …doivent être différents »), les deux champs restent sans
`aria-invalid` (lignes 71-90) et le caractère obligatoire des deux mots n'est dit qu'après coup.
→ `aria-invalid` sur le ou les champs fautifs selon l'erreur, focus sur le premier d'entre eux à
la soumission ; `aria-required="true"` (ou mention « obligatoire ») sur les deux.

> ✅ **Traité le 2026-12-11 (A11Y-012)** : `aria-required` sur les deux champs, `aria-invalid` et focus sur le ou les fautifs selon l'erreur ; test `bug:A11Y-012` (`docs/done.md`).

✅ Bonnes pratiques en place : `<label htmlFor>` sur tous les champs (préparation, devinette,
renommer, mes paires) ; `aria-invalid` + `aria-describedby` + `role="alert"` sur la saisie d'un
joueur (`Preparation.tsx:216-234`), la devinette (`Devinette.tsx:59-73`) et le renommage
(`ReecritureJoueur.tsx:170-221`) ; succès annoncés en `role="status"` (sauvegarde, paire retirée,
réécriture, réglage non enregistré) ; nombre de paires disponibles en `aria-live`
(`SectionMots.tsx:174`).

### 5 - Composants interactifs (modales, menus, onglets)

🟠 ÉLEVÉ (constats « Confirmation » et « AnnonceJoueur » de la catégorie 2, non répétés)

**🟠 src/ui/ecrans/Elimination.tsx:32** - Critère WCAG 4.1.3 - L'annonce du rôle révélé (F-015
Req-2) est une `section aria-live="polite"` montée en même temps que son contenu, au changement
d'écran ; une région live n'est fiable que si elle existe avant le changement de son contenu, et
le focus, posé sur « Révéler son rôle », tombe sur `<body>` quand l'écran change. Le test
(`src/ui/Designation.test.tsx:76`) vérifie l'attribut, pas l'annonce. Risque : le moment que
tout le groupe attend n'est pas lu.
→ Porter le focus sur la carte d'annonce (`tabIndex={-1}`, focus au montage, `aria-labelledby`
déjà en place) ou sur le `<h1>` ; à défaut, une région live persistante dans `App` alimentée
après le rendu. À vérifier avec VoiceOver iOS et TalkBack.

> ✅ **Traité le 2026-12-11 (A11Y-004)** : focus sur la carte d'annonce, rôle en description ; test `bug:A11Y-004` (`docs/done.md`).

**🔵 src/ui/composants/SectionMots.tsx:86** - Critère WCAG 4.1.2 - `aria-controls` pointe vers un
id absent du DOM tant que la section est repliée (contenu non rendu).
→ `aria-controls` seulement quand `ouverte`, ou rendre le contenu avec `hidden`.

✅ Bonnes pratiques en place : `FeuilleInstallation` (`role="dialog"`, `aria-modal`,
`aria-labelledby` sur un `<h2>`, focus piégé, Échap, focus restitué) ; confirmations focalisées
sur NON, avec question et conséquence reliées (`aria-labelledby`, `aria-describedby`) ; Échap de
la désignation = Annuler, sans interférer avec la confirmation (`Designation.tsx:49-53`) ;
retour du système qui ferme la feuille (F-024 Req-2) ; égalité en boutons `aria-pressed` avec
coche visible.

### 6 - Images et icônes

✅ OK - Icônes lucide (`currentColor`) toutes `aria-hidden="true"` dans des boutons nommés ;
icônes SVG de la feuille d'installation décoratives (`aria-hidden`, `stroke` / `fill`
`currentColor`, `src/styles/app.css:1484-1493`) à côté d'un texte qui dit l'étape ; illustration
de l'accueil et filigranes des cartes décoratifs (`aria-hidden`, masque CSS) ; aperçu de taille
des Réglages `aria-hidden` (doublon du texte). Aucune `<img>` informative.

### 7 - Contrastes et couleurs

🔵 FAIBLE

Calculs (luminance relative WCAG) sur les tokens de `src/styles/tokens.css` : texte secondaire
`#6e6e73` sur `#f5f5f7` 4,69:1, sur `#ffffff` 5,07:1 ; sombre `#98989d` sur `#1c1c1e` 5,8:1 ;
blanc sur accent `#0071e3` 4,70:1 ; `#000d1a` sur `#0a84ff` 5,37:1 ; accent `#0a84ff` sur
`#1c1c1e` 4,67:1 ; danger `#8a2c22` / `#ff6961` ≥ 6:1 ; avertissement `#8a6100` sur `#fff8e6`
5,2:1 ; succès `#1d7a3c` sur `#f5f5f7` 4,94:1 ; bordure de contrôle `#6e6e73` ≥ 3:1. Tout passe.

**🔵 src/styles/app.css:873** - Critère WCAG 1.4.11 (à vérifier) - Les cartes du classement
(`.carte-classement`) et les joueurs du podium (`.podium__joueur`, ligne 1077) sont des boutons
délimités par `--color-border` (8 % d'opacité, ~1,1:1) ou sans bordure, alors que
`tokens.css:9-11` réserve `--color-control-border` aux contrôles ; la carte de l'historique, elle,
l'utilise (ligne 888). Le texte suffit à identifier le contrôle : pas d'échec net. Relève de la
cohérence du design system (`design-system`).
→ `border-color: var(--color-control-border)` sur `.carte-classement`, comme `.carte-historique`.

✅ Information non portée par la seule couleur : onglet actif en gras + trait épais, cible
d'égalité choisie avec coche, carte prise en pointillés + texte, gagnant avec badge écrit,
interrupteur avec position du curseur. Exception : le barré de l'élimination (catégorie 1).

### 8 - Responsive et reflow (WCAG 1.4.10)

✅ OK - Mesuré à 320 × 568 (Chromium) : `scrollWidth` = `clientWidth` = 320 sur l'accueil, les
règles, l'historique, le classement, mes paires, la sauvegarde, les réglages, la préparation
(7 joueurs dont « Maximilienne-Alexandra », rôles spéciaux et section « Mots » ouverts) et la
distribution avec la pop-up, en taille de texte normale **et** « Très grande » (130 %). Grilles
en `minmax(0, 1fr)`, `overflow-wrap` sur les noms, `flex-wrap` sur les barres d'actions,
`viewport` sans blocage du zoom (`index.html:8`), cibles ≥ 44 px (2.5.8), aucune action par
glisser (2.5.7, Monter / Descendre).

### 9 - Mode High Contrast / Forced Colors

🟡 MOYEN

**🟡 src/styles/app.css:61** - Critère WCAG 1.4.11 / 4.1.2 (à vérifier) - Aucune règle
`@media (forced-colors: active)` dans le projet. L'état « pressé » du sélecteur FR / EN
(`.groupe-pill .bouton[aria-pressed='true']`, lignes 61-64) et du bouton de thème
(`.bouton--icone[aria-pressed='true']`, lignes 103-106) n'est porté que par le fond accent, que
les couleurs forcées remplacent : la langue active ne se verrait plus. L'interrupteur garde la
position du curseur, mais son curseur (`::after`, fond seul) peut disparaître.
→ Sous `@media (forced-colors: active)` : `forced-color-adjust: none` ou fond `Highlight` /
texte `HighlightText` pour `[aria-pressed='true']` et `[aria-checked='true']`, bordure
`CanvasText` au curseur ; ou un indicateur non coloré (soulignement, coche).

> ✅ **Traité le 2026-12-11 (A11Y-013)** : bloc `@media (forced-colors: active)`, états pressé / sélectionné / coché en `Highlight`, curseur en `CanvasText` ; test `bug:A11Y-013` et e2e en couleurs forcées écrit, non exécuté (`docs/done.md`).

✅ Ombres jamais seules : le focus est un `outline` (conservé par les couleurs forcées), les
contrôles ont une `border` ; SVG en `currentColor`.

## Preuves par critère et par parcours

| Critère | Parcours / état | Action | Résultat observé | Preuve | Statut |
|---|---|---|---|---|---|
| 1.4.10 Reflow | 9 écrans, texte normal et « Très grande » | Chargement à 320 px | Aucun défilement horizontal | Mesure Playwright (`scrollWidth`) | Validé |
| 1.4.4 Redimensionnement | Réglages → « Très grande » | Parcours des écrans | Aucun débordement | Mesure Playwright | Validé |
| 2.4.3 Ordre du focus | Préparation → Retour (liste modifiée) | Tab ×4 dans la confirmation | OUI → body → Français → Anglais | Navigation clavier automatisée | Échec |
| 2.1.1 / Échap | Même état, focus sorti | Échap | Confirmation toujours ouverte | Navigation clavier automatisée | Échec |
| 2.4.3 | Distribution, pop-up | Tab ×4 depuis « C'est moi » | body → topbar | Navigation clavier automatisée | Échec |
| 2.4.3 | Confirmation → NON | Clic NON / Échap | Focus `BODY` | Navigation clavier automatisée | Échec |
| 2.4.3 | Accueil → Règles | Entrée | Focus `BODY` | Navigation clavier automatisée | Échec |
| 2.4.3 | Préparation → Retirer Chloé | Entrée | Focus `BODY` | Navigation clavier automatisée | Échec |
| 2.4.11 | Préparation 12 joueurs, 320 × 568 | Tab depuis le champ | 18 focus masqués dont 3 entièrement | Mesure Playwright (rectangles) | Échec |
| 2.4.2 Titre | Tous écrans | Navigation | « Undercover » partout | Mesure Playwright | Échec (🟠 avec 2.4.3) |
| 1.4.3 / 1.4.11 | Tokens clair et sombre | Calcul | Tous ≥ 4,5:1 / 3:1 | Calcul sur les tokens | Validé |
| 1.3.1 | Classement, podium | Revue source | Points masqués par `aria-label` | Revue source | Échec |
| 4.1.3 | Désignation → élimination | Revue source | Région live insérée avec son contenu | Revue source | Échec probable (lecteur non utilisé) |
| 4.1.3 | Préparation, compteurs | Revue source | Aucune annonce | Revue source | Échec |
| 2.5.3 | Topbar FR | Revue source | « EN » / « Anglais » | Revue source + catalogue | Échec |
| 2.4.7 Focus visible | Tous contrôles | Revue CSS | `:focus-visible` global, jamais supprimé | Revue source | Validé |
| 2.5.8 Taille de cible | Tous contrôles | Revue CSS | ≥ 44 px | Revue source | Validé |
| 2.4.1 Contourner | Tous écrans | Revue source | Repères `banner` / `main` | Revue source | Validé |
| 3.1.1 Langue de la page | Bascule FR / EN | Revue source | `lang` mis à jour | Revue source | Validé |
| Forced colors | Réglages, préparation | Émulation `forcedColors: 'active'` | Couleurs non remplacées en headless | Capture | Non vérifié |
| Annonces lecteur d'écran | Tous parcours | - | - | - | Non vérifié (aucun lecteur d'écran) |

Aucune conformité WCAG 2.2 AA n'est annoncée pour un parcours complet : les annonces au lecteur
d'écran et le rendu en couleurs forcées restent non vérifiés, et les parcours de partie échouent
sur 2.4.3.

## Statut par catégorie

| Catégorie | Statut |
|---|---|
| 1 - Structure et sémantique | 🟡 |
| 2 - Clavier et focus | 🟠 |
| 3 - Contrôles et labels | 🟠 |
| 4 - Formulaires | 🟡 |
| 5 - Composants interactifs | 🟠 |
| 6 - Images et icônes | ✅ |
| 7 - Contrastes et couleurs | 🔵 |
| 8 - Responsive et reflow | ✅ |
| 9 - Forced Colors | 🟡 (non vérifié en rendu) |

## Checklist finale WCAG 2.2 AA

- [x] Landmarks et structure de page
- [x] Hiérarchie des titres
- [ ] Navigation clavier complète (modales non piégées, onglets sans flèches)
- [ ] Focus visible sur tous les éléments interactifs (visible, mais masqué par la barre fixe : 2.4.11)
- [x] Lien d'évitement présent (sans objet : repères suffisants)
- [x] Labels sur tous les champs de formulaire
- [ ] Gestion des erreurs accessible (Mes paires sans `aria-invalid`)
- [x] Contrastes ≥ 4.5:1 / 3:1
- [ ] Information non véhiculée par la couleur seule (barré de l'élimination ; pressé en couleurs forcées)
- [x] Images avec alternatives texte
- [ ] Composants interactifs (modals, menus) conformes
- [x] Reflow à 320px
- [ ] Mode High Contrast préservé (non vérifié, risque sur l'état pressé)

## Items de backlog

Ajoutés à `docs/backlog.md`, section 🔧 Technique : A11Y-001 à A11Y-005 (P2, un par 🟠).
Les cinq sont traités le 2026-12-11 (branche `fix/a11y-001-005`, détail dans `docs/done.md`) ;
restent ouverts les constats 🟡 et 🔵. Constats 🟡 suivants ajoutés et traités le 2026-12-11 :
A11Y-006 à A11Y-009 (P3, branche `fix/a11y-moyens-1`).

---

- **Confiance** : moyenne - constats de focus et de reflow mesurés dans Chromium, le reste prouvé
  par lecture du source ; aucune annonce vérifiée avec un vrai lecteur d'écran.
- **Risques résiduels** : le comportement réel de VoiceOver iOS / TalkBack (région live de
  l'élimination, annonce des nouveaux écrans) peut être meilleur ou pire que la lecture du code ;
  le focus masqué n'a été mesuré qu'en préparation ; WebKit non mesuré.
- **Non vérifié** : lecteurs d'écran (aucun disponible dans cet environnement) ; couleurs forcées
  (l'émulation Chromium headless n'a pas remplacé les couleurs) ; balayage axe-core (absent du
  dépôt, dépendance nouvelle non ajoutée) ; parcours complets jusqu'à la fin de partie, fiche
  joueur et bilan au navigateur (revus au source seulement) ; suite e2e et tests unitaires non
  lancés (aucun code modifié).
