# ADR 004 - Catégories et niveaux des paires, source du tirage

## Statut

Acceptée - 2026-12-10 (specs F-016 et F-017 ; décisions de l'utilisateur du 2026-12-10, détails
tranchés par l'agent sur délégation, validés par l'utilisateur le 2026-12-11 :
`docs/arbitrages-autonomes.md`).

## Contexte

`docs/ARCHITECTURE.md` reportait les « catégories de mots » à une demande utilisateur. Elle est
arrivée le 2026-12-10 (F-016 : catégories et niveau choisis à la préparation, aucun filtre par
défaut), en même temps qu'une option « Seulement mes paires » (F-017). Les banques intégrées
(`banque-fr.json`, `banque-en.json`) sont des listes de couples de mots ; `PaireDeMots` du domaine
`mots` ne porte que `id` et `mots`.

## Décision

- Chaque paire des banques porte **une catégorie** (11, identifiants communs FR / EN : `animaux`,
  `nourriture`, `objets`, `vetements`, `transports`, `lieux`, `personnages`, `imaginaire`,
  `loisirs`, `nature`, `divers`) et **un niveau** (`facile`, `normal`, `subtil`), dans le fichier
  de la banque ; un test de structure garantit l'étiquetage complet et les volumes minimaux.
- `PaireDeMots` gagne `categorie?` et `niveau?`, **facultatifs** : présents sur la banque, absents
  sur les paires perso. L'identifiant d'une paire est inchangé.
- Le **filtre** (catégories cochées, niveau) est une fonction pure de `mots/domain`, appliquée
  avant le tirage ; filtre actif → paires perso exclues (non classées).
- La **source** du tirage dépend des réglages de la préparation : banque (filtrée ou non) + perso,
  ou perso seules (« Seulement mes paires », filtres ignorés).
- Filtres et option sont des réglages de préparation : champs facultatifs de `ReglagesMemorises`
  (`categories?`, `niveau?`, `seulementMesPaires?`), lecture tolérante, sans montée de
  `schemaVersion` ; « Rejouer » les lit là. `ResultatDePartie` inchangé.

## Conséquences

- La banque est chargée dès l'ouverture de la préparation (compte des paires), toujours à la
  demande et pré-cachée.
- Les paires récentes (50 identifiants) restent valides.
- Ajouter une catégorie ou un niveau impose de modifier le domaine, les catalogues FR / EN et les
  tests de structure ; un identifiant inconnu lu dans les réglages est ignoré.
- `docs/ARCHITECTURE.md` (« Décisions reportées ») est à mettre à jour par `/architect` en renvoyant
  ici.
