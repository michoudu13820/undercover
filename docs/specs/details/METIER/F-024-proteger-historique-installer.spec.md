---
id: F-024
title: Protéger l'historique et bouton « Installer l'app »
category: Metier
priority: Should-Have
complexity: Moyen
status: Livré
depends_on: [NF-002, NF-003, NF-005, F-003]
---

# F-024 — Protéger l'historique et installer l'app

## Contexte

- Situation actuelle : historique, classement et paires perso vivent dans le `localStorage` du
  navigateur. Safari iOS peut effacer les données d'un site **non installé** après quelques jours
  sans visite ; un nettoyage du navigateur les efface aussi. La persistance est demandée après la
  première partie enregistrée (NF-003) ; l'export / import existe (NF-005) mais n'est fait que si
  l'on y pense. « Effacer l'historique » ne demande qu'une confirmation (F-003 Req-3).
  L'app est installable (NF-002 : manifest, icônes 192 / 512 / maskable, service worker, HTTPS ;
  vérifié le 2026-12-10), mais l'installation suppose de connaître le menu du navigateur.
- Problème identifié : des classements perdus, et peu de joueurs qui installent l'app (fiche
  `docs/specs/proposals/proteger-historique-installation.md`).
- Décision de l'utilisateur (2026-12-10) : un bouton « Installer l'app » qui ouvre **l'invite
  native** via `beforeinstallprompt` (Chrome et Chromium Android, Edge, Samsung Internet, Chromium
  desktop), affiche une **consigne illustrée** sur iOS (Partager → « Sur l'écran d'accueil ») et
  Firefox Android, et est **masqué en mode standalone** ; plus un rappel d'export et une
  protection de l'historique.
- Les autres questions de la fiche ont été déléguées à l'agent le 2026-12-10 : choix listés dans
  les Notes et dans `docs/arbitrages-autonomes.md`, validés par l'utilisateur le 2026-12-11.
- Références : `docs/CONTEXT.md` (RG-9, Historique, Rappel de sauvegarde), specs NF-002, NF-003,
  NF-005, F-003 ; `docs/ARCHITECTURE.md` (Risques : effacement du stockage).

## Objectifs

- ✅ Installer l'app d'un appui là où le navigateur le permet, sinon lire la marche à suivre
- ✅ Ne plus voir le bouton une fois l'app installée
- ✅ Être invité à exporter ses données après 10 parties enregistrées sans export
- ✅ Voir l'état de protection de ses données sur l'écran « Sauvegarde »
- ✅ Pouvoir exporter juste avant d'effacer l'historique
- 🚫 Hors périmètre : synchronisation ou sauvegarde en ligne (RG-9) ; publication en magasin
  d'applications (TWA) ; sauvegarde automatique sans geste ; détection fine de chaque navigateur
  au-delà des cas de Req-2

## Exigences fonctionnelles

### Req-1 — Bouton « Installer l'app »

**Critères d'acceptation**
- L'accueil affiche un bouton secondaire « Installer l'app » sous les autres boutons, **quand
  l'app n'est pas installée**.
- App ouverte en mode installé (`display-mode: standalone`, ou `navigator.standalone` sur iOS) :
  le bouton n'est pas affiché.
- Après l'événement `appinstalled`, le bouton disparaît sans recharger l'écran.

**Cas limites**
- L'événement d'installabilité arrive avant l'affichage de l'accueil (chargement) : il est capté
  au démarrage et le bouton l'utilise.
