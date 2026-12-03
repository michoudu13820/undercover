# Gate - F-001 Jouer une partie complète

**Verdict : CONCERNS**

Périmètre : spec `docs/specs/details/METIER/F-001-partie-complete.spec.md` (Req-1 à Req-13) et
stories F-001-1 à F-001-6, sur `main` au 2026-12-03 (arbre de travail de la clôture). Gate menée
sans sous-agent. Exécution : `npx vitest run --coverage` (38 fichiers, 354 tests verts, couverture
globale 99,01 %) et `npx playwright test` (20 tests verts : 10 sur Chromium, 10 sur WebKit),
lancés dans cette session sur l'état du code clôturé ; suite unitaire étanche (jsdom,
`localStorage` de jsdom, aucun service réseau).

## Traçabilité

Repérage par marqueur `req: F-001.Req-N` (grep sur `src/` et `e2e/`), puis cases cochées de la
spec (`sh scripts/validate_tracabilite_convention.sh` : 19 cases cochées, chaque test cité existe).

| Critère | Test(s) couvrant(s) | Statut | Exécution |
|---|---|---|---|
| Req-1 Saisie des joueurs, liste mémorisée | `src/ui/ecrans/Preparation.test.tsx::écran de préparation`, `src/partie/domain/nomDeJoueur.test.ts::nom de joueur` (45 marqueurs) | ✅ couvert | vert |
| Req-2 Répartition des rôles | `src/partie/domain/repartition.test.ts::répartition des rôles` (24) | ✅ couvert | vert |
| Req-3 Tirage de la paire, mots attribués au hasard | `src/partie/domain/attribution.test.ts::cartes, joueurs et mots de la partie`, `src/mots/application/tirerPaire.test.ts::tirerPaire` (19) | ✅ couvert | vert |
| Req-4 Distribution par cartes, mot absent du DOM masqué | `src/ui/ecrans/Distribution.test.tsx::lancement et distribution des mots`, `e2e/distribution.spec.ts::rechargement pendant qu’une carte est retournée` (30) | ✅ couvert | vert |
| Req-5 Tour de parole (premier tiré, jamais Mr. White) | `src/ui/ecrans/TourDeVote.test.tsx::tour de parole`, `src/partie/domain/regles.test.ts::règles du tour de parole et de la victoire` (11) | ✅ couvert | vert |
| Req-6 Vote, égalité, élimination | `src/ui/ecrans/TourDeVote.test.tsx::vote et élimination` (23) | ✅ couvert | vert |
| Req-7 Devinette de Mr. White | `src/ui/ecrans/Devinette.test.tsx::devinette de Mr. White`, `src/partie/domain/devinette.test.ts::devinette de Mr. White` (13) | ✅ couvert | vert |
| Req-8 Victoire et écran de fin | `src/ui/ecrans/TourDeVote.test.tsx::fin de partie`, `src/ui/ecrans/Fin.test.tsx::actions de fin de partie` (18) | ✅ couvert | vert |
| Req-9 Points | `src/classement/domain/bareme.test.ts::barème de points` (9) | ✅ couvert | vert |
| Req-10 Résultat, 200 parties, quota | `src/ui/ecrans/Fin.test.tsx::points et enregistrement du résultat`, `src/historique/infrastructure/depotHistorique.test.ts::dépôt de l’historique (undercover:historique)` (22) | ✅ couvert | vert |
| Req-11 Reprise et robustesse du stockage | `src/ui/Reprise.test.tsx::reprise d’une partie à chaque état`, `src/ui/Reprise.test.tsx::partie en cours corrompue`, `e2e/distribution.spec.ts::reprise après fermeture au vote du tour 2` (45) | ✅ couvert | vert |
| Req-12 Abandon | `src/ui/ecrans/Distribution.test.tsx::abandon de partie`, `src/ui/ecrans/TourDeVote.test.tsx::abandon et reprise pendant le jeu` (12) | ✅ couvert | vert |
| Req-13 Revoir son mot | `src/ui/ecrans/Distribution.test.tsx::revoir son mot pendant la partie` (9) | ✅ couvert | vert |

