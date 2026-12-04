# Gate - F-002, F-003, F-004, NF-003, NF-004, NF-005 (2026-12-04)

**Verdict : CONCERNS**

Preuves structurées : `docs/specs/gates/<ID>-gate.json` (une par item). Exécution dans cette
session sur l'état clôturé : `npx vitest run --coverage` (425 verts, 100 % des lignes, couverture du
diff 100 %) et `npx playwright test` (46 verts : Chromium, WebKit, projet « pwa »).

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| F-002 Req-1 ajout | `src/mots/domain/pairesPerso.test.ts`, `src/ui/ecrans/MesPaires.test.tsx` | ✅ | vert |
| F-002 Req-2 retrait | `src/ui/ecrans/MesPaires.test.tsx` | ✅ | vert |
| F-002 Req-3 tirage avec la banque | `src/mots/application/chargerCandidates.test.ts`, e2e « une paire perso ajoutée » | ✅ | vert |
| F-003 Req-1 liste | `src/ui/ecrans/Historique.test.tsx`, e2e « historique et classement » | ✅ | vert |
| F-003 Req-2 détail | `src/ui/ecrans/Historique.test.tsx` | ✅ | vert |
| F-003 Req-3 effacement | `src/ui/ecrans/Historique.test.tsx`, `src/historique/application/effacerHistorique.test.ts` | ✅ | vert |
| F-004 Req-1 classement | `src/classement/domain/classement.test.ts`, `src/ui/ecrans/Classement.test.tsx`, e2e | ✅ | vert |
| NF-003 Req-1 persistance | `src/partage/stockagePersistant.test.ts`, `src/ui/ecrans/Fin.test.tsx` (vu rouge sans l'appel) | ✅ | vert |
| NF-004 Req-1 banque EN | `src/mots/infrastructure/banqueIntegree.test.ts`, e2e « en anglais » | ✅ | vert |
| NF-005 Req-1 export | `src/sauvegarde/application/sauvegarde.test.ts`, `src/ui/telechargement.test.ts`, e2e | ✅ | vert |
| NF-005 Req-2 import | `src/sauvegarde/domain/sauvegarde.test.ts`, `src/ui/ecrans/Sauvegarde.test.tsx`, e2e | ✅ | vert |

## Traçabilité inverse

| Point d'entrée livré | Critère | Statut |
|---|---|---|
| Accueil → « Historique » (`src/ui/ecrans/Historique.tsx`) | F-003 Req-1 | ✅ |
| Accueil → « Classement » (`src/ui/ecrans/Classement.tsx`) | F-004 Req-1 | ✅ |
| Accueil → « Mes paires » (`src/ui/ecrans/MesPaires.tsx`) | F-002 Req-1 | ✅ |
| Accueil → « Sauvegarde » (`src/ui/ecrans/Sauvegarde.tsx`) | NF-005 Req-1 | ✅ |

Chaque écran est câblé dans `src/ui/App.tsx` et atteint depuis un bouton de l'accueil
(`src/ui/App.test.tsx`, liste des boutons).

## Flux critiques

| Flux | Tests e2e | Exécution |
|---|---|---|
| Partie complète (inchangé, détail extrait dans `DetailResultat`) | `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` | vert |
| Sauvegarde exportée puis importée (nouveau) | `e2e/ecrans-hors-partie.spec.ts::sauvegarde exportée puis importée` | vert |

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Données / stockage | 🟡 | Nouvelles clés (`pairesPerso`) et import d'un fichier externe : gardes écrites à la main, taille bornée, fusion sans remplacement ; échec d'écriture signalé. |
| Sécurité (entrée non fiable) | 🟢 | Fichier importé lu par `JSON.parse`, validé avant écriture, rendu en texte par React. |
| Compatibilité | 🟡 | Vérifié en Chromium et WebKit de bureau au format téléphone, pas sur un vrai téléphone ; `navigator.storage.persist()` dépend du navigateur. |

## Principes

TDD : chaque fichier de production a son test ; tests vus rouges avant le code, sauf NF-003 (code
écrit avant le premier lancement du test, rouge prouvé ensuite en retirant l'appel) et l'e2e NF-004
(lancé après le câblage). i18n : clés FR et EN, parité vérifiée. DDD : logique dans les `domain/`,
contexte `sauvegarde` séparé ; `scripts/validate_couches_convention.sh` vert. Doc-first : specs
écrites avant le code.

## Non vérifié

- Essai sur un vrai téléphone (iOS, Android) des quatre nouveaux écrans et du téléchargement.
- Téléchargement de la sauvegarde sous la CSP de production (projet « pwa »).
- Banque EN non relue par un anglophone.

## Recommandations

Lever CONCERNS par un essai sur téléphone réel (export sur un téléphone, import sur un autre).
