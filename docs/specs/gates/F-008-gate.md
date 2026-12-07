# Gate - F-008, UX-011, F-009, F-010 (2026-12-07)

**Verdict : CONCERNS**

Preuve structurée : `docs/specs/gates/F-008-gate.json`. Lot livré ensemble sur la branche
`feat/f-008-f-011-regles-et-distribution`. Exécution dans cette session sur l'état clôturé :
`npx vitest run --coverage` (539 verts, 100 % des lignes, couverture du diff 100 %) et
`npx playwright test` (94 verts : Chromium, WebKit, projet « pwa »).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| F-008 conseil, 2 Civils minimum, « + » plafonné | `src/partie/domain/repartition.test.ts`, `src/partie/domain/preparation.test.ts`, `src/ui/ecrans/Preparation.test.tsx`, e2e | ✅ | vert |
| F-008 réglages mémorisés repris | `src/partie/domain/preparationRolesSpeciaux.test.ts` | ✅ | vert |
| UX-011 pop-up, « C'est moi », Échap sans effet, rechargement, EN | `src/ui/ecrans/Distribution.test.tsx` | ✅ | vert |
| UX-011 prénom de 20 caractères à 360 px, contraste, deux thèmes | `e2e/distribution.spec.ts` | ✅ | vert |
| F-009 voisin de gauche, bouclage, Mr. White, éliminé sauté, devinette, Vengeur | `src/partie/domain/partieVote.test.ts`, `src/partie/domain/regles.test.ts`, `src/ui/ecrans/TourDeVote.test.tsx`, e2e | ✅ | vert |
| F-009 règles du jeu (FR) | `src/ui/ecrans/Regles.test.tsx` | ✅ | vert |
| F-010 permutation, enregistrée, partie ancienne, ordre de parole inchangé | `src/partie/domain/attribution.test.ts`, `src/partie/domain/partie.test.ts`, `src/partie/application/creerPartie.test.ts`, `src/partie/infrastructure/depotPartieEnCours.test.ts`, e2e | ✅ | vert |

## Traçabilité inverse

| Point d'entrée livré | Critère | Statut |
|---|---|---|
| Pop-up `AnnonceJoueur` (`src/ui/composants/AnnonceJoueur.tsx`), rendue par `src/ui/ecrans/Distribution.tsx` | UX-011 | ✅ |
| Conseil de répartition (`src/ui/ecrans/Preparation.tsx`) | F-008 | ✅ |

## Flux critiques

| Flux | Tests e2e | Exécution |
|---|---|---|
| Partie complète (distribution et tours modifiés) | `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` et le reste du fichier | vert |
| Partie avec rôles spéciaux (distribution modifiée) | `e2e/roles-speciaux.spec.ts::partie avec rôles spéciaux` | vert |

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Données / stockage | 🟡 | Champ facultatif `ordreDistribution` ajouté à la partie en cours, sans montée de version ; garde étendue (permutation exacte), partie d'avant F-010 relue dans l'ordre de la liste (testé). |
| Règles du jeu | 🟡 | RG-1 assouplie et RG-4 changée à la demande de l'utilisateur ; spec F-001, ADR 001 et `docs/CONTEXT.md` amendés. |
| Compatibilité | 🟡 | Chromium et WebKit de bureau au format téléphone, pas sur un vrai téléphone. |

## Principes

TDD : chaque test unitaire et d'écran vu rouge avant le code ; les e2e ont été écrits après le code
(jamais vus rouges). i18n : 4 clés ajoutées, 1 retirée, 2 textes modifiés, parité FR/EN vérifiée.
DDD : règles dans `src/partie/domain` ; `scripts/validate_couches_convention.sh` vert. Doc-first :
stories et arbitrages commités avant le code.

## Non vérifié

- Essai sur un vrai téléphone (iOS, Android).
- Revue (`/review`) non passée.
- e2e jamais vus rouges.

## Recommandations

Lever CONCERNS par une vraie partie sur téléphone (pop-up, ordre tiré, voisin de l'éliminé), puis
un `/review`.
