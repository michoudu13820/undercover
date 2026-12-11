# ADR 001 - Règles du jeu Undercover retenues

## Statut

Acceptée - 2026-12-02 (questionnement `/product-spec` F-001).

## Contexte

Undercover existe en plusieurs variantes (nombre de rôles, vote, Mr. White, points). L'app joue
sur un seul téléphone partagé : certaines variantes (vote secret) y sont lourdes. Il fallait fixer
une règle unique pour spécifier et tester la machine à états de la partie.

## Décision

- 3 à 20 joueurs. Répartition proposée : 3-4 → 1 Undercover ; 5-6 → 1 + 1 Mr. White ; 7-10 → 2 + 1 ;
  11-15 → 3 + 1 ; 16-20 → 4 + 2. Réglable avant le lancement : au moins 1 infiltré et au moins
  2 Civils ; plus de Civils que d'infiltrés n'est qu'un conseil (amendé le 2026-12-07, F-008 ;
  d'abord « strictement plus de Civils que d'infiltrés », bloquant).
- Distribution : chaque joueur choisit une carte face cachée et y découvre son mot, sans
  confirmation d'identité ; « Je confirme, je suis bien <nom> » (OUI / NON) ne sert plus qu'à
  revoir son mot pendant la partie (amendé le 2026-12-11, voir l'amendement plus bas ; d'abord
  « Révélation du mot après la confirmation « Je confirme, je suis bien <nom> » (OUI / NON) »).
- Au 1er tour, l'app tire au sort le premier joueur à parler (jamais Mr. White) ; aux tours
  suivants, c'est le voisin de gauche de l'éliminé au vote (joueur en vie suivant dans la liste,
  Mr. White compris) ; puis l'ordre de la liste (amendé le 2026-12-07, F-009 ; d'abord un tirage à
  chaque tour).
- Vote **collectif à voix haute** ; l'éliminé est désigné dans l'app avec confirmation. Égalité :
  tirage au sort parmi les ex aequo sélectionnés.
- Mr. White éliminé saisit le mot des Civils ; comparaison sans casse, accents ni espaces autour ;
  juste → il gagne seul.
- Victoire : Civils quand aucun infiltré n'est en vie ; Infiltrés quand il ne reste qu'1 Civil.
- Points : Civils gagnants 2 chacun, éliminés compris ; Infiltrés gagnants : 10 par Undercover en
  vie, 6 par Mr. White en vie, 0 pour un infiltré éliminé ; Mr. White seul gagnant : 6 ; perdants 0.
- Historique : 200 parties au plus, la plus ancienne supprimée au-delà.

## Conséquences

- Pas d'écran de vote secret ni de dépouillement : moins d'écrans, partie plus rapide.
- Le classement est entièrement calculable à partir des résultats enregistrés (ADR implicite de
  l'architecture : classement dérivé de l'historique).
- Changer une règle impose de modifier la spec F-001 et ses tests de domaine.

## Amendement du 2026-12-10 : revote entre les ex aequo (F-019)

Décisions de l'utilisateur du 2026-12-10 (option au lancement, tirage au sort par défaut) ; détails
tranchés par l'agent sur délégation, validés par l'utilisateur le 2026-12-11 (`docs/arbitrages-autonomes.md`, spec
`docs/specs/details/METIER/F-019-revote-ex-aequo.spec.md`) :
- Égalité : **tirage au sort parmi les ex aequo par défaut** (inchangé). Une option de préparation,
  « Revote entre les ex aequo », décochée par défaut, mémorisée et reprise par « Rejouer », la
  remplace pour toute la partie : les ex aequo se défendent à tour de rôle (consigne, pas de tour
  géré par l'app), puis le groupe revote à voix haute entre eux seuls.
- **Un seul revote** : une nouvelle égalité au revote est départagée par tirage au sort parmi les
  ex aequo du revote.
- **Justicier en vie** (ADR 002) : il tranche d'emblée, option ou non ; le revote ne remplace que
  le tirage.
- L'éliminé au revote est un éliminé au vote (ordre de parole F-009, effets des rôles spéciaux).
- Forme des données : `Partie.revoteExAequo?: true`, ex aequo du revote dans l'état `vote`,
  `ReglagesMemorises.revoteExAequo?` ; `ResultatDePartie` inchangé.

## Amendement du 2026-12-10 : désigner puis révéler (F-015)

Arbitrage de l'agent sur délégation de l'utilisateur, validé par l'utilisateur le 2026-12-11
(`docs/arbitrages-autonomes.md`,
spec `docs/specs/details/METIER/F-015-designer-puis-reveler.spec.md`) :
- « L'éliminé est désigné dans l'app avec confirmation » devient : l'éliminé du vote (vote,
  revote, tirage d'égalité, choix du Justicier) est **désigné**, rôle caché, puis son rôle est
  **révélé** par un geste distinct ; la désignation **remplace** la confirmation « Éliminer
  <nom> ? » (même nombre d'appuis) et s'annule sans effet avant la révélation. L'élimination et
  ses effets n'ont lieu qu'à la révélation.
- La cible du Vengeur garde sa confirmation ; le lié de Cupidon reste emporté sans choix (ADR 002).

## Amendement du 2026-12-11 : distribution par carte, sans confirmation d'identité

Alignement de l'ADR sur des décisions de l'utilisateur déjà appliquées par la spec F-001 et le
code (`src/partie/domain/partie.ts`, `src/ui/ecrans/Distribution.tsx`,
`src/ui/composants/TuilesJoueurs.tsx`), signalé par la passe de cohérence du 2026-12-11
(`docs/audits/2026-12-11-docs-update.md`) :
- **Décision du 2026-12-03** (F-001 Req-4) : l'app n'attribue aucun rôle ; chaque joueur choisit
  une carte face cachée, découvre son mot puis la recache. Pas de confirmation « Je confirme, je
  suis bien <nom> » à la distribution.
- **Décisions du 2026-12-07** (F-010, UX-011) : ordre de choix des cartes tiré au sort au
  lancement ; à chaque joueur, une pop-up affiche son prénom et « C'est moi », qui seule la ferme
  et active les cartes.
- La confirmation « Je confirme, je suis bien <nom> » (OUI / NON) est gardée pour **revoir son
  mot** pendant le tour de parole (F-001 Req-13, décision du 2026-12-03).
