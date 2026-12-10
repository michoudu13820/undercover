# Spec - Protéger l'historique et faciliter l'installation (F-024)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-024-proteger-historique-installer.spec.md` (elle prime sur cette fiche)
**Priorité** : Moyenne
**Dépendances** : NF-002 (PWA installable, livré), NF-003 (stockage persistant, livré), NF-005
(export / import, livré). Le bouton pourrait aussi vivre dans F-022 (Réglages).

## Problème
En tant que groupe qui tient à son classement, je ne veux pas le perdre : tout vit dans le
localStorage du navigateur ; Safari iOS peut effacer les données d'un site **non installé** après
quelques jours sans visite, un nettoyage du navigateur les efface aussi, et la sauvegarde (NF-005)
n'est faite que si l'on y pense. Par ailleurs, installer l'app sur l'écran d'accueil (ce qui la
protège mieux et la rend plus pratique) suppose de connaître le menu du navigateur : peu de
joueurs le font.

## Solution cible
1. Un bouton **« Installer l'app »** qui installe l'app sur l'écran d'accueil quand le navigateur
   le permet (Android compris), et affiche sinon la marche à suivre illustrée.
2. Une protection de l'historique : rappel de sauvegarde et état de protection visibles.

## Valeur
Moins de classements perdus, et une app installée en un geste pour tous les joueurs.

## Faisabilité de l'installation (vérifiée le 2026-12-10)
- **Android / Chrome, Edge, Samsung Internet, Chromium desktop** : l'événement
  `beforeinstallprompt` est émis quand l'app est installable ; l'app le met de côté et un vrai
  bouton appelle `prompt()`, qui ouvre l'**invite native d'installation**. L'issue
  (`userChoice` : acceptée / refusée) et `appinstalled` sont connues.
- **iOS / iPadOS (Safari et tout navigateur iOS)** : **aucune API** ne permet de déclencher
  l'installation. Le bouton affiche alors la consigne illustrée : Partager → « Sur l'écran
  d'accueil ».
- **Firefox Android** : pas de `beforeinstallprompt` ; consigne « menu ⋮ → Installer » (ou
  « Ajouter à l'écran d'accueil »).
- **App déjà installée** (`matchMedia('(display-mode: standalone)')`, `navigator.standalone` sur
  iOS) : bouton masqué.
- **Critères d'installabilité : remplis.** `vite.config.ts` déclare un manifest avec `name`,
  `short_name`, `start_url`, `scope`, `display: 'standalone'`, `theme_color`, `background_color`
  et les icônes `pwa-192.png` (192 × 192), `pwa-512.png` (512 × 512) et `pwa-maskable-512.png`
  (512 × 512, `purpose: maskable`), présentes dans `public/` (icône d'espion, livrées avec NF-002) ;
  service worker Workbox enregistré ; site servi en HTTPS (Netlify). `index.html` déclare aussi
  l'`apple-touch-icon` (180 × 180) pour iOS. La note de F-006 « icônes 192/512 à faire avec
  NF-002 » est donc périmée.

## Architecture
- Port `Installation` (`src/partage/`) : disponible (événement capturé) / consigne iOS / consigne
  Firefox / déjà installée ; adaptateur sur `beforeinstallprompt`, `appinstalled`, `matchMedia`,
  câblé dans `main.tsx` ; inerte en test.
- L'événement `beforeinstallprompt` arrive tôt, souvent avant le rendu de l'accueil : le capter
  au démarrage.
- Protection : date du dernier export mémorisée (NF-005) ; état `navigator.storage.persisted()`
  (NF-003) lisible.

## Prérequis
Aucun (installabilité déjà en place). Illustrations de la consigne iOS / Firefox (SVG maison).

## Flux détaillé
1. Accueil (ou Réglages) : « Installer l'app » si non installée.
2. Navigateur compatible → invite native ; acceptée → bouton masqué.
3. iOS / Firefox → feuille de consigne illustrée, refermable.
4. Rappel de sauvegarde : après N parties ou N jours sans export, proposition d'exporter (NF-005).

## Ce que ça ne change pas
Les données, le format d'export, la mise à jour de l'app (F-005), le fonctionnement hors ligne.

## Hors scope
Synchronisation entre appareils ou sauvegarde en ligne (RG-9 : aucune donnée ne quitte l'appareil) ;
publication en magasin d'applications (TWA).

## Accessibilité / i18n / vie privée
Feuille de consigne au clavier, focus piégé et Échap ; illustrations avec texte équivalent ;
clés FR/EN ; aucune donnée transmise.

## Risques / contraintes
- Chrome peut ne pas émettre `beforeinstallprompt` (heuristiques d'engagement, invite refusée
  récemment) : le bouton doit alors retomber sur la consigne du menu, jamais rester inerte.
- Détection iOS / Firefox par l'agent utilisateur : fragile, à garder minimale.
- Pas de test e2e possible de l'invite native : tests unitaires de l'adaptateur et vérification
  manuelle sur un vrai Android et un vrai iPhone.

## Questions ouvertes (à trancher au `/product-spec`)
1. Où vit le bouton : accueil, écran de fin (après la 1re partie), Réglages (F-022) ?
2. Après un **refus** de l'invite native : bouton masqué combien de temps ?
3. **Rappel de sauvegarde** : déclencheur (N parties, N jours sans export ?), fréquence, et
   « ne plus me rappeler » ?
4. Afficher un état « Données protégées / à risque » (persistance NF-003, app installée,
   dernier export) ?
5. Faut-il protéger « Effacer l'historique » davantage (aujourd'hui une confirmation, F-003) -
   par exemple proposer un export juste avant ?

## Estimation
| Tâche | Effort |
|---|---|
| Port `Installation` + adaptateur (`beforeinstallprompt`, standalone, iOS, Firefox) (tests) | ~2h |
| UI : bouton, feuille de consigne illustrée (SVG), accessibilité | ~2h |
| Rappel de sauvegarde + date du dernier export (tests) | ~2h |
| État de protection (si retenu) | ~1h |
| i18n, e2e (bouton masqué / consigne), vérification sur appareils réels, doc | ~1,5h |
| **Total** | **~8,5h (M)** |
