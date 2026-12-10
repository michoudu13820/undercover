# Spec - Bilan de soirée (F-020)

**Statut** : Spécifiée le 2026-12-10, questions tranchées - spec `docs/specs/details/METIER/F-020-bilan-de-soiree.spec.md` (elle prime sur cette fiche)
**Priorité** : Haute
**Dépendances** : Aucune bloquante (dérivé de l'historique F-003, barème F-004). Profite de F-023
(noms fusionnés) mais ne l'attend pas.

## Problème
En tant que groupe qui enchaîne plusieurs parties dans la soirée, je veux savoir qui mène **ce
soir**, afin de désigner un vainqueur de la soirée : aujourd'hui le classement (F-004) cumule
toutes les parties depuis l'installation, les scores d'il y a trois semaines écrasent ceux du
jour et les joueurs de passage n'y figurent qu'avec leurs anciennes parties.

## Solution cible
Un classement limité aux parties de la soirée en cours (points, parties, victoires), avec un podium
et quelques faits marquants, consultable à tout moment entre deux parties et en fin de soirée.

## Valeur
Donne un enjeu à la soirée entière, pas seulement à chaque partie : c'est le moment « qui a gagné
ce soir ? » que le groupe cherche aujourd'hui de tête.

## Architecture
- Calcul pur dans `src/classement/domain/` : filtrer l'historique sur la soirée, puis réutiliser
  `calculerClassement` (même barème, même clé de joueur, mêmes ex aequo). Rien de nouveau n'est
  stocké si la soirée se déduit des dates (voir questions).
- Faits marquants calculés depuis `ResultatDePartie` (camp gagnant, éliminations, devinette de
  Mr. White, rôles spéciaux) : aucun changement du contrat (ADR 002) attendu.
- UI : écran ou onglet dans `src/ui/ecrans/` ; accès depuis l'accueil et l'écran de fin.

## Prérequis
Aucun ; l'historique contient déjà dates, joueurs, rôles et camp gagnant.

## Flux détaillé
1. Accueil (ou fin de partie) → « Bilan de la soirée ».
2. L'app sélectionne les parties de la soirée en cours et calcule le classement de la soirée.
3. Affichage : podium (3 premiers), tableau complet, faits marquants (ex. « 3 victoires
   d'Undercover d'affilée », « Mr. White a deviné 2 fois »).
4. Aucune partie ce soir : message et lien vers le classement général.

## Ce que ça ne change pas
Le classement général (F-004), le barème (RG-8), l'historique et son format de stockage.

## Hors scope
Partage du bilan hors de l'appareil (image, lien) - RG-9 ; statistiques par joueur sur la durée
(F-021) ; soirées nommées ou archivées.

## Accessibilité / i18n / vie privée
Podium lisible sans la couleur seule (rang en texte) ; textes en clés FR/EN ; aucune donnée ne
quitte l'appareil.

## Questions tranchées (utilisateur, 2026-12-10)
1. **Soirée** : parties enchaînées sans pause de plus de 6 heures (minuit ne coupe pas) ; soirée
   en cours = la plus récente, si sa dernière partie date de 6 heures au plus.
2. **Affichage** : onglet « Ce soir » / « Depuis toujours » dans l'écran Classement, plus un
   raccourci « Bilan de la soirée » à la relance d'une partie (fin et préparation), avec retour
   exactement là où l'on était.
3. **Faits marquants** : meilleur infiltré, plus longue série de victoires, Mr. White devin ; pas
   les rôles spéciaux ; un fait sans donnée n'est pas affiché.
4. **Sur demande uniquement** : jamais affiché d'office à l'écran de fin.

Points restés ouverts, tranchés par la recommandation la plus simple : section Notes de la spec
(« Choix proposés puis validés par l'utilisateur le 2026-12-10 »).

## Estimation
| Tâche | Effort |
|---|---|
| Domaine : découpage en soirée + classement de la soirée (tests) | ~2h |
| Domaine : faits marquants (tests) | ~2h |
| UI : écran/onglet, podium, état vide, accès depuis accueil et fin | ~2h |
| i18n FR/EN, e2e, doc (spec, critical-flows si flux critique) | ~1,5h |
| **Total** | **~7,5h (M)** |
