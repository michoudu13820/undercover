# Spec - Renommer / fusionner un joueur dans le classement (F-023)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-023-renommer-fusionner-joueur.spec.md` (elle prime sur cette fiche)
**Priorité** : Moyenne
**Dépendances** : F-004 (livré). Décision de stockage à prendre avec `/architect` (alias ou
réécriture de l'historique, effet sur l'export / import NF-005 et le contrat de l'ADR 002).

## Problème
En tant que groupe, je veux corriger un joueur saisi sous deux noms (« Max » et « Maxime », une
faute de frappe), afin que ses points soient réunis : aujourd'hui le classement identifie un joueur
par son nom sans casse ni accents (F-001 Req-1) ; deux orthographes font deux lignes, sans recours
autre qu'effacer tout l'historique.

## Solution cible
Depuis le classement, renommer un joueur ou fusionner deux lignes en une ; le classement (et
l'historique affiché) en tient compte.

## Valeur
Un classement juste, sans sacrifier l'historique pour une faute de frappe.

## Architecture
Deux options, à arbitrer (ADR si retenue) :
- **Table d'alias** stockée à part (nom → nom canonique), appliquée par `calculerClassement` :
  historique intact, réversible ;
- **réécriture** des noms dans l'historique : plus simple à lire, irréversible.

## Prérequis
Arbitrage d'architecture (alias ou réécriture).

## Flux détaillé
1. Classement → joueur → « Renommer » (saisie) ou « Fusionner avec… » (choix d'une autre ligne).
2. Confirmation explicite (« Les parties de Max seront comptées pour Maxime »).
3. Classement recalculé ; la liste des joueurs mémorisés suit.

## Ce que ça ne change pas
Le barème, les règles, le nombre de parties enregistrées.

## Hors scope
Séparer après coup deux personnes homonymes dans une même ligne (sauf si les alias le permettent :
question 3) ; profils de joueurs avec avatar.

## Accessibilité / i18n
Confirmations au clavier et au lecteur d'écran ; clés FR/EN.

## Questions ouvertes (à trancher au `/product-spec`)
1. **Alias ou réécriture** de l'historique (réversible ou non) ?
2. Fusion de deux joueurs **présents dans une même partie** (deux personnes réelles) : interdite ?
3. Une fusion peut-elle être **défaite** ?
4. Le renommage s'applique-t-il aussi à la liste des joueurs mémorisés de la préparation, et à
   l'export / import ?

## Estimation
| Tâche | Effort |
|---|---|
| Arbitrage d'architecture (alias / réécriture) | ~0,5h |
| Domaine : alias ou réécriture, cas même partie (tests) | ~2h |
| Stockage + export / import (tests) | ~1,5h |
| UI : renommer, fusionner, confirmations | ~2h |
| i18n, e2e, doc (F-004, NF-005 amendées) | ~1h |
| **Total** | **~7h (M)** |
