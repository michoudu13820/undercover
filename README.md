# Undercover

Jeu de déduction sociale pour les soirées, sur **un seul téléphone qui passe de main en main**.
Chaque joueur découvre un mot secret : les Civils ont tous le même, les Undercover un mot proche,
et Mr. White n'en a aucun. On décrit son mot à tour de rôle, on vote, on élimine, jusqu'à ce qu'un
camp gagne.

Application web installable (PWA), **sans serveur ni compte** : tout reste sur l'appareil
(stockage local du navigateur) et le jeu fonctionne hors ligne.

En ligne : https://undercover-telephone.netlify.app

## Fonctionnalités

- Partie complète : préparation des joueurs, répartition des rôles (conseillée, modifiable),
  distribution secrète carte par carte, tours de parole, vote, élimination, victoire.
- Vote : la personne désignée peut être annulée avant la révélation de son rôle ; en cas
  d'égalité, tirage au sort ou revote entre les ex aequo (option au lancement).
- Rôles spéciaux facultatifs : Fantôme, Justicier, Vengeur, Cupidon, cumulables sur option.
- Mots : banque intégrée (454 paires en français, 436 en anglais) filtrable par catégorie et par
  niveau, paires perso, option « Seulement mes paires ».
- Historique des parties, classement (« Ce soir » et « Depuis toujours »), bilan de soirée, fiche
  joueur avec statistiques et titres, renommage ou fusion d'un joueur.
- Réglages : langue (FR / EN), thème clair / sombre / système, taille du texte, animations
  réduites, vibrations.
- Sauvegarde : export / import JSON, rappel d'export, bouton « Installer l'app ».
- Version en service affichée en bas de l'accueil et dans Réglages → « À propos », avec un lien
  vers le journal des versions.
