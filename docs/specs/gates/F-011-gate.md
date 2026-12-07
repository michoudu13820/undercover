# Gate - F-011 Cupidon (2026-12-07)

**Verdict : CONCERNS**

Preuve structurée : `docs/specs/gates/F-011-gate.json`. Branche `feat/f-011-cupidon`. Exécution
dans cette session sur l'état clôturé : `npx vitest run --coverage` (567 verts, 100 % des lignes)
et `npx playwright test` (96 verts : Chromium, WebKit, projet « pwa »).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| Préparation : case Cupidon, trop de rôles pour les joueurs | `src/partie/domain/preparationRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`, `src/ui/Cupidon.test.tsx` | ✅ | vert |
| Placement : 2 cartes, tout camp, un rôle par carte, Vengeur jamais Mr. White | `src/partie/domain/cupidon.test.ts` | ✅ | vert |
| Découverte : lié connu, lié inconnu, tuile du tour de parole | `src/ui/Cupidon.test.tsx`, `e2e/roles-speciaux.spec.ts` | ✅ | vert |
| Élimination par le destin : vote, Vengeur, Mr. White lié ou emporté, lié déjà éliminé, voisin de gauche, victoire | `src/partie/domain/cupidon.test.ts`, `src/ui/Cupidon.test.tsx`, `e2e/roles-speciaux.spec.ts` | ✅ | vert |
| Résultat, historique, rejouer, gardes | `src/partie/domain/resultat.test.ts`, `src/historique/domain/resultatDePartie.test.ts`, `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/historique/infrastructure/depotJoueursMemorises.test.ts` | ✅ | vert |
| Reprise à l'écran du lié emporté | `src/partie/infrastructure/depotPartieEnCours.test.ts` (restitution à l'identique) | ✅ | vert |
| Règles du jeu FR | `src/ui/ecrans/Regles.test.tsx` | ✅ | vert |

## Traçabilité inverse

| Point d'entrée livré | Critère | Statut |
|---|---|---|
| Case « Cupidon » de la préparation (`src/ui/ecrans/Preparation.tsx`, liste `ROLES_SPECIAUX`) | F-011 préparation | ✅ |
| Annonce « Son destin était lié… » (`src/ui/ecrans/Elimination.tsx`) | F-011 élimination liée | ✅ |

## Flux critiques

| Flux | Tests e2e | Exécution |
|---|---|---|
| Partie avec rôles spéciaux | `e2e/roles-speciaux.spec.ts::partie avec rôles spéciaux`, `e2e/roles-speciaux.spec.ts::partie avec Cupidon` | vert |

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Données / stockage | 🟡 | Champ facultatif `parDestin` et valeur `'cupidon'` ajoutés sans montée de version ; gardes étendues et testées (valeur invalide refusée, partie ancienne relue). |
| Règles du jeu | 🟡 | Nouvel enchaînement d'éliminations avant le test de victoire ; ADR 002 amendé, cas limites testés. |
| Compatibilité | 🟡 | Chromium et WebKit de bureau au format téléphone, pas sur un vrai téléphone. |

## Principes

TDD : tests unitaires et d'écran vus rouges avant le code (domaine, stockage, écrans) ; l'e2e
Cupidon a été écrit après le code (jamais vu rouge). i18n : 9 clés ajoutées par langue, parité
FR/EN. DDD : règles dans `src/partie/domain`. Doc-first : story et arbitrages commités avant le code
(`c723867`).

## Non vérifié

- Essai sur un vrai téléphone (iOS, Android).
- Revue (`/review`) non passée.
- e2e Cupidon jamais vu rouge.

## Recommandations

Lever CONCERNS par une vraie partie avec Cupidon sur téléphone, puis un `/review`.
