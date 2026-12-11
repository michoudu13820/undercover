# Architecture - Undercover

## Vue d'ensemble

Undercover est une PWA de jeu de société en groupe, jouée sur **un seul téléphone passé de main en
main**. On saisit la liste des joueurs, l'application attribue à chacun un rôle et un mot secret
(Civils : mot commun ; Undercover : mot proche ; Mr. White : aucun mot), chaque joueur découvre son
mot en privé, puis le groupe vote pour éliminer une personne, tour après tour, jusqu'à la victoire
d'un camp. Les points gagnés sont cumulés par joueur d'une partie à l'autre. **Aucun back-end** :
tout s'exécute dans le navigateur, hors ligne une fois installée ; parties, historique, classement,
liste de joueurs et paires de mots personnelles restent dans le stockage local de l'appareil.
Échelle : usage personnel, un appareil, quelques dizaines de parties.

## Composants et couches

Découpage par contexte métier (vocabulaire : `docs/CONTEXT.md`), chacun en trois couches :
`domain/` (pur TypeScript, ni React, ni navigateur, ni aléatoire global), `application/` (cas
d'usage, dépend des ports du domaine), `infrastructure/` (adaptateurs navigateur).

```
src/
  partie/            Contexte « Partie » (cœur)
    domain/          Partie et sa machine à états (transition pure), Joueur, Rôle, cartes et
                     attribution, rôles spéciaux, répartition des rôles, règles (premier à parler,
                     victoire), devinette, nom de joueur ; état de préparation (réducteur pur, non
                     persisté) ; résultat publié et « Rejouer ». Aléatoire injecté (port).
    application/     creerPartie (lancer), appliquerAction / reprendrePartie / abandonner,
                     enregistrerFin
    infrastructure/  DepotPartieEnCours (localStorage)
  mots/              Contexte « Banque de mots »
    domain/          PaireDeMots, tirage sans répétition récente (banqueDeMots) ; paires perso
                     (ajout, retrait, fusion des candidates) ; catégories, niveaux et filtre des
                     paires, source du tirage (F-016, F-017, ADR 004)
    application/     tirerPaire, creerChargeurCandidates (banque + paires perso, ou paires perso
                     seules)
    infrastructure/  banques intégrées FR (454 paires) et EN (436), JSON étiqueté catégorie +
                     niveau, chargées à la demande selon la langue ; DepotPairesPerso,
                     DepotPairesRecentes
  historique/        Contexte « Historique »
    domain/          ResultatDePartie (200 au plus), ListeDeJoueursMemorisee, ReglagesMemorises,
                     clé de joueur partagée (cleDeJoueur), renommage / fusion d'un joueur (F-023,
                     ADR 003)
    application/     enregistrerResultat, effacerHistorique, appliquerRenommage
    infrastructure/  DepotHistorique, DepotJoueursMemorises (liste et réglages mémorisés)
  classement/        Contexte « Classement »
    domain/          Barème de points, calcul des points d'un ResultatDePartie, Classement cumulé ;
                     bilan de la soirée en cours (F-020 : découpage par pause de 6 h, faits
                     marquants) ; statistiques et titres d'un joueur (F-021 : statistiquesDe, titres)
    application/     (aucun : le classement est dérivé de l'historique, réinitialisé en
                     effaçant l'historique ; pas de stockage propre)
  sauvegarde/        Contexte « Sauvegarde » (NF-005) : export / import JSON de l'historique et
                     des paires perso, lecture validée par les gardes, fusion sans doublon ;
                     protection (F-024) : rappel de sauvegarde dû (domaine pur), dépôt
                     `undercover:protection` (date du dernier export, report du rappel)
  partage/           Noyau partagé minimal, ports et adaptateurs navigateur : Horloge, Aleatoire,
                     Journal, StockageCleValeur versionné (adaptateur localStorage commun),
                     StockagePersistant (NF-003), MiseAJourApp (F-005), Installation (F-024 :
                     `beforeinstallprompt`, `appinstalled`, mode standalone, consigne selon
                     l'agent utilisateur), ThemeSysteme et Vibreur (F-022 :
                     `prefers-color-scheme`, `navigator.vibrate`)
  ui/                Écrans React (`ecrans/`), composants (`composants/`), préférences d'affichage
                     (`undercover:preferences`, appliquées sur <html>), vibrations, téléchargement
  i18n/              Catalogues fr / en, I18nProvider et useI18n
  main.tsx           Composition : instancie les adaptateurs et les injecte (seul point de câblage) ;
                     pose les préférences d'affichage sur <html> avant le premier rendu (F-022)
```

La pureté de `domain/` (ni React, ni API du navigateur, ni aléatoire ou horloge globaux, ni le
`domain/` d'un autre contexte) est vérifiée par `scripts/validate_couches_convention.sh`.

Relations entre contextes : `partie` consomme une `PaireDeMots` fournie par `mots` (au lancement)
et publie un `ResultatDePartie` en fin de partie, que `historique` enregistre ; `partie` et
`classement` partagent la clé de joueur de `historique` (ADR 003) ; `classement` ne lit que
l'historique ; `sauvegarde` lit et écrit l'historique et les paires perso. Un contexte n'en importe
un autre que par son `index.ts` public, jamais son `domain/`, `application/` ou `infrastructure/`.

**Machine à états de la partie** (dans `partie/domain`, états persistés) : `Distribution(joueur
courant, carte choisie, retournée ou non) → Discussion(premier à parler) → Vote →
Designation(rôle caché) → Elimination(rôle révélé) → [Devinette de Mr. White] → test de victoire
→ Discussion du tour suivant | Terminee(camp gagnant)` (diagramme détaillé : spec F-001). La
préparation précède la machine : état d'interface non persisté, réduit par
`partie/domain/preparation`. Le test de victoire n'est pas un état : il se calcule en sortant de
l'élimination. Rôles spéciaux en option (F-007, ADR 002) : `Vote` attend le choix du Justicier
(`exAequo`), et `Elimination` du Vengeur passe par `Vengeance` avant le test de victoire. Option
« Revote entre les ex aequo » (F-019) : `Vote` porte les ex aequo du revote en cours (`revote`),
exclusif du choix du Justicier. Désigner puis révéler (F-015) : l'éliminé du vote (carte, revote,
tirage, Justicier) passe par `Designation` (rôle caché, « Révéler » ou « Annuler ») avant
`Elimination`, dont les effets n'arrivent qu'à la révélation ; la cible du Vengeur est éliminée
directement (`eliminer`). L'abandon est possible dans tout état sauf `Terminee`. Les transitions
sont des fonctions pures `(partie, action) → partie` ; toute transition invalide est refusée et
journalisée. L'interface affiche l'écran correspondant à l'état courant : **pas de routeur, pas
d'URL par écran**. Les écrans hors partie (Accueil, Règles, Préparation, Historique, Classement,
Mes paires, Sauvegarde, Réglages, Fin) sont une navigation locale simple gérée par un état
d'interface. Le bilan de soirée ouvert par raccourci (F-020) se superpose à la fin ou à la
préparation, masquée sans être démontée : « Retour à la partie » la retrouve intacte. La fiche
joueur (F-021, F-023) remplace l'écran Classement, qui garde l'onglet quitté pour « Retour ».

