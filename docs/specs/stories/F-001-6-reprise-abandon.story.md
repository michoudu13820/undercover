# F-001-6 - Reprise à tout état et e2e du flux critique « Partie complète »

## Contexte
Dernière tranche de F-001 (`docs/specs/details/METIER/F-001-partie-complete.spec.md`, Req-11) :
la persistance, la reprise et l'abandon sont posés dès F-001-2 (chaque story suivante garantit
l'abandon dans les états qu'elle ajoute). Cette tranche vérifie la reprise à un état avancé (vote,
éliminés) et dans chaque état de la machine, et livre les tests e2e du flux critique « Partie
complète » (`docs/specs/critical-flows.md`, dette « à écrire (F-001) »). Prérequis : F-001-5.

## Story
En tant que groupe de joueurs, je veux retrouver ma partie exactement où elle en était après une
fermeture, afin de ne jamais perdre une partie en cours.

## Critères d'acceptation

Given une partie est en cours au tour 2, écran de vote, David éliminé
When  l'application est fermée puis rouverte
Then  l'écran de vote du tour 2 s'affiche avec David éliminé
[F-001.Req-11 - scénario « Reprendre une partie interrompue »]

Given une partie en cours, quel que soit son état (distribution, discussion, vote, élimination, devinette, fin)
When  l'application est rechargée
Then  la partie reprend exactement à son état (joueur, tour, éliminés), carte éventuelle masquée
[F-001.Req-11 - « reprise exactement à son état » ; chaque transition enregistrée avant l'écran suivant]

Given la valeur "undercover:partieEnCours" est illisible
When  l'application démarre
Then  l'accueil s'affiche sans partie en cours
And   la valeur est déplacée sous "undercover:corrompu:partieEnCours:<horodatage ISO 8601 UTC>"
And   une erreur indiquant l'opération, la clé, la cause et l'identifiant de corrélation `app` est journalisée
[F-001.Req-11 - scénario « Donnée stockée corrompue » (mécanisme NF-001, vérifié ici de bout en bout sur la partie)]

Given l'application ouverte sans partie en cours, sur Chromium puis WebKit
When  un groupe joue une partie complète (préparation → distribution → vote → victoire des Civils)
Then  l'écran de fin s'affiche et le résultat est enregistré dans l'historique, sans partie en cours
[Spec F-001, Tests E2E « Partie complète jusqu'à la victoire des Civils (Chromium, WebKit) » ; flux critique « Partie complète »]

Given une partie en cours
When  l'application est fermée puis rouverte (e2e)
Then  la partie reprend à son état
[Spec F-001, Tests E2E « Reprise d'une partie après fermeture »]

## Notes d'architecture
- Reprise : `DepotPartieEnCours` relu à l'ouverture (ARCHITECTURE.md « Accueil : reprise
  automatique ») ; pas de routeur : l'écran découle de l'état restauré. La préparation n'est pas
  persistée (F-001-1) : elle n'est donc pas reprise.
- L'abandon (Req-12) n'est plus dans cette story : livré par F-001-2, garanti dans chaque état par
  F-001-3 et F-001-4 ; indisponible en `Terminee`.
- e2e (`scripts/validate_e2e_convention.sh`) : sélecteurs `getByRole` / `getByTestId`, aucune
  attente fixe ; l'aléatoire n'est pas maîtrisable en e2e, le test lit les rôles révélés à l'écran
  pour choisir qui éliminer, sans `if (isVisible)` qui changerait de chemin.

## Fichiers probablement concernés
- `src/ui/App.tsx` - reprise de chaque état (si un écran manque à la restauration)
- `src/partie/infrastructure/depotPartieEnCours.ts` - restitution de chaque état
- `e2e/partie-complete.spec.ts` - partie complète jusqu'à la victoire des Civils
- `e2e/reprise.spec.ts` - reprise après fermeture
- `docs/specs/critical-flows.md` - colonne « Test e2e (navigateur) » : remplacer « à écrire (F-001) » par les tests cités (`/e2e`)

## Exigences de test
- Cas nominal : reprise au vote du tour 2 avec David éliminé ; reprise depuis chaque état de la machine.
- Cas d'erreur : `partieEnCours` corrompue → accueil, mise de côté, trace journalisée vérifiée.
- Cas limite : reprise en `Terminee` après un quota dépassé (résultat non enregistré, écran de fin
  et « Réessayer » restitués) ; reprise en `DevinetteMrWhite`.
- E2E : partie complète et reprise, verts sur Chromium et WebKit (TM-01 déjà couvert en F-001-2).

## Definition of Done
- [x] Code implémenté et testé (cas nominal + erreur)
- [x] Tests passent (`/test`), e2e exécutés et verts (`/e2e`) : 354 Vitest, 20 Playwright (Chromium, WebKit)
- [x] Revue passée (`/review`) : `docs/audits/2026-12-03-review-f001-6.md`
- [x] Documentation mise à jour si applicable (`/docs-update`) : cases de la spec cochées, `docs/specs/critical-flows.md` cite les tests e2e
- [x] F-001 clôturé dans `docs/backlog.md` une fois les 6 stories livrées

## Lacunes signalées
aucune

## Statut
✅ Livrée le 2026-12-03. Écarts aux « Fichiers probablement concernés » : aucun code de production
à changer (la reprise de chaque état existait depuis F-001-2 à F-001-5) ; tests de reprise par état
et de donnée corrompue dans `src/ui/Reprise.test.tsx` (tests de caractérisation, vus échouer sur
une mutation de `reprendrePartie`) ; e2e dans `e2e/distribution.spec.ts` (partie complète,
reprise en distribution et au vote du tour 2) plutôt que dans deux nouveaux fichiers.
