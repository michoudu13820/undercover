# Gate - F-005 Mise à jour automatique hors partie

**Verdict : CONCERNS**

Périmètre : NF-002 Req-3 (fiche `docs/specs/proposals/mise-a-jour-auto-pwa.md`). Exécution dans cette session sur l'état clôturé : `npx vitest run --coverage` (364 verts, 100 % des lignes) et `npx playwright test` (24 verts : Chromium, WebKit, et projet « pwa » sur le build de production).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| Nouvelle version appliquée sur l’accueil seulement, différée en partie, en préparation et en fin | `src/ui/MiseAJour.test.tsx::mise à jour automatique hors partie` | ✅ couvert | vert |
| Version cherchée à l’ouverture et au retour au premier plan, activée avec rechargement | `src/partage/miseAJourServiceWorker.test.ts::adaptateur service worker de la mise à jour` | ✅ couvert | vert |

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
| Données | 🟢 | Rechargement sur l’accueil seulement ; tout l’état utile est dans le `localStorage`. |
| Compatibilité | 🟡 | Remplacement réel d’une version installée par une nouvelle non rejoué de bout en bout. |

## Non vérifié

- Passage réel d’une version à la suivante (deux déploiements successifs) : simulé par un faux service worker en test.

## Justification (si WAIVED)

Sans objet.

## Recommandations

- Après le premier déploiement, publier une seconde version et vérifier sur le téléphone qu'elle s'applique au retour à l'accueil.
