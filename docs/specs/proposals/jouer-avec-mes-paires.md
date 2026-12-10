# Spec - Jouer uniquement avec mes paires (F-017)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-017-seulement-mes-paires.spec.md` (elle prime sur cette fiche)
**Priorité** : Haute
**Dépendances** : F-002 (paires perso, livré). À articuler avec F-016 (filtre de la banque à la
même étape de préparation).

## Problème
En tant que groupe qui a saisi ses propres paires (blagues internes, thème d'anniversaire), je veux
jouer **seulement** avec elles, afin que la soirée reste sur notre thème : aujourd'hui elles sont
mêlées aux ~330 paires de la banque intégrée (F-002 Req-3) et ne sortent qu'au hasard, rarement.

## Solution cible
À la préparation, une option « Uniquement mes paires » restreint le tirage aux paires perso.

## Valeur
Rend les paires perso réellement jouables : l'effort de saisie se voit dès la première partie.

## Architecture
- `src/mots/application/chargerCandidates.ts` : la source des candidates dépend de l'option
  (banque + perso aujourd'hui ; perso seules avec l'option).
- Option mémorisée avec les réglages de la dernière partie (`ReglagesMemorises`, champ optionnel
  rétrocompatible), reprise par « Rejouer ».
- Anti-répétition (`depotPairesRecentes`) : à revoir pour un petit ensemble de paires.

## Prérequis
Aucun.

## Flux détaillé
1. Préparation : l'option n'apparaît (ou n'est active) que s'il existe des paires perso.
2. Option cochée → tirage parmi les paires perso seulement.
3. Toutes les paires perso jouées récemment : comportement à trancher (voir questions).

## Ce que ça ne change pas
Le comportement par défaut (banque + perso), l'écran « Mes paires », le format de stockage des
paires perso, les règles du jeu.

## Hors scope
Listes de paires multiples ou nommées ; partage de paires par lien (F-018, écarté le 2026-12-10).

## Accessibilité / i18n
Case à cocher étiquetée, raison affichée si désactivée ; clés FR/EN.

## Questions ouvertes (à trancher au `/product-spec`)
1. **Nombre minimum** de paires perso pour activer l'option (1 ? 3 ?) ; option masquée ou grisée
   avec raison en dessous ?
2. **Paires épuisées** : quand toutes ont été jouées récemment, on recommence le cycle (répétition
   assumée) ou on prévient le groupe ?
3. L'option est-elle mémorisée d'une partie à l'autre, ou revient-elle décochée ?
4. Interaction avec F-016 : avec « Uniquement mes paires », les filtres catégorie/niveau sont
   ignorés (paires perso non étiquetées) ?

## Estimation
| Tâche | Effort |
|---|---|
| Application : source des candidates selon l'option, anti-répétition (tests) | ~1,5h |
| Réglages mémorisés + Rejouer (tests) | ~1h |
| UI préparation : option, état désactivé et raison | ~1h |
| i18n, e2e, doc (spec F-002 amendée) | ~1h |
| **Total** | **~4,5h (S)** |
