# Spec - Écran Réglages (F-022)

**Statut** : Spécifiée le 2026-12-10, questions tranchées (décisions de l'utilisateur du 2026-12-10, le reste par l'agent sur délégation, à relire : `docs/arbitrages-autonomes.md`) - spec `docs/specs/details/METIER/F-022-ecran-reglages.spec.md` (elle prime sur cette fiche)
**Priorité** : Faible
**Dépendances** : Aucune bloquante. Reprend la langue (NF-004) et le thème, aujourd'hui dans la
topbar. Accueillerait le bouton d'installation et l'état de protection des données (F-024).

## Problème
En tant que joueur, je veux régler l'app à mon confort (langue, thème, texte plus grand, moins
d'animations, sons et vibrations) au même endroit : aujourd'hui langue et thème sont deux boutons
de la topbar, la taille du texte dépend du seul réglage du téléphone, les animations du seul
`prefers-reduced-motion` du système, et il n'existe ni son ni vibration.

## Solution cible
Un écran Réglages, ouvert depuis l'accueil, réunissant : langue, thème (clair / sombre / système),
taille du texte, animations (système / réduites), sons et vibrations (activés / coupés).

## Valeur
Confort et accessibilité pour les joueurs qui lisent mal sur un petit écran ou que le mouvement
gêne, sans dépendre des réglages système de chaque téléphone.

## Architecture
- Réglages d'affichage persistés en localStorage (port dédié dans `src/partage/` ou contexte
  `ui`), appliqués par classes / variables CSS (`src/styles/tokens.css`).
- Sons et vibrations : **nouvelle capacité** (aucun aujourd'hui) - ports `Son` / `Vibreur`
  inertes en test ; `navigator.vibrate` absent sur iOS Safari (réglage alors masqué ou sans effet).
- Moments sonores à définir (révélation, élimination, victoire).

## Prérequis
Fichiers audio libres de droits (licence permissive) si les sons sont retenus.

## Flux détaillé
1. Accueil → « Réglages ».
2. Chaque changement s'applique immédiatement et est mémorisé.

## Ce que ça ne change pas
Les règles du jeu, les données de partie ; par défaut, l'app suit les réglages du système comme
aujourd'hui.

## Hors scope
Thèmes de couleurs personnalisés, choix de sons, réglages par joueur.

## Accessibilité / i18n
Impact WCAG positif (1.4.4 redimensionnement du texte, 2.3.3 animations) : la mise en page doit
tenir à 200 % de texte ; libellés en clés FR/EN.

## Questions ouvertes (à trancher au `/product-spec`)
1. Langue et thème **quittent la topbar** pour les Réglages, ou y restent en raccourci ?
2. Taille du texte : combien de crans (normal / grand / très grand) ?
3. **Sons et vibrations** : les ajouter vraiment (nouvelle capacité, fichiers audio, poids hors
   ligne) ou reporter ? Quels moments du jeu ?
4. Animations : « réduites » seulement, ou aussi « forcées » quand le système les réduit ?
5. Les réglages sont-ils inclus dans la sauvegarde export / import (NF-005) ?

## Estimation
| Tâche | Effort |
|---|---|
| Port de réglages + persistance + application CSS (tests) | ~2h |
| Écran Réglages, langue et thème déplacés | ~1,5h |
| Taille du texte : variables et vérification des écrans à 200 % | ~2h |
| Animations réduites forcées | ~0,5h |
| Sons et vibrations (si retenus) : ports, fichiers, déclencheurs | ~2,5h |
| i18n, e2e, doc | ~1h |
| **Total** | **~9,5h (M/L)** |
