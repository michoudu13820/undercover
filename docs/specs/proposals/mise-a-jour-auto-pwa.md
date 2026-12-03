# Spec - Mise à jour automatique de l'application installée

**Statut** : Livrée le 2026-12-03 - spec `docs/specs/details/TECHNIQUE/NF-002-pwa-hors-ligne-mise-a-jour.spec.md` (Req-3) ; appliquée sur l'accueil seulement (préparation et fin exclues : saisie ou points perdus au rechargement)
**Priorité** : Haute
**Dépendances** : NF-002 (service worker et pré-cache), SEC-001 (`sw.js` servi en `Cache-Control: no-cache`)

## Problème
Une fois l'application installée sur le téléphone, une nouvelle version publiée ne doit pas
obliger le joueur à supprimer l'application puis à la réinstaller pour en profiter. Aujourd'hui
rien ne garantit que l'app installée se mette à jour d'elle-même : le joueur peut rester bloqué sur
une ancienne version (ou une version cassée) gardée en cache.

## Solution cible
L'application détecte une nouvelle version, la télécharge en arrière-plan et l'applique toute
seule au premier moment sûr (hors partie), sans action du joueur et sans réinstallation.

## Architecture
- `vite-plugin-pwa` (Workbox) : le nouveau service worker s'installe en arrière-plan
  (`skipWaiting` / `clientsClaim` pilotés par l'app, pas inconditionnels).
- Point de tension avec la décision actée dans `docs/ARCHITECTURE.md` (`registerType: 'prompt'`,
  invite « Mettre à jour ») et TM-18 (« jamais de rechargement en pleine partie ») : la demande
  remplace l'invite manuelle par une application automatique **gardée** - à faire arbitrer par
  `/architect` (mise à jour de la décision) au moment de `/product-spec`.
- Garde : la mise à jour n'est appliquée que si aucune partie n'est en cours
  (`DepotPartieEnCours` vide) - accueil, préparation, ou à l'ouverture suivante ; une partie en
  cours la diffère jusqu'à la fin ou à l'abandon.

## Prérequis
- NF-002 livré (service worker, manifest, pré-cache).
- SEC-001 : `sw.js` jamais mis en cache HTTP, sinon le navigateur ne voit pas la nouvelle version.

## Flux détaillé
1. À l'ouverture et au retour au premier plan (`visibilitychange` → visible), l'app demande au
   navigateur de vérifier une nouvelle version (`registration.update()`).
2. Nouvelle version trouvée → téléchargée et installée en arrière-plan (état « en attente »).
3. Si aucune partie n'est en cours : activation et rechargement immédiats, transparents
   (l'état utile est déjà persisté).
4. Sinon : activation différée ; appliquée dès le retour à l'accueil (fin ou abandon de partie),
   ou à la prochaine ouverture.
5. Optionnel : message discret « Application mise à jour » après le rechargement
   (clés i18n FR/EN, `role="status"` pour l'accessibilité).

## Ce que ça ne change pas
- Aucune donnée locale perdue : historique, liste mémorisée, paires récentes et préférences
  restent dans le `localStorage` (schéma versionné, migrations existantes).
- Une partie en cours n'est jamais interrompue par une mise à jour (TM-18 respecté).
- Fonctionnement hors ligne intact : sans réseau, l'app reste sur la version en cache.

## Hors scope
- Notes de version affichées dans l'app (relève de `/changelog`).
- Forcer une version minimale ou bloquer une version obsolète.
- Mise à jour des paires perso ou de la banque indépendamment de l'app.

## Estimation
| Tâche | Effort |
|---|---|
| Arbitrage de la décision `registerType` (`/architect`) et spec (`/product-spec`) | ~1h |
| Enregistrement du service worker et vérification à l'ouverture / au premier plan | ~2h |
| Garde « aucune partie en cours » et application différée au retour à l'accueil | ~2h |
| Tests unitaires (module `virtual:pwa-register` simulé) | ~2h |
| Test e2e : deux builds successifs, mise à jour appliquée hors partie, différée en partie | ~2h |
| Message « Application mise à jour » (i18n FR/EN) et doc | ~1h |
| **Total** | **~10h** |
