# Gate - NF-002 PWA installable et hors ligne

**Verdict : CONCERNS**

Périmètre : NF-002 Req-1 et Req-2. Exécution dans cette session sur l'état clôturé : `npx vitest run --coverage` (364 verts, 100 % des lignes) et `npx playwright test` (24 verts : Chromium, WebKit, et projet « pwa » sur le build de production).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| Req-1 Manifest et service worker | `e2e/pwa.spec.ts::manifest servi` | ✅ couvert | vert |
| Req-2 Hors ligne après une première visite | `e2e/pwa.spec.ts::après une première visite` | ✅ couvert | vert |

## Traçabilité inverse

Aucun écran ni route ajouté ; l'adaptateur et la configuration sont tracés aux critères ci-dessus.

## Flux critiques

Partie complète : inchangée, `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` vert
(Chromium, WebKit).

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Compatibilité | 🟡 | Hors ligne vérifié sur Chromium seulement (Safari iOS installé non essayé). |
| Dépendances | 🟡 | 4 alertes `npm audit` modérées, outils de build de Workbox, non livrés au navigateur. |

## Non vérifié

- Installation et hors ligne sur un vrai téléphone (iPhone, Android).

## Justification (si WAIVED)

Sans objet.

## Recommandations

- Installer l'app sur un iPhone, couper le réseau, la rouvrir et lancer une partie.
