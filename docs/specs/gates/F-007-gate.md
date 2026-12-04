# Gate - F-007 Rôles spéciaux (2026-12-04)

**Verdict : CONCERNS**

Preuve structurée : `docs/specs/gates/F-007-gate.json`. Exécution dans cette session sur l'état
clôturé : `npx vitest run --coverage` (483 verts, 100 % des lignes, couverture du diff 100 %) et
`npx playwright test` (48 verts : Chromium, WebKit, projet « pwa »).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| Req-1 option | `src/partie/domain/preparationRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`, `src/partie/application/creerPartie.test.ts` | ✅ | vert |
| Req-2 attribution | `src/partie/domain/roleSpecial.test.ts` | ✅ | vert |
| Req-3 découverte | `src/ui/RolesSpeciaux.test.tsx` | ✅ | vert |
| Req-4 révélation | `src/partie/domain/roleSpecial.test.ts`, `src/ui/RolesSpeciaux.test.tsx` | ✅ | vert |
| Req-5 Fantôme | `src/ui/RolesSpeciaux.test.tsx`, `e2e/roles-speciaux.spec.ts` | ✅ | vert |
| Req-6 Justicier | `src/partie/domain/partieRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`, e2e | ✅ | vert |
| Req-7 Vengeur | `src/partie/domain/partieRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`, e2e | ✅ | vert |
| Req-8 victoire | `src/partie/domain/partieRolesSpeciaux.test.ts` | ✅ | vert |
| Req-9 résultat | `src/partie/domain/resultat.test.ts`, `src/historique/domain/resultatDePartie.test.ts`, `src/sauvegarde/domain/sauvegarde.test.ts`, e2e | ✅ | vert |
| Req-10 reprise | `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/ui/RolesSpeciaux.test.tsx` | ✅ | vert |
| Req-11 règles | `src/ui/ecrans/Regles.test.tsx` | ✅ | vert |

## Traçabilité inverse

| Point d'entrée livré | Critère | Statut |
|---|---|---|
| Préparation → section « Rôles spéciaux » (`src/ui/ecrans/Preparation.tsx`) | Req-1 | ✅ |
| Écran `Vengeance` (`src/ui/ecrans/Vengeance.tsx`), câblé dans `src/ui/App.tsx` (état `vengeance`) | Req-7 | ✅ |

## Flux critiques

| Flux | Tests e2e | Exécution |
|---|---|---|
| Partie avec rôles spéciaux (nouveau) | `e2e/roles-speciaux.spec.ts::partie avec rôles spéciaux` | vert |
| Partie complète (vote et élimination modifiés) | `e2e/distribution.spec.ts` | vert |

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Données / stockage | 🟡 | Champs facultatifs ajoutés à la partie en cours et au résultat, sans montée de version ; gardes étendues, valeurs hors liste refusées ; partie et résultat d'avant F-007 relus (testé). |
| Règles du jeu | 🟡 | Égalité et ordre du test de victoire amendés quand l'option est active ; sans l'option, la suite F-001 inchangée reste verte. |
| Compatibilité | 🟡 | Chromium et WebKit de bureau au format téléphone, pas sur un vrai téléphone. |

## Principes

TDD : tests unitaires et d'écran vus rouges avant le code, sauf l'e2e (écrit après le code, jamais
vu rouge) et le test d'import NF-005 (vert d'emblée : la garde qu'il exerce a été vue rouge dans
`src/historique/domain/resultatDePartie.test.ts`). i18n : 35 clés FR/EN, parité vérifiée. DDD :
règles dans `src/partie/domain` ; `scripts/validate_couches_convention.sh` vert. Doc-first : spec et
ADR 002 avant le code.

## Non vérifié

- Essai sur un vrai téléphone (iOS, Android).
- Revue (`/review`) non passée.
- e2e jamais vu rouge.

## Recommandations

Lever CONCERNS par une vraie partie à plusieurs sur téléphone avec les trois rôles, puis un `/review`.