## Flux de données

1. **Accueil** : reprise automatique d'une partie en cours si `DepotPartieEnCours` en contient une.
2. **Préparation** : liste de joueurs (préremplie par la liste mémorisée), validation (bornes,
   noms uniques), répartition et options reprises des réglages mémorisés ; au lancement,
   `creerPartie` : `tirerPaire` (banque intégrée de la langue active + paires perso, filtrées par
   la section « Mots », F-016 / F-017), cartes mélangées et ordre de distribution tirés via le port
   `Aleatoire`.
3. **Chaque action** de jeu → transition pure de la machine → nouvel état **persisté
   immédiatement** (écriture synchrone localStorage) → rendu de l'écran correspondant.
4. **Distribution** : chaque joueur, dans l'ordre tiré (F-010), choisit une carte face cachée, la
   retourne puis la recache (le mot n'est jamais rendu carte cachée).
5. **Vote → Désignation → Élimination** : désigné rôle caché (F-015), puis rôle révélé ; Mr. White
   éliminé passe par la devinette.
6. **Fin** : `ResultatDePartie` (date ISO, joueurs avec rôle et tour d'élimination, paire, camp
   gagnant, éliminations, Mr. White gagnant éventuel - **sans points**) → `enregistrerResultat` →
   partie en cours effacée → points calculés à l'affichage par le barème pur de `classement`
   (écran de fin, classement).

## Décisions techniques

| Décision | Alternatives considérées | Raison du choix | Statut |
|---|---|---|---|
| Aucun back-end, persistance localStorage | IndexedDB, back-end léger | Demandé ; volume faible ; API synchrone : sauvegarde garantie avant tout rendu | Validée |
| Toute donnée stockée sous une clé préfixée `undercover:` avec `schemaVersion` et migrations | Données brutes non versionnées | Une mise à jour de l'app ne doit jamais casser une partie ou un historique existant | Validée |
| Lecture tolérante : donnée illisible → mise de côté (`undercover:corrompu:*`), erreur journalisée, app utilisable | Plantage, effacement silencieux | Ne jamais bloquer le jeu ni perdre de données sans trace | Validée |
| Machine à états pure pour la partie, sans routeur | React Router | Bouton retour et rechargement sans risque, reprise de partie, règles testables | Validée |
| Découpage en contextes (Partie, Mots, Historique, Classement ; Sauvegarde ajouté par NF-005) | Monolithe `domain/` | DDD par défaut ; points demandés comme contexte distinct | Validée |
| Classement dérivé de l'historique, points jamais stockés | Compteurs ou points persistés dans le résultat | Une seule source de vérité ; barème modifiable sans migration | Validée |
| Validation du stockage par gardes TS manuelles | Zod, Valibot | Aucune dépendance ajoutée ; schémas peu nombreux | Validée |
| Banques intégrées FR et EN en JSON (plus de 200 paires chacune ; FR 454 et EN 436 depuis F-016) + paires perso en localStorage | API distante, saisie libre seule | Hors ligne ; personnalisation demandée | Validée |
| Aléatoire et horloge injectés par ports | `Math.random`/`Date.now` directs | Tests déterministes (TDD) | Validée |
| React + Vite + TypeScript strict | Vue, Svelte | Module `stack-web-vite`, outillage de test prêt | Validée |
| `vite-plugin-pwa` (Workbox, `registerType: 'prompt'`) ; nouvelle version appliquée automatiquement, sur l'accueil seulement (port `MiseAJourApp`) | Service worker manuel ; invite « Mettre à jour » ; `autoUpdate` inconditionnel | Pré-cache ; jamais de rechargement en pleine partie, sans geste du joueur (F-005, décision utilisateur du 2026-12-03) | Validée |
| État d'interface en état React local (`useState` de l'écran courant, `useReducer` de la préparation) et contextes React (i18n, retour système), sans bibliothèque d'état | Redux, Zustand | La machine à états du domaine suffit ; pas de dépendance ajoutée | Validée |
| Polices d'ambiance (F-026 : Black Ops One, Stardos Stencil, SIL OFL 1.1) auto-hébergées en WOFF2 sous-ensemble latin dans `src/assets/fonts/` (licence `OFL.txt` à côté), pré-cachées (`woff2` dans `globPatterns`), `font-display: swap` et repli `--font-sans` ; texte courant en police système | Google Fonts en ligne ; paquets `@fontsource/*` ; fichiers sous `public/` | Hors ligne et vie privée (aucune requête tierce, CSP `font-src 'self'` inchangée) ; aucune dépendance nouvelle ; nom par empreinte et cache `immutable` de Vite | Validée (F-026, 2026-12-11) |
| Hébergement Netlify | Vercel, GitHub Pages | Choix utilisateur ; HTTPS ; deploy previews ; rollback en un clic | Validée |
| Déploiement Netlify lancé par GitHub Actions (`netlify-cli`) après les contrôles, pas par les builds Git de Netlify : preview `pr-<n>` par PR, production par push sur `main`, soumise depuis le 2026-12-04 à l'approbation de l'environnement GitHub `production` ; secours manuel `npx netlify-cli` | Builds Git de Netlify | Rien n'est publié sans lint, tests et e2e verts (NF-007) ; crédits Netlify économisés | Validée |
| Hook git `pre-push` (`.githooks/pre-push`, posé par `npm install` via `prepare`) qui rejoue les contrôles de la CI (`scripts/verifier_avant_push.sh`, aussi `npm run verifier`) | Contrôles en CI seulement | Demande utilisateur du 2026-12-10 : ne jamais pousser vers une CI rouge ; une suppression de branche distante ne vérifie rien | Validée |

