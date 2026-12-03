# Gate - UX-001 à UX-010 (corrections de l'audit UX/UI)

**Verdict : CONCERNS**

Périmètre : les 10 stories `docs/specs/stories/UX-0*.story.md`, issues de
`docs/audits/2026-12-03-ux-ui.md`. Exécution dans cette session, sur l'état clôturé :
`npx vitest run --coverage` (366 verts, 100 % des lignes) et `npx playwright test` (38 verts :
Chromium, WebKit, projet « pwa »). Gate menée sans sous-agent.

## Traçabilité

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| UX-001 Fin en cartes, gagnants d'abord | `src/ui/ecrans/Fin.test.tsx::points et enregistrement du résultat` | ✅ couvert | vert |
| UX-002 Actions de fin visibles sans défiler | `e2e/ergonomie.spec.ts::fin de partie à 12 joueurs` | ✅ couvert | vert |
| UX-003 Préparation : une sortie, « Lancer » visible | `e2e/ergonomie.spec.ts::préparation à 12 joueurs`, `src/ui/ecrans/Distribution.test.tsx::abandon de partie` | ✅ couvert | vert |
| UX-004 Cartes prises, contraste ≥ 4,5:1 (clair, sombre) | `e2e/ergonomie.spec.ts::carte prise lisible` | ✅ couvert | vert |
| UX-005 Élimination sur une grande carte | `e2e/ergonomie.spec.ts::élimination`, `src/ui/ecrans/TourDeVote.test.tsx::vote et élimination` | ✅ couvert | vert |
| UX-006 Règles du jeu depuis l'accueil | `src/ui/ecrans/Regles.test.tsx::règles du jeu` | ✅ couvert | vert |
| UX-007 Filigrane discret sur les cartes à texte | `e2e/ergonomie.spec.ts::filigrane deux fois plus discret` | ✅ couvert | vert |
| UX-008 « Égalité » visible sans défiler | `e2e/ergonomie.spec.ts::vote à 6 joueurs` | ✅ couvert | vert |
| UX-009 Consigne de l'égalité, retour en haut | `src/ui/ecrans/TourDeVote.test.tsx::vote et élimination`, `e2e/ergonomie.spec.ts::vote à 6 joueurs` | ✅ couvert | vert |
| UX-010 Mots affichés une seule fois | `src/ui/ecrans/Fin.test.tsx::points et enregistrement du résultat` | ✅ couvert | vert |

## Traçabilité inverse

| Point d'entrée livré | Critère correspondant | Statut |
|---|---|---|
| Écran « Règles du jeu » (bouton de l'accueil) | UX-006 | ✅ tracé |

## Flux critiques

Partie complète : `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` vert
(Chromium, WebKit), adapté au nouvel écran de fin.

## Performance (release)

Pas une release.

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Compatibilité | 🟡 | Mise en page vérifiée en navigateur de bureau au format 360 × 640, pas sur un vrai téléphone (encoche, barre d'adresse mobile). |
| Accessibilité | 🟢 | Contrastes mesurés ; noms accessibles conservés (régions, listes, boutons). |

## Non vérifié

- Rendu sur un vrai téléphone (Safari iOS, Chrome Android).

## Justification (si WAIVED)

Sans objet.

## Recommandations

- Une partie sur un vrai téléphone : barre d'actions collée en bas et lisibilité des cartes.