- Accessibilité visée : WCAG 2.2 AA (navigation clavier, lecteurs d'écran, couleurs forcées).

## Lancer l'application

**Il n'y a pas de back-end** : ni serveur applicatif, ni base de données, ni API. Undercover est
uniquement un front-end (site statique). « Lancer le back » ne s'applique donc pas : il suffit de
lancer le front.

Prérequis : Node.js LTS et npm.

```sh
npm install        # une seule fois
npm run dev        # serveur de développement Vite
```

Accès :

| Mode | Commande | Adresse |
|---|---|---|
| Développement (rechargement à chaud) | `npm run dev` | http://localhost:5173 |
| Développement, depuis un téléphone du même Wi-Fi | `npm run dev -- --host` | `http://<IP-du-PC>:5173` (IP donnée par `ipconfig` / `ip a`) |
| Build de production en local (PWA, hors ligne) | `npm run build` puis `npx vite preview` | http://localhost:4173 |
| Production | - | https://undercover-telephone.netlify.app |

Le port 5173 est celui par défaut de Vite : si un autre projet l'occupe déjà, Vite en prend un
autre et l'affiche au démarrage (`Local: http://localhost:…`). Le mode hors ligne, l'installation et
la notification de mise à jour ne fonctionnent qu'avec le build (`vite preview`) ou en production,
pas en `npm run dev`. L'invite d'installation native exige HTTPS ou `localhost`.

## Fonctionnement technique

- **Application monopage React + TypeScript**, construite par Vite en fichiers statiques
  (`dist/`). Aucun appel réseau pendant le jeu : seuls les fichiers de l'app sont téléchargés.
- **Domaine métier pur** (`src/<contexte>/domain/`) : règles du jeu, tirage des mots, classement,
  sans React ni API du navigateur. La partie est une **machine à états** (distribution, discussion,
  vote, désignation, élimination, fin) pilotée par des actions ; l'interface ne fait qu'afficher
  l'état et envoyer des actions.
- **Ports et adaptateurs** : stockage, horloge, hasard, journal, installation, vibrations sont des
  interfaces (`src/partage/`) avec un adaptateur navigateur et un adaptateur de test.
- **Stockage local** (`localStorage`, clés `undercover:*`, versionnées) : partie en cours (reprise
  après fermeture), historique (200 dernières parties), joueurs et réglages mémorisés, paires perso,
  paires récentes, préférences, protection. Rien ne quitte l'appareil, sauf l'export JSON fait par
  l'utilisateur.
- **PWA** (`vite-plugin-pwa`, Workbox) : manifeste, icônes, service worker qui pré-cache l'app et
  les banques de mots ; une nouvelle version s'applique depuis l'accueil.
- **i18n** : catalogues `src/i18n/fr.json` et `en.json` (mêmes clés, vérifiées par un test).
- **Polices** (F-026) : servies par l'app elle-même (`src/assets/fonts/`), pré-cachées, aucune
  requête vers Google ; texte courant en police système, repli système si une police manque.
- Détails : `docs/ARCHITECTURE.md`.

## Crédits

- **Black Ops One** (titres, mot secret, rôle révélé) : Copyright 2022 The Black-Ops Project
  Authors (dessin de James Grieshaber et Eben Sorkin), SIL Open Font License 1.1 -
  `src/assets/fonts/black-ops-one/OFL.txt`.
- **Stardos Stencil** (tampons) : Copyright (c) 2011 Vernon Adams, SIL Open Font License 1.1 -
  `src/assets/fonts/stardos-stencil/OFL.txt`.
- Fichiers WOFF2 sous-ensemble latin de [Google Fonts](https://fonts.google.com), redistribués
  sans modification avec leur licence.

## Développer

| But | Commande |
|---|---|
| Installer (pose aussi le hook git `pre-push`) | `npm install` |
| Lint | `npm run lint` |
| Tests unitaires (Vitest) | `npx vitest run` |
| Couverture | `npx vitest run --coverage --coverage.reporter=lcov` |
| Tests e2e (Playwright) | `npx playwright test` |
| Tous les contrôles de la CI, en local | `npm run verifier` |

Les tests e2e démarrent leurs propres serveurs sur les ports 5173 et 4173. Si un autre projet les
occupe déjà, choisir d'autres ports : `E2E_PORT=5183 E2E_PORT_PRODUCTION=4183 npx playwright test`.

Avant chaque `git push`, le hook `.githooks/pre-push` rejoue les contrôles de la CI (lint,
conventions, typage, tests et couverture, audit des dépendances, build, e2e si le code change) et
refuse le push en cas d'échec.

## Versions

- **Où voir la version** : en bas de l'accueil et dans Réglages → « À propos », sous la forme
  « Version 1.6.0 (231c45f) » : numéro de `package.json` et commit court du build, figés au build
  par `vite.config.ts` (sans commit hors d'un dépôt git). Une app installée garde l'ancienne
  version tant que la mise à jour n'est pas appliquée sur l'accueil.
- **Ce que contient chaque version** : `CHANGELOG.md` (format Keep a Changelog, semver), lien
  « Journal des versions » dans l'app.
- **Publier une version** : chaque changement visible ajoute sa ligne sous `## [Non publié]` ;
  avant une livraison sur `main`, renommer `[Non publié]` en `## [X.Y.Z] - AAAA-MM-JJ`, rouvrir un
  `## [Non publié]` vide au-dessus et passer `version` de `package.json` au même `X.Y.Z`
  (`npm version X.Y.Z --no-git-tag-version`), dans le commit livré. Nouveauté → mineure,
  corrections seules → correctif, données incompatibles → majeure. Un test
  (`src/test/journalDesVersions.test.ts`) bloque la CI si le journal et `package.json` divergent.

## Déploiement

**Production** : https://undercover-telephone.netlify.app, hébergée sur **Netlify** (site
`undercover-telephone`, fichiers statiques de `dist/`, en-têtes de sécurité et cache dans
`netlify.toml`). Code source : https://github.com/michoudu13820/undercover.

GitHub Actions (`.github/workflows/ci.yml`) lance les contrôles à chaque pull request et à chaque
push sur `main`. Une pull request publie un aperçu Netlify ; un push sur `main` prépare le
déploiement de production, qui n'est publié qu'après approbation manuelle dans GitHub Actions
(« Review deployments »). Retour arrière : Netlify, Deploys, déploiement précédent, « Publish
deploy ».

## Organisation du code

- `src/<contexte>/{domain,application,infrastructure}/` : contextes métier `partie`, `mots`,
  `historique`, `classement`, `sauvegarde` (domaine pur, sans React ni API du navigateur).
- `src/partage/` : ports communs (stockage, horloge, journal…).
- `src/ui/` : écrans React ; `src/i18n/` : textes FR / EN ; `src/styles/` : styles et tokens.
- `e2e/` : tests Playwright ; `scripts/` : contrôles de conventions et vérification avant push.

## Documentation

- `docs/ARCHITECTURE.md` : architecture et décisions techniques ; `docs/adr/` : décisions.
- `docs/CONTEXT.md` : glossaire et règles du jeu.
- `docs/specs/` : spécifications fonctionnelles (index : `docs/specs/README.md`).
- `docs/backlog.md`, `docs/done.md` : à faire et livré ; `docs/audits/` : rapports d'audit.
