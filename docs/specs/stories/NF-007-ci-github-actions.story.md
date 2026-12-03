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
- Prérequis utilisateur : créer le dépôt GitHub et relier le site Netlify au dépôt (« Import an
  existing project ») ; `netlify.toml` porte déjà la commande de build et le dossier publié.
- Outils du projet : `/ci-init` (pipeline), `/deploy-audit` (chaîne de déploiement).
- Smoke : définir `SMOKE_URL` (URL du site) et `SMOKE_LECTURE` (ex. `/ /manifest.webmanifest`) ;
  pas de route `/health` (site statique) : `SMOKE_SANTE=/`.

## Definition of Done
- [ ] Pipeline écrit et vert sur une PR, puis sur `main`
- [ ] Déploiement de production déclenché par `main` uniquement, après les contrôles
- [ ] Smoke après déploiement vert ; `AGENTS.md` (« Déploiement ») et `docs/backlog.md` à jour

## Statut
🔵 À faire