## Conventions transverses

- **Identifiant d'une paire** : ses 2 mots normalisés (trim, minuscules, sans accents, espaces
  internes réduits), triés et joints par `|` - stable, identique pour la banque et les paires
  perso, deux paires de même id sont des doublons.
- **Journal** : port `Journal` (`partage/`), adaptateur console ; chaque erreur porte
  l'opération, l'objet (sans prénom), la cause chaînée et un identifiant de corrélation = id de
  la partie (hors partie : `app`).
- **Validation du stockage** : gardes TypeScript écrites à la main (pas de bibliothèque de
  schémas).
- **Horodatages** : ISO 8601 UTC.
- **Clés de stockage** : `undercover:partieEnCours`, `undercover:joueursMemorises`,
  `undercover:reglagesMemorises`, `undercover:historique` (200 parties au plus),
  `undercover:pairesRecentes` (50 identifiants), `undercover:pairesPerso` (500 au plus),
  `undercover:preferences` (langue, thème `clair` / `sombre` / `systeme` ; depuis F-022
  `tailleTexte?`, `animations?`, `vibrations?`, absents ou inconnus = défauts, sans montée de
  `schemaVersion` ; hors du fichier de sauvegarde), `undercover:protection` (F-024 : `dernierExport?`,
  `rappelReporteLe?`, ISO 8601 ; hors du fichier de sauvegarde), `undercover:corrompu:<clé>:<ISO>`.
