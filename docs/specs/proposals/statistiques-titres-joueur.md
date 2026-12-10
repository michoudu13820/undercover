# Spec - Statistiques et titres par joueur (F-021)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-021-statistiques-titres-joueur.spec.md` (elle prime sur cette fiche)
**Priorité** : Faible
**Dépendances** : F-003 / F-004 (livrés). Bénéficie de F-023 (fusion de noms) pour des stats
justes ; partage le calcul des faits marquants avec F-020.

## Problème
En tant que joueur régulier, je veux voir mon parcours (parties jouées, victoires par camp, fois
Undercover, Mr. White qui devine…) et des titres amusants, afin d'alimenter les taquineries de la
soirée : aujourd'hui le classement (F-004) ne donne que points, parties et victoires.

## Solution cible
Toucher un joueur du classement ouvre sa fiche : statistiques détaillées dérivées de l'historique
et titres décernés (ex. « Maître de l'infiltration », « Toujours suspecté », « Devin »).

## Valeur
Donne une mémoire au groupe et relance l'envie de rejouer.

## Architecture
- Calcul pur dans `src/classement/domain/` à partir de l'historique (rien de stocké, comme le
  classement) ; même clé de joueur que `calculerClassement`.
- Titres : règles déclaratives (seuil, ex aequo) testées une à une.
- UI : fiche joueur depuis l'écran Classement.

## Prérequis
Aucun.

## Flux détaillé
1. Classement → toucher un joueur.
2. Fiche : parties, victoires (par camp), rôles tenus, éliminé au 1er tour, devinettes de
   Mr. White réussies, rôles spéciaux joués, titres obtenus.

## Ce que ça ne change pas
Le classement, le barème, l'historique et son format.

## Hors scope
Comparaison entre joueurs, graphiques, partage hors de l'appareil (RG-9).

## Accessibilité / i18n
Titres et libellés en clés FR/EN (accords, élision) ; statistiques en liste lisible au lecteur
d'écran.

## Questions ouvertes (à trancher au `/product-spec`)
1. **Données manquantes dans l'historique ancien** : les parties d'avant F-007 n'ont pas de rôle
   spécial, les éliminations d'avant F-011/F-012 pas de `parDestin` ; stats calculées sur ce qui
   existe (avec mention) ou seulement sur les parties complètes ?
2. **Liste des titres** et leurs seuils (combien de parties minimum pour être éligible) ?
3. Titres exclusifs (un seul détenteur, le meilleur) ou cumulables ?
4. Historique plafonné à 200 parties (ADR 001) : les stats « depuis toujours » le sont aussi -
   à afficher ?

## Estimation
| Tâche | Effort |
|---|---|
| Domaine : statistiques par joueur (tests, historique ancien compris) | ~2h |
| Domaine : titres et seuils (tests) | ~2h |
| UI : fiche joueur depuis le classement | ~2h |
| i18n, e2e, doc (spec F-004 amendée) | ~1h |
| **Total** | **~7h (M)** |
