# Spec - Catégories et niveau de difficulté des paires (F-016)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-016-categories-niveaux.spec.md` (elle prime sur cette fiche)
**Priorité** : Haute
**Dépendances** : Aucune bloquante. Étiquetage des banques FR (337 paires) et EN (317 paires,
NF-004). À articuler avec F-017 (même étape de préparation).

## Problème
En tant que groupe, je veux adapter les mots au public du soir (enfants, débutants, joueurs
aguerris, thème qui nous plaît), afin que la partie ne soit ni trop facile ni trop obscure :
aujourd'hui la banque intégrée est une seule liste de paires sans thème ni niveau, tirée au hasard.

## Solution cible
Chaque paire de la banque porte une catégorie et un niveau ; à la **préparation de la partie**, le
groupe peut restreindre le tirage à certaines catégories et à un niveau. **Par défaut, aucun
filtre** : on joue sur toutes les paires, comme aujourd'hui.

## Valeur
Une même app pour une soirée en famille et une soirée entre joueurs exigeants.

## Architecture
- Format des banques `src/mots/infrastructure/banque-{fr,en}.json` enrichi (catégorie, niveau),
  lu par `banqueIntegree.ts` ; `PaireDeMots` du domaine inchangée ou étendue (à trancher avec
  `/architect` si le contrat change).
- Filtre pur dans `src/mots/domain/` appliqué avant le tirage (`tirerPaire`).
- Choix mémorisé dans `ReglagesMemorises` (champ optionnel, rétrocompatible), repris par « Rejouer ».

## Prérequis
Étiqueter les ~650 paires des deux banques (travail éditorial, le plus gros poste).

## Flux détaillé
1. Préparation : section « Mots » repliée, résumé « Toutes les paires » par défaut.
2. Le groupe choisit des catégories et/ou un niveau ; le nombre de paires disponibles s'affiche.
3. Filtre trop restrictif (0 paire, ou moins que le seuil) : lancement bloqué avec raison, ou
   retour à toutes les paires (à trancher).

## Ce que ça ne change pas
Le comportement par défaut (aucun filtre), les paires perso (F-002), les règles du jeu, l'historique.

## Hors scope
Étiquetage des paires perso par l'utilisateur (sauf décision contraire, question 4) ; ajout de
nouvelles paires à la banque ; niveau adaptatif selon les parties jouées.

## Accessibilité / i18n
Choix par cases et boutons radio étiquetés ; noms de catégories et de niveaux en clés FR/EN.

## Questions ouvertes (à trancher au `/product-spec`)
1. **Liste des catégories** (animaux, nourriture, objets, lieux, métiers, culture…) : combien,
   lesquelles, identiques en FR et EN ?
2. **2 ou 3 niveaux** (facile / difficile, ou facile / moyen / difficile) ; critère d'un niveau
   (proximité des deux mots, mots rares) ?
3. **Qui étiquette** : proposition générée puis relue par l'utilisateur, ou étiquetage par
   l'utilisateur ? Une paire peut-elle avoir plusieurs catégories ?
4. Les paires perso reçoivent-elles une catégorie / un niveau, ou passent-elles toujours le filtre
   (ou jamais) ?
5. Filtre trop restrictif : seuil minimal de paires et comportement (blocage ou repli) ?
6. Filtre mémorisé d'une partie à l'autre ou remis à « aucun filtre » ?

## Estimation
| Tâche | Effort |
|---|---|
| Format des banques + chargement + garde de structure (tests) | ~2h |
| Étiquetage FR (337 paires) : proposition + relecture | ~3h |
| Étiquetage EN (317 paires) : proposition + relecture | ~3h |
| Domaine : filtre + comptage (tests) | ~1,5h |
| UI préparation : section repliée, compteur, cas limite | ~2h |
| Réglages mémorisés, i18n, e2e, doc (specs F-001/NF-004 amendées) | ~2h |
| **Total** | **~13,5h (L)** |