- Accueil ouvert en partie reprise : pas de changement, la reprise automatique prime (l'accueil
  n'est pas affiché).

### Req-2 — Effet du bouton selon le navigateur

**Critères d'acceptation**
- **Invite native disponible** (événement `beforeinstallprompt` capté, non encore utilisé) :
  l'appui ouvre l'invite native du navigateur. Acceptée : le bouton disparaît. Refusée : le
  bouton reste, et ses appuis suivants ouvrent la consigne du menu (l'événement n'est utilisable
  qu'une fois).
- **iOS / iPadOS** (Safari et tout navigateur iOS) : l'appui ouvre une feuille « Installer
  Undercover » avec la consigne illustrée : 1. toucher « Partager » (icône carré et flèche) ;
  2. choisir « Sur l'écran d'accueil » ; 3. toucher « Ajouter ».
- **Firefox Android** : feuille avec la consigne illustrée : 1. ouvrir le menu « ⋮ » ;
  2. choisir « Installer » (ou « Ajouter à l'écran d'accueil »).
- **Autre cas** (invite non émise par le navigateur, invite déjà refusée, navigateur desktop
  sans invite) : feuille avec la consigne générique : « Ouvrez le menu du navigateur et choisissez
  « Installer l'application » ou « Ajouter à l'écran d'accueil », si votre navigateur le
  propose. » — le bouton n'est **jamais inerte**.
- Chaque feuille se referme par « Fermer », par Échap et par le retour du système ; le focus
  revient au bouton.

**Cas limites**
- iPad en mode « site de bureau » (agent utilisateur de macOS avec écran tactile) : traité comme
  iOS.
- Invite native ouverte puis rechargement de la page : l'invite est perdue ; au retour, le bouton
  suit les règles ci-dessus selon que le navigateur réémet l'événement ou non.
- Appuis répétés rapides sur le bouton pendant l'invite native : une seule invite ouverte.

### Req-3 — Rappel de sauvegarde

**Critères d'acceptation**
- L'app mémorise la **date du dernier export** (appui sur « Exporter mes données » de NF-005,
  quel que soit l'écran d'où il est fait).
- L'accueil affiche un bandeau « Pensez à sauvegarder : <n> parties jouées depuis votre dernière
  sauvegarde. » quand au moins **10 parties** de l'historique sont datées après le dernier export
  (ou, sans export jamais fait, quand l'historique compte au moins 10 parties) et que le rappel
  n'a pas été reporté (voir ci-dessous).
- Le bandeau propose « Exporter » (même export que NF-005 Req-1, date du dernier export mise à
  jour, bandeau masqué) et « Plus tard » (bandeau masqué jusqu'à 10 parties de plus, comptées
  depuis le report).
- Le bandeau n'est jamais affiché ailleurs que sur l'accueil (ni pendant une partie, ni à la fin).

**Cas limites**
- Historique de 9 parties sans export : pas de bandeau ; la 10e partie enregistrée le fait
  apparaître au retour à l'accueil.
- Historique effacé après un report : le compte repart de l'historique présent ; pas de bandeau
  tant qu'il n'y a pas 10 parties.
- Parties importées (NF-005) datées avant le dernier export : non comptées (seule la date compte).
- Historique plein (200 parties), jamais exporté : bandeau « 200 parties jouées… ».
- Écriture de la date refusée par le stockage (quota) : l'export a lieu quand même ; erreur
  journalisée (opération `protection.memoriser`, corrélation `app`), le bandeau peut revenir.
- Date mémorisée illisible : mise de côté par la lecture tolérante, traitée comme « jamais
  exporté ».

### Req-4 — État de protection sur l'écran « Sauvegarde »

**Critères d'acceptation**
- L'écran « Sauvegarde » affiche, au-dessus des boutons, trois lignes factuelles :
  - « Dernière sauvegarde : <date et heure> » ou « Aucune sauvegarde faite sur cet appareil » ;
  - « App installée : oui » ou « App installée : non » (avec, si non, le bouton « Installer
    l'app » de Req-1) ;
  - « Stockage protégé par le navigateur : oui / non / inconnu » (`navigator.storage.persisted()`,
    NF-003 ; « inconnu » si l'API est absente).
- Ces lignes ne bloquent rien et n'émettent aucun verdict global.

**Cas limites**
- Appel à `persisted()` en erreur : « inconnu », erreur journalisée (opération
  `stockage.lirePersistance`, corrélation `app`).
- Export fait depuis cet écran : la ligne « Dernière sauvegarde » se met à jour aussitôt.

### Req-5 — Exporter avant d'effacer l'historique

**Critères d'acceptation**
- La confirmation « Effacer tout l'historique ? » (F-003 Req-3) gagne un troisième bouton
  « Exporter d'abord » : il lance l'export de NF-005 (date du dernier export mise à jour) et laisse
  la confirmation ouverte, OUI / NON inchangés.
- OUI efface comme aujourd'hui ; NON ou Échap ne changent rien.

**Cas limites**
- Historique vide : pas de bouton « Effacer » (F-003 inchangé), donc rien de nouveau.
- Export puis NON : rien n'est effacé, la date du dernier export est mise à jour.

### Req-6 — Textes FR / EN et illustrations

**Critères d'acceptation**
- Tous les textes de Req-1 à Req-5 en clés `fr.json` / `en.json`, nombres accordés.
- Illustrations des consignes en SVG maison (icônes Partager, menu ⋮), décoratives
  (`aria-hidden`) : chaque étape est aussi écrite en texte.

**Cas limites**
- Changement de langue feuille ouverte : textes traduits, feuille ouverte.

## Exigences non-fonctionnelles

- **Performance** : aucune requête réseau ; détection de l'installation et compte des parties à
  l'affichage de l'accueil (< 50 ms sur 200 parties).
- **Sécurité / vie privée** : aucune donnée ne quitte l'appareil (RG-9) ; la détection du
  navigateur lit l'agent utilisateur localement, sans l'enregistrer ; la date du dernier export
  n'est pas une donnée personnelle.
- **Compatibilité** : invite native sur Chrome Android ≥ 114, Edge, Samsung Internet, Chromium
  desktop ; consignes sur Safari iOS ≥ 16.4 et Firefox Android ≥ 115 ; tout autre navigateur :
  consigne générique. e2e sur Chromium et WebKit pour la présence, le masquage et les feuilles ;
  **l'invite native ne se teste pas en e2e** : tests unitaires de l'adaptateur et vérification
  manuelle sur un Android et un iPhone réels avant livraison.
- **Accessibilité** : feuille de consigne en dialogue modal (titre lu, focus piégé, Échap),
  cibles ≥ 44 px, bandeau annoncé en `role="status"`, lisible en thèmes clair et sombre.

## Architecture

### Modèles / schémas

- Nouvelle clé `undercover:protection` (stockage versionné) : `{ dernierExport?: ISO 8601,
  rappelReporteLe?: ISO 8601 }`, garde manuelle, lecture tolérante. Non incluse dans l'export
  (NF-005 : ni préférences ni réglages).
- Aucun changement de `ResultatDePartie` ni du format de sauvegarde.

### Workflow

- Port `Installation` (`src/partage/`) : état `installee | invite | consigneIos |
  consigneFirefox | consigneGenerique` et `demanderInstallation()` ; adaptateur sur
  `beforeinstallprompt`, `appinstalled`, `matchMedia('(display-mode: standalone)')`,
  `navigator.standalone`, agent utilisateur ; câblé dans `main.tsx` (événement capté au
  démarrage) ; inerte en test.
- Port `StockagePersistant` (NF-003) : ajout de la lecture `estPersistant(): Promise<boolean |
  null>`.
- Domaine pur (`src/sauvegarde/domain/`) : « rappel dû ? » à partir de l'historique, de la date du
  dernier export et de la date de report.
- UI : bouton et feuilles (accueil, écran Sauvegarde), bandeau (accueil), « Exporter d'abord »
  (historique).

```mermaid
flowchart LR
  A[Accueil] --> I{Installée ?}
  I -- oui --> H[Bouton masqué]
  I -- non --> B[Installer l'app]
  B --> E{Invite native dispo ?}
  E -- oui --> N[Invite native] -- acceptée --> H
  N -- refusée --> B
  E -- non --> C[Feuille de consigne iOS / Firefox / générique]
  A --> R{10 parties sans export, non reporté ?}
  R -- oui --> D[Bandeau : Exporter / Plus tard]
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Protéger l'historique et installer l'app

  Scenario: Invite native sur Android
    Given l'app ouverte dans Chrome Android, non installée, l'invite d'installation captée
    When  je touche « Installer l'app » sur l'accueil
    Then  l'invite native d'installation s'ouvre
    When  je l'accepte
    Then  le bouton « Installer l'app » disparaît                     # [règle : invite native via beforeinstallprompt]

  Scenario: Invite native refusée
    Given l'invite native ouverte depuis « Installer l'app »
    When  je la refuse
    Then  le bouton reste affiché
    When  je le touche de nouveau
    Then  la feuille de consigne générique s'ouvre                    # [règle : bouton jamais inerte]

  Scenario: Consigne sur iPhone
    Given l'app ouverte dans Safari iOS, non installée
    When  je touche « Installer l'app »
    Then  une feuille montre les étapes « Partager », « Sur l'écran d'accueil », « Ajouter », illustrées et écrites
    When  j'appuie sur Échap ou « Fermer »
    Then  la feuille se ferme et le focus revient sur « Installer l'app »

  Scenario: Consigne sur Firefox Android
    Given l'app ouverte dans Firefox Android
    When  je touche « Installer l'app »
    Then  une feuille montre les étapes « menu ⋮ » puis « Installer »

  Scenario: Navigateur sans invite
    Given un navigateur Chromium qui n'a pas émis l'événement d'installabilité
    When  je touche « Installer l'app »
    Then  la feuille de consigne générique s'ouvre

  Scenario: App déjà installée
    Given l'app ouverte en mode standalone
    When  l'accueil s'affiche
    Then  le bouton « Installer l'app » n'est pas affiché               # [règle : masqué en standalone]

  Scenario: Rappel après 10 parties sans export
    Given 10 parties enregistrées et aucun export fait
    When  j'arrive sur l'accueil
    Then  je lis « Pensez à sauvegarder : 10 parties jouées depuis votre dernière sauvegarde. »
    When  je touche « Exporter »
    Then  le fichier de sauvegarde est téléchargé et le bandeau disparaît   # [règle : 10 parties après le dernier export]

  Scenario: Pas de rappel sous le seuil
    Given 9 parties enregistrées et aucun export fait
    When  j'arrive sur l'accueil
    Then  aucun bandeau de sauvegarde n'est affiché

  Scenario: Rappel reporté
    Given le bandeau de sauvegarde affiché avec 12 parties
    When  je touche « Plus tard »
    Then  le bandeau disparaît
    And   il ne revient qu'après 10 nouvelles parties enregistrées      # [règle : report de 10 parties]

  Scenario: Parties importées plus anciennes que le dernier export
    Given un export fait hier, puis l'import de 15 parties datées du mois dernier
    When  j'arrive sur l'accueil
    Then  aucun bandeau de sauvegarde n'est affiché                   # [règle : seule la date des parties compte]

  Scenario: Le rappel ne dérange pas la partie
    Given 10 parties sans export et une partie qui vient de finir
    When  l'écran de fin s'affiche
    Then  aucun bandeau de sauvegarde n'y est affiché

  Scenario: État de protection
    Given un export fait le 2026-12-09 à 21:15, l'app non installée, le stockage protégé
    When  j'ouvre l'écran « Sauvegarde »
    Then  je lis « Dernière sauvegarde : » avec cette date, « App installée : non » et « Stockage protégé par le navigateur : oui »

  Scenario: Persistance inconnue
    Given un navigateur sans l'API de persistance
    When  j'ouvre l'écran « Sauvegarde »
    Then  je lis « Stockage protégé par le navigateur : inconnu »

  Scenario: Exporter avant d'effacer
    Given un historique de 3 parties
    When  je touche « Effacer l'historique » puis « Exporter d'abord »
    Then  le fichier de sauvegarde est téléchargé et la confirmation reste ouverte
    When  je touche « Non »
    Then  l'historique compte toujours 3 parties                       # [règle : export proposé avant toute perte]

  Scenario: Date du dernier export non écrite
    Given le stockage refuse l'écriture (quota)
    When  j'exporte mes données
    Then  le fichier est téléchargé et une erreur « protection.memoriser » est journalisée sans prénom

  Scenario: Textes en anglais
    Given la langue active est l'anglais, l'app non installée
    When  j'arrive sur l'accueil
    Then  je lis « Install the app »
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Adaptateur `Installation` : événement capté tôt, invite acceptée / refusée, `appinstalled`, standalone, iOS (iPad bureau compris), Firefox Android, générique (Req-1, Req-2) - `src/partage/installationNavigateur.test.ts::événement capté au démarrage (preventDefault) : invite disponible, écouteurs prévenus`, `src/partage/installationNavigateur.test.ts::invite acceptée : installée`, `src/partage/installationNavigateur.test.ts::invite refusée : l’événement est consommé, consigne générique ensuite (jamais inerte)`, `src/partage/installationNavigateur.test.ts::appuis répétés pendant l’invite : une seule invite ouverte`, `src/partage/installationNavigateur.test.ts::appinstalled : installée sans recharger, écouteurs prévenus ; écoute arrêtée ensuite`, `src/partage/installationNavigateur.test.ts::mode standalone ou navigator.standalone (iOS) : installée`, `src/partage/installationNavigateur.test.ts::installation de l’app (adaptateur navigateur)`
- [x] Bouton et feuilles : affiché / masqué, invite acceptée ou refusée, consignes iOS et Firefox, retour du système (Req-1, Req-2) - `src/ui/Installation.test.tsx::affiché sur l’accueil quand l’app n’est pas installée, masqué en mode installé`, `src/ui/Installation.test.tsx::invite native disponible : l’appui l’ouvre ; acceptée, le bouton disparaît sans recharger`, `src/ui/Installation.test.tsx::invite refusée : le bouton reste et ouvre ensuite la consigne générique`, `src/ui/Installation.test.tsx::appinstalled : le bouton disparaît sans recharger`, `src/ui/Installation.test.tsx::Firefox Android : feuille « menu ⋮ » puis « Installer » ; « Fermer » la ferme, focus rendu`, `src/ui/Installation.test.tsx::le retour du système ferme la feuille sans quitter l’accueil`, `src/ui/Installation.test.tsx::écran Sauvegarde : le retour du système ferme la feuille et reste sur l’écran ; « Fermer » aussi`
- [x] Rappel dû : seuil de 10, sans export, report, import ancien, historique effacé, date illisible, écriture refusée journalisée (Req-3) - `src/sauvegarde/domain/protection.test.ts::rappel de sauvegarde`, `src/sauvegarde/domain/protection.test.ts::garde de la protection (undercover:protection)`, `src/sauvegarde/application/protection.test.ts::date mémorisée illisible : mise de côté, traitée comme « jamais exporté »`, `src/sauvegarde/application/protection.test.ts::écriture refusée (quota) : date rendue quand même, erreur « protection.memoriser » journalisée`, `src/ui/RappelSauvegarde.test.tsx::rappel de sauvegarde sur l’accueil (F-024)`
- [x] Écran Sauvegarde : trois lignes, persistance oui / non / inconnu (Req-4) - `src/ui/ecrans/Sauvegarde.test.tsx::état de protection sur l’écran sauvegarde (F-024)`, `src/partage/stockagePersistant.test.ts::estPersistant en erreur : inconnu (null), erreur « stockage.lirePersistance » journalisée`
- [x] Confirmation d'effacement : « Exporter d'abord » garde la confirmation ouverte (Req-5) - `src/ui/ecrans/Historique.test.tsx::« Exporter d’abord » télécharge la sauvegarde et garde la confirmation ouverte ; NON n’efface rien`, `src/ui/ecrans/Historique.test.tsx::après « Exporter d’abord », OUI efface comme avant`
- [x] Clés FR / EN, accords, feuilles au clavier (Req-6) - `src/ui/Installation.test.tsx::iOS : feuille illustrée « Partager », « Sur l’écran d’accueil », « Ajouter » ; Échap la ferme, focus rendu`, `src/ui/Installation.test.tsx::feuille au clavier : modale, focus piégé (Tab reste dans la feuille)`, `src/ui/Installation.test.tsx::changement de langue feuille ouverte : textes traduits, feuille ouverte`, `src/ui/RappelSauvegarde.test.tsx::en anglais : texte du bandeau traduit`; parité des clés FR / EN : typage de src/i18n/catalogues.ts et scripts/validate_i18n_parity_convention.sh

### E2E UI (`/e2e`)
- [x] Bouton affiché puis feuille de consigne (WebKit : iOS ; Chromium sans invite : générique) ; bouton masqué en standalone (émulé) ; bandeau après 10 parties injectées, « Exporter » (Chromium, WebKit) - `e2e/installation.spec.ts::navigateur sans invite d’installation : consigne générique, fermée par Échap puis par le retour`, `e2e/installation.spec.ts::invite native simulée puis refusée : le bouton reste et ouvre ensuite la consigne`, `e2e/installation.spec.ts::app ouverte en mode installé (émulé) : bouton masqué, « App installée : oui »`, `e2e/installation.spec.ts::bandeau de sauvegarde après 10 parties : « Exporter » télécharge et le masque`, `e2e/installation.spec.ts::consigne illustrée « Partager », « Sur l’écran d’accueil », « Ajouter », fermée par « Fermer »`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

### Vérification manuelle
- [ ] Invite native acceptée sur un Android réel (Chrome) ; consigne suivie sur un iPhone réel - à faire par l'utilisateur sur le déploiement

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Livré le 2026-12-11 : port `Installation` (`src/partage/installation.ts`) et adaptateur
  `src/partage/installationNavigateur.ts` câblé dans `main.tsx` avant le rendu ; domaine pur
  `src/sauvegarde/domain/protection.ts` (rappel dû, garde), dépôt `undercover:protection`,
  `StockagePersistant.estPersistant()`. Choix d'implémentation : `docs/arbitrages-autonomes.md`
  (« Implémentation », F-024). Amendements : NF-003, NF-005, F-003, `docs/ARCHITECTURE.md`. Reste
  la vérification manuelle sur un Android et un iPhone réels (Tests).

- Pièges :
  - `beforeinstallprompt` doit être capté avant le rendu (dans `main.tsx`) et son
    `preventDefault()` appelé pour garder l'événement ; il n'est utilisable qu'une fois.
  - Détection iOS / Firefox par l'agent utilisateur : fragile, la garder minimale et ne s'en
    servir que pour choisir le texte de la consigne.
  - La date du dernier export marque l'**appui** sur « Exporter » : l'app ne sait pas si le
    fichier a été gardé ; c'est assumé.
  - Ajouter `undercover:protection` à la liste des clés de `docs/ARCHITECTURE.md` (`/architect`).
- Flux critique : non pour le bouton d'installation (aucune donnée) ; le rappel et « Exporter
  d'abord » réutilisent le flux critique « Sauvegarde exportée » de NF-005, sans en changer le
  format. Un e2e est demandé (Tests).
- Décision de l'utilisateur (2026-12-10) : voir Contexte.
- **Choix par défaut de l'agent, validés par l'utilisateur le 2026-12-11** (délégation du 2026-12-10) :
  1. **Emplacement du bouton** : accueil (sous les autres boutons) et écran « Sauvegarde » (ligne
     « App installée : non ») ; pas sur l'écran de fin (ne pas couper l'enchaînement des
     parties), pas dans les Réglages (F-022 reste indépendant).
  2. **Après un refus** de l'invite native : le bouton reste et ouvre la consigne du menu (le
     navigateur ne réémet pas l'invite) ; rien n'est masqué ni temporisé.
  3. **Rappel** : sur l'accueil seulement, dès **10 parties** datées après le dernier export (ou
     10 parties sans export) ; « Plus tard » reporte de 10 parties ; pas de « Ne plus me
     rappeler » (un rappel toutes les 10 parties reste léger), pas de critère en jours.
  4. **État de protection** : trois lignes factuelles sur l'écran « Sauvegarde » (dernier export,
     installée, stockage protégé), sans verdict « protégé / à risque » (règle difficile à rendre
     juste selon les navigateurs).
  5. **Effacer l'historique** : la confirmation propose « Exporter d'abord », la confirmation
     reste ouverte ensuite ; pas de seconde confirmation.
  6. **Stockage** : une clé `undercover:protection` à part, exclue de l'export.
  7. **Autres navigateurs** (Firefox desktop, Safari macOS…) : consigne générique « si votre
     navigateur le propose », plutôt qu'une feuille par navigateur.
