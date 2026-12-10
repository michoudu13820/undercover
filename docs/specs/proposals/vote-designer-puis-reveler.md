# Spec - Désigner puis révéler au vote (F-015)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-015-designer-puis-reveler.spec.md` (elle prime sur cette fiche)
**Priorité** : Moyenne
**Dépendances** : Aucune bloquante. Touche l'écran de vote et l'élimination (F-001 Req-6, UX-005),
le Justicier, le Vengeur et Cupidon (F-007, F-011, F-012) ; à ordonner avec UX-012 (même écran).

## Problème
En tant que groupe, je veux un temps de suspense entre « on élimine Léa » et « Léa était… », et
pouvoir revenir sur un mauvais doigt avant que le rôle soit dévoilé : aujourd'hui la confirmation
« Éliminer <nom> ? » OUI révèle aussitôt le rôle ; une erreur de manipulation découverte une
seconde trop tard ne se rattrape plus, le rôle ayant été vu de tous.

## Solution cible
Le vote se fait en deux temps : **désigner** l'éliminé (le joueur est montré, rôle caché), puis
**révéler** son rôle par une action distincte ; jusqu'à la révélation, « Annuler » ramène au vote
sans aucun effet.

## Valeur
Plus de théâtre au moment clé du jeu, et une erreur de saisie qui reste réparable.

## Architecture
- Machine à états de `src/partie/domain/` : état intermédiaire « éliminé désigné, rôle caché »
  entre le vote et l'élimination effective ; l'élimination (et ses effets : devinette, vengeance,
  lien du destin, test de victoire) n'est appliquée qu'à la révélation.
- UI : carte de l'éliminé face cachée (réutilise la grande carte d'UX-005), boutons
  « Révéler son rôle » et « Annuler ».

## Prérequis
Aucun.

## Flux détaillé
1. Vote : toucher un joueur (ou issue d'une égalité tirée au sort / tranchée par le Justicier).
2. Écran « <nom> est désigné(e) » : rôle caché ; « Révéler son rôle » / « Annuler ».
3. Annuler → retour au vote, aucun changement (historique, tours, ordre de parole intacts).
4. Révéler → rôle dévoilé (UX-005), puis enchaînement actuel (devinette, vengeance, destin, victoire).

## Ce que ça ne change pas
Les règles du vote (RG-5), le barème, l'historique ; les effets des rôles spéciaux, seulement
décalés à la révélation.

## Hors scope
Vote secret ou dépouillement (écarté par l'ADR 001) ; animation sonore de la révélation (F-022).

## Accessibilité / i18n
Focus placé sur « Révéler son rôle » ; annonce du rôle en région `aria-live` ; clés FR/EN.

## Questions ouvertes (à trancher au `/product-spec`)
1. La confirmation « Éliminer <nom> ? » OUI / NON actuelle est-elle **remplacée** par l'étape
   « désigné » (un seul écran de garde) ou conservée en plus ?
2. Après un **tirage au sort d'égalité**, « Annuler » refait-il un tirage, ramène-t-il au vote, ou
   est-il interdit (le hasard a parlé) ? Même question quand le Justicier a tranché.
3. La **victime du Vengeur** et le **lié de Cupidon** passent-ils aussi par « désigner puis
   révéler », ou seulement l'éliminé du vote ?
4. Comportement par défaut ou option de préparation ?

## Estimation
| Tâche | Effort |
|---|---|
| Domaine : état « désigné », annulation, effets déplacés à la révélation (tests) | ~2h |
| UI : écran désigné / révéler / annuler, focus et aria-live | ~1,5h |
| Cas égalité, Justicier, Vengeur, Cupidon (tests) | ~1,5h |
| i18n, e2e (flux critique du vote), doc (F-001 Req-6, F-007 amendées) | ~1h |
| **Total** | **~6h (S/M)** |