- **Réglages mémorisés** (`undercover:reglagesMemorises`, réglages de la dernière partie lancée,
  repris par la préparation et « Rejouer ») : répartition, rôles spéciaux, `cumulRolesSpeciaux?`
  (F-012), et depuis F-016 / F-017 (ADR 004) `seulementMesPaires?` (booléen), `categories?`
  (identifiants cochés ; absent = toutes) et `niveau?` (absent = tous), et depuis F-019
  `revoteExAequo?`. Champs facultatifs, lecture tolérante sans montée de `schemaVersion` ;
  identifiants inconnus ignorés par `mots`. Seule la partie en cours porte ses options
  (`cumulRolesSpeciaux?`, `revoteExAequo?`, `ordreDistribution?`) ; le `ResultatDePartie` n'en
  garde que les rôles spéciaux et le cumul.
- **Clé de joueur** : même joueur d'une partie à l'autre = même nom sans casse ni accents ;
  une seule implémentation, `cleDeJoueur` (`historique`), reprise par la partie (noms uniques) et
  le classement (ADR 003). Renommer ou fusionner réécrit l'historique en une écriture, jamais
  d'alias stocké.
- **Points** : jamais stockés ; le classement et l'écran de fin les calculent depuis le résultat.

## Contraintes non-fonctionnelles

- **Hors ligne total** après la première visite : tout l'app shell et les banques de mots FR et
  EN sont pré-cachés ; aucune requête réseau en jeu.
- **Confidentialité du passage de téléphone** : le mot d'un joueur n'existe dans le DOM que tant
  que sa carte est retournée (distribution, ou sa tuile au tour de parole après confirmation) ;
  une carte retournée se recache quand la page passe en arrière-plan et n'est jamais enregistrée
  retournée.
- **Robustesse** : fermeture ou rechargement à tout moment → reprise à l'état exact.
- **Mobile d'abord** : portrait 360×640 minimum, cibles tactiles ≥ 44 px, WCAG 2.2 AA.
- **Données personnelles** : prénoms des joueurs uniquement, jamais transmis hors de l'appareil.

## Intégrations externes

Aucune à l'exécution. Netlify sert les fichiers statiques (`dist/`) ; en-têtes de sécurité (CSP
`default-src 'self'`, SEC-001) et de cache (`sw.js` et manifest non mis en cache, `/assets/*`
immuables) dans `netlify.toml`.

## Risques et dettes connues

- **Effacement du stockage** par le navigateur (stockage non persistant, iOS après inactivité) :
  historique et classement perdus. Mitigations : `navigator.storage.persist()` après la première
  partie enregistrée (NF-003) ; export / import JSON depuis l'écran « Sauvegarde » (NF-005) ;
  bouton « Installer l'app » (l'app installée échappe à l'effacement d'iOS), rappel d'export après
  10 parties, « Exporter d'abord » avant d'effacer l'historique, état de protection (F-024).
- **Quota localStorage** (~5 Mo) : historique borné à 200 parties (les plus anciennes supprimées),
  paires perso à 500 ; écriture refusée signalée (réessayer ou continuer sans enregistrer).
- **Mise à jour du service worker en pleine partie** : jamais appliquée automatiquement.

## Décisions reportées

Aucune décision reportée ouverte au 2026-12-11. Les sujets reportés à la conception ont tous été
tranchés ; ils restent listés pour retrouver leur décision.

| Sujet | Décision |
|---|---|
| Barème de points du classement (par rôle, par survie, par victoire) | Tranchée le 2026-12-02 : [ADR 001](adr/001-regles-du-jeu.md), spec F-001 Req-9 ; livrée (F-001, F-004) |
| Table de répartition des rôles selon le nombre de joueurs, réglable ou non | Tranchée le 2026-12-02 : [ADR 001](adr/001-regles-du-jeu.md) ; assouplie le 2026-12-07 (F-008) |
| Égalité au vote, règle exacte de la devinette de Mr. White | Tranchée le 2026-12-02 : [ADR 001](adr/001-regles-du-jeu.md) ; Justicier ([ADR 002](adr/002-roles-speciaux.md)), revote en option (F-019) et désigner puis révéler (F-015) en amendements du 2026-12-10, livrés le 2026-12-11 |
| Taille maximale de l'historique | Tranchée le 2026-12-02 : 200 parties, les plus anciennes supprimées ([ADR 001](adr/001-regles-du-jeu.md)) |
| Même joueur sous deux noms (alias ou réécriture de l'historique) | Tranchée le 2026-12-10 : réécriture, [ADR 003](adr/003-renommer-fusionner-joueur.md) (F-023), livrée le 2026-12-11 |
| Catégories de mots | Tranchée le 2026-12-10 : [ADR 004](adr/004-categories-niveaux-paires.md) (F-016, F-017), livrée le 2026-12-11 |
