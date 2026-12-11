# ADR 003 - Renommer ou fusionner un joueur : réécriture de l'historique

## Statut

Acceptée - 2026-12-10 (décision de l'utilisateur ; détails tranchés par l'agent sur délégation,
validés par l'utilisateur le 2026-12-11 : `docs/arbitrages-autonomes.md`, spec F-023).

## Contexte

Le classement (F-004) regroupe les parties d'un joueur par son nom, sans casse ni accents. Un
même joueur saisi sous deux noms (« Max », « Maxime », faute de frappe) fait deux lignes ; le seul
recours était d'effacer l'historique. Deux options étaient ouvertes (fiche
`docs/specs/proposals/renommer-fusionner-joueur.md`) :

- **table d'alias** stockée à part (nom → nom canonique), appliquée au calcul du classement :
  historique intact, réversible, mais une donnée de plus à stocker, exporter, importer et
  appliquer partout (historique, bilan de soirée F-020, statistiques F-021) ;
- **réécriture** des noms dans l'historique : une seule source de vérité, rien à appliquer
  ailleurs, mais irréversible.

## Décision

- **Réécriture de l'historique**, pas de table d'alias. Renommer ou fusionner remplace, dans
  chaque `ResultatDePartie.joueurs[].nom` dont la clé (nom sans casse ni accents) est celle du
  joueur visé, le nom par le nouveau nom (renommage) ou par celui de la cible (fusion).
- La **liste des joueurs mémorisés** est réécrite de la même façon (doublons de clé retirés).
- **Garde-fous** : confirmation explicite qui dit le nombre de parties modifiées et le caractère
  définitif ; **export proposé avant** (« Exporter d'abord », NF-005) ; fusion **refusée** si les
  deux joueurs figurent dans une même partie (deux personnes réelles).
- **Écriture tout ou rien** de l'historique (une écriture, après validation par la garde) ;
  identifiants de parties et de joueurs jamais modifiés.
- Aucune annulation dans l'app : l'export fait avant est le filet.

## Conséquences

- Contrat `ResultatDePartie` (ADR 002) inchangé ; pas de nouvelle clé de stockage ni de montée de
  `schemaVersion` ; format d'export inchangé (il porte les noms réécrits).
- Classement, historique, bilan de soirée et statistiques n'ont rien à appliquer : ils lisent
  l'historique.
- Importer une sauvegarde antérieure ne défait pas la réécriture des parties déjà présentes (même
  identifiant, non réimportées) ; les parties absentes arrivent avec leurs anciens noms.
- Séparer après coup deux homonymes regroupés reste impossible (hors périmètre).
- La clé de joueur doit avoir une seule implémentation partagée (classement, partie, F-023).
