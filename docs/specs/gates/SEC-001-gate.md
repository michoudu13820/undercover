# Gate - SEC-001 En-têtes de sécurité et cache

**Verdict : CONCERNS**

Périmètre : SEC-001 (TM-16 à TM-18). Exécution dans cette session sur l'état clôturé : `npx vitest run --coverage` (364 verts, 100 % des lignes) et `npx playwright test` (24 verts : Chromium, WebKit, et projet « pwa » sur le build de production).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| CSP, nosniff, Referrer-Policy, Permissions-Policy ; `sw.js` en no-cache | `e2e/pwa.spec.ts::netlify.toml` | ✅ couvert | vert |
| L’application fonctionne sous la CSP, sans violation | `e2e/pwa.spec.ts::l’application fonctionne sous la CSP` | ✅ couvert | vert |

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
| Sécurité | 🟢 | CSP stricte sans `unsafe-*`, aucune origine tierce. |
| Déploiement | 🟡 | En-têtes servis par Netlify non observés (aucun déploiement dans cette session). |

## Non vérifié

- En-têtes réellement servis par Netlify (pas de déploiement : aucun push sans accord).

## Justification (si WAIVED)

Sans objet.

## Recommandations

- Après le premier déploiement, lancer `sh scripts/smoke_post_deploiement.sh` et vérifier les en-têtes de `/` et de `/sw.js`.