Story F-001-6 : reprise au vote du tour 2 avec un éliminé (unitaire et e2e), reprise à chaque état,
donnée corrompue (accueil, mise de côté, trace `stockage.lire` / `partieEnCours` / cause / `app`),
partie complète e2e et reprise e2e : tous couverts et verts. Les tests de `src/ui/Reprise.test.tsx`
caractérisent un comportement existant : verts dès l'écriture, ils ont été vus échouer (4 sur 5)
sur une mutation temporaire de `reprendrePartie`, retirée ensuite (diff vide vérifié).

## Traçabilité inverse

Aucun routeur : chaque écran découle de l'état de la machine (`src/ui/App.tsx`).

| Point d'entrée livré | Critère correspondant | Statut |
|---|---|---|
| Écran Préparation (« Nouvelle partie » de l'accueil, « Rejouer » en échec de lancement) | Req-1, Req-2 | ✅ tracé |
| Écran Distribution (état `distribution`) | Req-4 | ✅ tracé |
| Écran Tour de parole, cartes numérotées (état `discussion`) | Req-5, Req-13 | ✅ tracé |
| Écran Vote et Égalité (état `vote`) | Req-6 | ✅ tracé |
| Écran Élimination (état `elimination`) | Req-6 | ✅ tracé |
| Écran Devinette (état `devinette`) | Req-7 | ✅ tracé |
| Écran Fin : points, « Réessayer », « Continuer sans enregistrer », « Rejouer », « Accueil » | Req-8, Req-9, Req-10 | ✅ tracé |

Chaque écran est atteint par la navigation réelle (e2e de la partie complète).

## Flux critiques

| Flux | Tests e2e | Exécution |
|---|---|---|
| Partie complète (préparation → distribution → vote → victoire → résultat enregistré) | `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` (cité dans `docs/specs/critical-flows.md`) | vert (Chromium, WebKit) |

## Performance (release)

Pas une release ; flux critique sans test de charge (« sans objet » : application locale, sans
serveur).

## Profil de risque

| Zone | Risque | Justification |
|---|---|---|
| Auth / permissions | 🟢 | Sans objet : ni compte ni serveur. |
| Données / migrations | 🟡 | Nouvelle clé `undercover:historique` (200 parties) : garde écrite à la main, lecture tolérante (mise de côté), sans doublon, quota traité ; tests verts. Mitigé. |
| Paiement / facturation | 🟢 | Sans objet. |
| Performance (chemin chaud) | 🟢 | Transitions pures, une écriture `localStorage` synchrone par action. |
| Compatibilité (navigateurs cibles) | 🟡 | e2e sur WebKit (moteur de Safari) verts ; masquage sur `visibilitychange` jamais vérifié sur un vrai Safari iOS, ni Firefox ESR. Non mitigé. |

Principes : TDD (chaque fichier de production touché a son test), DDD (domaine pur,
`validate_couches_convention.sh` à 0), i18n (parité FR/EN à 0), doc-first (spec et stories avant
le code) vérifiés ; aucun correctif de bug dans le périmètre (non-régression sans objet). Seuil de
couverture déclaré : contrôlé par `scripts/validate_coverage_convention.sh` (diff 100 %, global
99,01 % pour une référence de 99,00 %).

## Non vérifié

- Comportement sur un vrai téléphone (Safari iOS, Chrome Android) et sur Firefox ESR : seuls les
  moteurs Chromium et WebKit de bureau, au format 360 × 640, ont été exercés.
- Accessibilité complète (WCAG 2.2 AA) : pas d'audit `/accessibility` sur le périmètre.

## Justification (si WAIVED)

Sans objet.

## Recommandations

- Jouer une partie sur un iPhone (Safari) : passer l'app en arrière-plan avec une carte retournée
  et vérifier qu'elle se recache ; un essai concluant lève le 🟡 de compatibilité (verdict PASS).
- Lancer `/accessibility` sur les écrans de partie (focus des cartes en surbrillance, focus perdu
  sur « Monter » déjà noté au backlog).
