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
    domain/          Partie, Joueur, Rôle, Tour, Vote, Élimination ; répartition des rôles,
                     machine à états de la partie, conditions de victoire. Aléatoire injecté (port).
    application/     créerPartie, révélerMot, masquerMot, voter, deviner (Mr. White), abandonner
    infrastructure/  DepotPartieEnCours (localStorage)
  mots/              Contexte « Banque de mots »
    domain/          PaireDeMots, BanqueDeMots (tirage sans répétition récente) ; catégories,
                     niveaux et filtre des paires, source du tirage (F-016, F-017, ADR 004)
    application/     tirerPaire, ajouterPairePerso, supprimerPairePerso
    infrastructure/  banques intégrées FR et EN (JSON étiqueté catégorie + niveau, > 400 paires,
                     chargées en lazy selon la langue) + DepotPairesPerso
  historique/        Contexte « Historique »
    domain/          ResultatDePartie, ListeDeJoueursMemorisee, clé de joueur partagée (cleDeJoueur),
                     renommage / fusion d'un joueur (F-023, ADR 003)
    application/     enregistrerResultat, consulterHistorique, effacerHistorique, appliquerRenommage
    infrastructure/  DepotHistorique (localStorage)
  classement/        Contexte « Classement »
    domain/          Bareme de points, calcul des points d'un ResultatDePartie, Classement cumulé,
                     bilan de la soirée en cours (F-020 : découpage par pause de 6 h, faits marquants)
                     statistiques et titres d'un joueur (F-021 : statistiquesDe, titres)
    application/     (aucun : le classement est dérivé de l'historique, réinitialisé en
                     effaçant l'historique ; pas de stockage propre)
  sauvegarde/        Contexte « Sauvegarde » (NF-005) : export / import JSON de l'historique et
                     des paires perso, lecture validée par les gardes, fusion sans doublon ;
                     protection (F-024) : rappel de sauvegarde dû (domaine pur), dépôt
                     `undercover:protection` (date du dernier export, report du rappel)
  partage/           Noyau partagé minimal : identifiants, Horloge, Aleatoire (ports),
                     StockageCle-Valeur versionné (adaptateur localStorage commun),
                     StockagePersistant (NF-003), Installation (F-024 : `beforeinstallprompt`,
                     `appinstalled`, mode standalone, consigne selon l'agent utilisateur),
                     ThemeSysteme et Vibreur (F-022 : `prefers-color-scheme`, `navigator.vibrate`)
  ui/                Écrans React, pilotés par l'état de la machine ; composants ; i18n (useI18n)
  i18n/              Catalogues fr / en
  main.tsx           Composition : instancie les adaptateurs et les injecte (seul point de câblage) ;
                     pose les préférences d'affichage sur <html> avant le premier rendu (F-022)
```

Relations entre contextes : `partie` consomme une `PaireDeMots` fournie par `mots` (au lancement)
et publie un `ResultatDePartie` en fin de partie, que `historique` enregistre ; `classement` ne
lit que l'historique. Aucun contexte n'importe le `domain/` d'un autre, sauf les types de
contrat (`PaireDeMots`, `ResultatDePartie`) exposés par un `index.ts` public.

**Machine à états de la partie** (dans `partie/domain`) : `Preparation → Distribution(joueur i,
mot masqué|révélé) → Discussion → Vote → Elimination(rôle révélé) → [DevinetteMrWhite] →
TestVictoire → Discussion du tour suivant | Terminee(camp gagnant)` (diagramme détaillé : spec
F-001). Rôles spéciaux en option (F-007, ADR 002) : `Vote` attend le choix du Justicier
(`exAequo`), et `Elimination` du Vengeur passe par `Vengeance` avant `TestVictoire`. Option
« Revote entre les ex aequo » (F-019) : `Vote` porte les ex aequo du revote en cours (`revote`),
exclusif du choix du Justicier. Désigner puis révéler (F-015) : l'éliminé du vote (carte, revote,
tirage, Justicier) passe par `Designation` (rôle caché, « Révéler » ou « Annuler ») avant
`Elimination`, dont les effets n'arrivent qu'à la révélation. `Abandonner` est accepté dans tout état sauf `Terminee`. Les transitions sont des fonctions pures
`(etat, action) → etat` ; toute transition invalide est refusée et journalisée. L'interface affiche
l'écran correspondant à l'état courant : **pas de routeur, pas d'URL par écran**. Les écrans hors
partie (Accueil, Joueurs, Historique, Classement, Mes paires) sont une navigation locale simple
gérée par un état d'interface. Le bilan de soirée ouvert par raccourci (F-020) se superpose à la
fin ou à la préparation, masquée sans être démontée : « Retour à la partie » la retrouve intacte. La
fiche joueur (F-021, F-023) remplace l'écran Classement, qui garde l'onglet quitté pour « Retour ».

## Flux de données

1. **Accueil** : reprise automatique d'une partie en cours si `DepotPartieEnCours` en contient une.
2. **Préparation** : liste de joueurs (préremplie par la liste mémorisée), validation (bornes,
   noms uniques) ; `tirerPaire` (banque intégrée + paires perso) ; répartition des rôles via le
   port `Aleatoire`.
3. **Chaque action** de jeu → transition pure de la machine → nouvel état **persisté
   immédiatement** (écriture synchrone localStorage) → rendu de l'écran correspondant.
4. **Distribution** : révélation puis masquage par joueur (le mot n'est jamais rendu dans un état
   « masqué »).
5. **Vote → Désignation → Élimination** : désigné rôle caché (F-015), puis rôle révélé ; Mr. White
   éliminé passe par `DevinetteMrWhite`.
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
| Découpage en 4 contextes (Partie, Mots, Historique, Classement) | Monolithe `domain/` | DDD par défaut ; points demandés comme contexte distinct | Validée |
| Classement dérivé de l'historique, points jamais stockés | Compteurs ou points persistés dans le résultat | Une seule source de vérité ; barème modifiable sans migration | Validée |
| Validation du stockage par gardes TS manuelles | Zod, Valibot | Aucune dépendance ajoutée ; schémas peu nombreux | Validée |
| Banque intégrée FR > 200 paires en JSON + paires perso en localStorage | API distante, saisie libre seule | Hors ligne ; personnalisation demandée | Validée |
| Aléatoire et horloge injectés par ports | `Math.random`/`Date.now` directs | Tests déterministes (TDD) | Validée |
| React + Vite + TypeScript strict | Vue, Svelte | Module `stack-web-vite`, outillage de test prêt | Validée |
| `vite-plugin-pwa` (Workbox, `registerType: 'prompt'`) ; nouvelle version appliquée automatiquement, sur l'accueil seulement (port `MiseAJourApp`) | Service worker manuel ; invite « Mettre à jour » ; `autoUpdate` inconditionnel | Pré-cache ; jamais de rechargement en pleine partie, sans geste du joueur (F-005, décision utilisateur du 2026-12-03) | Validée |
| État d'interface via `useReducer` + contexte React, sans bibliothèque d'état | Redux, Zustand | La machine à états du domaine suffit ; pas de dépendance ajoutée | Validée |
| Hébergement Netlify, build et déploiement sur `git push` | Vercel, GitHub Pages | Choix utilisateur ; HTTPS ; deploy previews ; rollback en un clic | Validée |
| Déploiement Netlify lancé par GitHub Actions (`netlify-cli`) après les contrôles, pas par les builds Git de Netlify ; manuel (`npx netlify-cli`) tant que le dépôt n'existe pas | Builds Git de Netlify | Rien n'est publié sans lint, tests et e2e verts (NF-007, décision utilisateur du 2026-12-03 : manuel d'abord) | Validée |

## Conventions transverses

- **Identifiant d'une paire** : ses 2 mots normalisés (trim, minuscules, sans accents, espaces
  internes réduits), triés et joints par `|` - stable, identique pour la banque et les paires
  perso, deux paires de même id sont des doublons.
- **Journal** : port `Journal` (`partage/`), adaptateur console ; chaque erreur porte
  l'opération, l'objet (sans prénom), la cause chaînée et un identifiant de corrélation = id de
  la partie (hors partie : `app`).
- **Validation du stockage** : gardes TypeScript écrites à la main (pas de bibliothèque de
  schémas).
- **Horodatages** : ISO 8601 UTC. Clés : `undercover:partieEnCours`, `undercover:joueursMemorises`, `undercover:reglagesMemorises`,
  `undercover:historique`, `undercover:pairesRecentes`, `undercover:pairesPerso`,
  `undercover:preferences` (langue, thème `clair` / `sombre` / `systeme` ; depuis F-022
  `tailleTexte?`, `animations?`, `vibrations?`, absents ou inconnus = défauts, sans montée de
  `schemaVersion` ; hors du fichier de sauvegarde), `undercover:protection` (F-024 : `dernierExport?`,
  `rappelReporteLe?`, ISO 8601 ; hors du fichier de sauvegarde), `undercover:corrompu:<clé>:<ISO>`.
- **Réglages mémorisés** (`undercover:reglagesMemorises`, réglages de la dernière partie lancée,
  repris par la préparation et « Rejouer ») : répartition, rôles spéciaux, `cumulRolesSpeciaux?`
  (F-012), et depuis F-016 / F-017 (ADR 004) `seulementMesPaires?` (booléen), `categories?`
  (identifiants cochés ; absent = toutes) et `niveau?` (absent = tous). Champs facultatifs, lecture
  tolérante sans montée de `schemaVersion` ; identifiants inconnus ignorés par `mots`.
- **Points** : jamais stockés ; le classement et l'écran de fin les calculent depuis le résultat.

## Contraintes non-fonctionnelles

- **Hors ligne total** après la première visite : tout l'app shell et la banque de mots sont
  pré-cachés ; aucune requête réseau en jeu.
- **Confidentialité du passage de téléphone** : le mot d'un joueur n'existe dans le DOM que dans
  l'état « révélé » de ce joueur.
- **Robustesse** : fermeture ou rechargement à tout moment → reprise à l'état exact.
- **Mobile d'abord** : portrait 360×640 minimum, cibles tactiles ≥ 44 px, WCAG 2.2 AA.
- **Données personnelles** : prénoms des joueurs uniquement, jamais transmis hors de l'appareil.

## Intégrations externes

Aucune à l'exécution. Netlify sert les fichiers statiques (`dist/`) ; en-têtes de cache du
service worker (`sw.js` non mis en cache) dans `netlify.toml`.

## Risques et dettes connues

- **Effacement du stockage** par le navigateur (stockage non persistant, iOS après inactivité) :
  historique et classement perdus. Mitigations : `navigator.storage.persist()` après la première
  partie enregistrée (NF-003) ; export / import JSON depuis l'écran « Sauvegarde » (NF-005) ;
  bouton « Installer l'app » (l'app installée échappe à l'effacement d'iOS), rappel d'export après
  10 parties, « Exporter d'abord » avant d'effacer l'historique, état de protection (F-024).
- **Quota localStorage** (~5 Mo) : historique borné (voir décisions reportées).
- **Mise à jour du service worker en pleine partie** : jamais appliquée automatiquement.

## Décisions reportées

| Sujet | Condition pour y revenir |
|---|---|
| Barème de points du classement (par rôle, par survie, par victoire) | `/product-spec` de la feature Classement |
| Table de répartition des rôles selon le nombre de joueurs, réglable ou non | `/product-spec` de la feature Partie |
| Égalité au vote, règle exacte de la devinette de Mr. White | `/product-spec` de la feature Partie |
| Taille maximale de l'historique (proposition : 200 parties, les plus anciennes supprimées) | Spec Historique |
| Catégories de mots | Tranchée le 2026-12-10 : [ADR 004](adr/004-categories-niveaux-paires.md) (F-016, F-017), livrée le 2026-12-11 |
