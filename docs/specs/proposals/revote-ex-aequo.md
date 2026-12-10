# Spec - Revote entre les ex aequo (F-019)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-019-revote-ex-aequo.spec.md` (elle prime sur cette fiche)
**Priorité** : Moyenne
**Dépendances** : **Amende l'ADR 001 et RG-5** (`docs/CONTEXT.md`) : « égalité → tirage au sort
parmi les ex aequo » devient le comportement par défaut, le revote une option. À ordonner avec
UX-012 (barre fixe de l'égalité, même écran) ; interaction avec le Justicier (F-007-2).

## Problème
En tant que groupe, je veux pouvoir départager une égalité par un nouveau débat suivi d'un vote
entre les seuls ex aequo, comme dans la règle de table que beaucoup pratiquent, afin que
l'élimination reste une décision du groupe : aujourd'hui une égalité est toujours tranchée par le
hasard (ou par le Justicier), ce que certains groupes vivent comme arbitraire.

## Solution cible
Une **option choisie au lancement de la partie** (préparation) : « Égalité : revote entre les ex
aequo ». Option désactivée = **tirage au sort, comportement par défaut inchangé**.

## Valeur
Respecte la variante de règle des groupes qui la jouent, sans changer le jeu des autres.

## Architecture
- Option de partie dans le domaine `partie` (comme les rôles spéciaux), mémorisée dans
  `ReglagesMemorises` (champ optionnel rétrocompatible) et reprise par « Rejouer ».
- Machine à états : branche « revote » à l'égalité - le vote suivant ne propose que les ex aequo.
- Historique : le contrat `ResultatDePartie` n'a pas besoin du détail du revote (à confirmer :
  marqueur d'option comme `cumulRolesSpeciaux` ?) ; à valider avec `/architect` s'il change.

## Prérequis
Arbitrage consigné dans `docs/CONTEXT.md` (questions tranchées) et amendement de l'ADR 001 et de
RG-5 au `/product-spec`.

## Flux détaillé
1. Préparation : option « Revote entre les ex aequo » (décochée par défaut).
2. Vote → « Égalité », sélection des ex aequo (inchangé).
3. Option active : consigne « Débattez puis revotez entre : A, B » ; écran de vote restreint aux
   ex aequo. Option inactive : tirage au sort (inchangé).
4. Nouvelle égalité au revote : voir questions.

## Ce que ça ne change pas
Le comportement par défaut (tirage), le barème, l'ordre de parole (F-009), la révélation du rôle.

## Hors scope
Vote secret ; nombre de revotes paramétrable.

## Accessibilité / i18n
Consigne visible sans défiler (cf. UX-008, UX-012) ; clés FR/EN.

## Questions ouvertes (à trancher au `/product-spec`)
1. **Égalité au revote** : tirage au sort, second revote, ou personne n'est éliminé ce tour ?
2. **Justicier en jeu** avec l'option active : le Justicier tranche-t-il d'emblée (priorité au
   rôle spécial), ou seulement en cas de nouvelle égalité au revote ?
3. Y a-t-il un nouveau **tour de parole** (les ex aequo se défendent) avant le revote, et qui
   parle en premier ?
4. L'option est-elle consignée dans l'historique (détail de la partie) ?

## Estimation
| Tâche | Effort |
|---|---|
| Domaine : option, branche revote, égalité au revote, Justicier (tests) | ~2,5h |
| Réglages mémorisés + Rejouer (tests) | ~1h |
| UI : option en préparation, consigne et vote restreint | ~1,5h |
| i18n, e2e, doc (ADR 001, RG-5, F-001 Req-6, F-007 amendés) | ~1h |
| **Total** | **~6h (S/M)** |
