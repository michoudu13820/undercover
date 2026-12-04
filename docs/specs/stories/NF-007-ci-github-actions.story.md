# NF-007 - CI GitHub Actions et déploiement Netlify depuis le dépôt

## Contexte
Le premier déploiement de production a été fait à la main depuis le poste (`npx netlify-cli deploy
--prod`, décision utilisateur du 2026-12-03) : aucun dépôt distant, aucune CI. Chaque déploiement
dépend donc d'un poste, sans contrôle automatique avant la mise en ligne.

## Story
En tant que mainteneur, je veux qu'un push sur `main` du dépôt GitHub lance les contrôles (lint,
tests, build, e2e) puis déploie sur Netlify seulement s'ils passent, afin de ne plus déployer à la
main ni mettre en ligne une version cassée.

## Critères d'acceptation

Given un dépôt GitHub contenant le projet, relié au site Netlify existant
When  une pull request est ouverte ou mise à jour
Then  GitHub Actions lance `npm ci`, `npm run lint`, `npx tsc -b`, `npx vitest run --coverage`,
      `npm run build` et `npx playwright test` (Chromium, WebKit, projet « pwa »), et la PR affiche
      un deploy preview Netlify

When  un commit arrive sur `main` et tous les contrôles passent
Then  Netlify déploie en production, puis `scripts/smoke_post_deploiement.sh` vérifie le site déployé

Given un contrôle en échec
Then  rien n'est déployé en production et l'échec est visible sur le commit

And   les actions GitHub sont épinglées par empreinte (SHA), aucun secret n'apparaît dans les journaux,
      `npm audit --audit-level=high` est sans constat (TM-20)

## Notes
- Pipeline écrit le 2026-12-04 : `.github/workflows/ci.yml`. Job `controles` (lint, tsc,
  couverture, conventions, `npm audit --audit-level=high`, build, Playwright Chromium + WebKit +
  « pwa ») ; jobs `preview` (PR, alias `pr-<n>`) et `production` (push sur `main`, environnement
  GitHub `production`), qui déploient par `netlify-cli` (version épinglée) **après** `controles`,
  puis lancent le smoke.
- Choix : le déploiement part de GitHub Actions (pas des builds Git de Netlify), pour que rien ne
  soit publié sans contrôles verts. Le site Netlify n'a donc pas à être relié au dépôt ; s'il l'est,
  couper ses builds automatiques (Site configuration → Build & deploy → « Stop builds »).
- Prérequis utilisateur : créer le dépôt GitHub et y pousser `main` ; ajouter les secrets
  `NETLIFY_AUTH_TOKEN` (User settings → Applications → Personal access tokens) et
  `NETLIFY_SITE_ID` (Site configuration → Site details → Site ID).
- Outils du projet : `/ci-init` (pipeline), `/deploy-audit` (chaîne de déploiement).
- Smoke : définir `SMOKE_URL` (URL du site) et `SMOKE_LECTURE` (ex. `/ /manifest.webmanifest`) ;
  pas de route `/health` (site statique) : `SMOKE_SANTE=/`.

## Definition of Done
- [x] Pipeline écrit et vert sur une PR, puis sur `main`
- [x] Déploiement de production déclenché par `main` uniquement, après les contrôles
- [x] Smoke après déploiement vert ; `AGENTS.md` (« Déploiement ») et `docs/backlog.md` à jour

## Statut
✅ Done (2026-12-04) - dépôt https://github.com/michoudu13820/undercover. Échec visible prouvé
par le premier run (conventions rouges, aucun déploiement) ; run 47352046682 vert sur `main` :
contrôles, déploiement de production, smoke.
