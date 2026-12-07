# Gate - F-012 Cumul des rôles spéciaux (2026-12-07)

**Verdict : CONCERNS**

Preuve structurée : `docs/specs/gates/F-012-gate.json`. Branche `feat/f-011-cupidon`. Exécution
dans cette session sur l'état clôturé : `npx vitest run --coverage` et `npx playwright test`
(chiffres dans le message de clôture).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| Case de cumul, décochée, levée de la limite, désactivée avec les rôles | `src/partie/domain/preparationRolesSpeciaux.test.ts`, `src/ui/CumulRoles.test.tsx`, `e2e/roles-speciaux.spec.ts` | ✅ | vert |
| Placement : chaque rôle une fois, Cupidon sur 2 cartes, Vengeur jamais Mr. White, plusieurs rôles par carte | `src/partie/domain/cumul.test.ts`, `src/partie/application/creerPartie.test.ts` | ✅ | vert |
| Carte, élimination, fin à plusieurs rôles ; révélation partielle du Justicier | `src/partie/domain/cumul.test.ts`, `src/ui/CumulRoles.test.tsx`, `e2e/roles-speciaux.spec.ts` | ✅ | vert |
| Ordre : vengeance puis lié ; lié Vengeur emporté se venge ; cible = son lié | `src/partie/domain/cumul.test.ts`, `src/ui/CumulRoles.test.tsx` | ✅ | vert |
| Mémorisation, rejouer, résultat, gardes, compatibilité | `src/partie/domain/resultat.test.ts`, `src/historique/domain/resultatDePartie.test.ts`, `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/historique/infrastructure/depotJoueursMemorises.test.ts`, `src/ui/CumulRoles.test.tsx` | ✅ | vert |
| Règles du jeu FR | `src/ui/ecrans/Regles.test.tsx` | ✅ | vert |

## Traçabilité inverse

| Point d'entrée livré | Critère | Statut |
|---|---|---|
| Case « Cumuler les rôles spéciaux » (`src/ui/ecrans/Preparation.tsx`) | F-012 préparation | ✅ |

## Flux critiques

| Flux | Tests e2e | Exécution |
|---|---|---|
| Partie avec rôles spéciaux | `e2e/roles-speciaux.spec.ts::partie avec rôles spéciaux`, `e2e/roles-speciaux.spec.ts::partie avec Cupidon`, `e2e/roles-speciaux.spec.ts::partie aux rôles cumulés` | vert |

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Données / stockage | 🟡 | Champs facultatifs `autresRolesSpeciaux` et `cumulRolesSpeciaux` sans montée de version ; gardes étendues et testées ; parties d'avant F-012 relues telles quelles. |
| Règles du jeu | 🟡 | Ordre des effets changé quand un Vengeur est lié (vengeance d'abord) ; sans cumul, comportement inchangé (tests F-007 et F-011 verts). |
| Compatibilité | 🟡 | Chromium et WebKit de bureau au format téléphone, pas sur un vrai téléphone. |

## Principes

TDD : tests unitaires et d'écran vus rouges avant le code ; l'e2e du cumul a été écrit après le
code (jamais vu rouge). i18n : 2 clés ajoutées et 1 texte modifié par langue, parité FR/EN. DDD :
règles dans `src/partie/domain`. Doc-first : story et arbitrages commités avant le code (`214ec5e`).

## Non vérifié

- Essai sur un vrai téléphone (iOS, Android).
- Revue (`/review`) non passée.
- e2e du cumul jamais vu rouge.

## Recommandations

Lever CONCERNS par une vraie partie à 3 joueurs avec le cumul sur téléphone, puis un `/review`.
