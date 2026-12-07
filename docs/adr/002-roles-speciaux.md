# ADR 002 - Rôles spéciaux (Fantôme, Vengeur, Justicier)

## Statut

Acceptée - 2026-12-04 (spec F-007 ; les 16 questions ouvertes validées par l'utilisateur telles que
recommandées).

## Contexte

L'utilisateur veut des rôles spéciaux optionnels, qui s'ajoutent au camp d'un joueur sans le
remplacer. Ils amendent deux règles de l'ADR 001 (égalité, moment du test de victoire) et changent
la forme de la partie enregistrée et du résultat publié.

## Décision

Règles :
- Option au lancement, désactivée par défaut ; activée, Fantôme, Vengeur et Justicier cochés,
  chacun décochable, au moins un coché. Un exemplaire par rôle coché, un rôle spécial par joueur au
  plus, aucun minimum de joueurs en plus des 3 de l'ADR 001.
- Le rôle spécial est posé au hasard sur une carte au lancement ; le joueur le découvre avec son
  mot. Le Vengeur n'est jamais posé sur une carte Mr. White.
- Révélé à tous : quand le Justicier tranche, à l'élimination (avec le camp), à la fin.
- Fantôme : éliminé, il vote encore à voix haute, ne parle plus ; l'app le rappelle au vote.
- Justicier en vie : il choisit l'éliminé parmi les ex aequo à la place du tirage, même s'il en
  fait partie ; éliminé, retour au tirage. Il reste affiché comme Justicier une fois révélé.
- Vengeur éliminé : il peut (facultatif) éliminer un joueur en vie ; la cible Mr. White fait sa
  devinette. Le test de victoire a lieu après la vengeance, une seule fois.
- Barème inchangé ; le résultat garde le rôle spécial de chaque joueur et les éliminations faites
  par le Vengeur ; « Rejouer » reprend les rôles spéciaux retenus.

Forme des données (lecture tolérante, sans montée de `schemaVersion`) :
- `Carte.roleSpecial?`, `Partie.rolesSpeciaux?` (rôles retenus au lancement),
  `Partie.justicierRevele?`, `Elimination.parVengeur?` : champs facultatifs ; absents, la partie se
  joue comme avant F-007. Une partie enregistrée avant F-007 se lit donc telle quelle.
- États : `vote.exAequo?` (choix du Justicier en attente) et nouvel état `vengeance { vengeurId }`.
- `ResultatDePartie` : `joueurs[].roleSpecial?`, `eliminations[].parVengeur?`, facultatifs ; une
  valeur hors liste est refusée par les gardes du stockage et de l'import.

## Conséquences

- Les specs F-001 (Req-6, Req-8) renvoient à F-007 quand l'option est active.
- Aucune migration : un champ absent vaut « aucun rôle spécial ».
- Le vote du Fantôme reste une règle orale (ADR 001 : l'app ne décompte pas les voix).

## Amendement du 2026-12-07 : Cupidon (F-011)

Demande et arbitrages de l'utilisateur du 2026-12-07 (story
`docs/specs/stories/F-011-cupidon.story.md`) :
- Quatrième rôle spécial, **Cupidon**, posé sur **2 cartes** tirées au hasard, tout camp : les deux
  joueurs qui les tirent sont liés par le destin. Chacun le découvre sur sa carte, avec le nom de
  l'autre (ou, si l'autre n'a pas encore choisi sa carte, l'invitation à revoir sa carte au tour de
  parole).
- Un lié éliminé (vote, Vengeur) emporte l'autre, au même tour, « par le destin » ; un Mr. White
  emporté fait sa devinette. Ordre : élimination → devinette éventuelle → élimination du lié →
  devinette éventuelle → vengeance éventuelle → un seul test de victoire.
- Toujours un seul rôle spécial par joueur (Q-3) : un lié n'est jamais Vengeur, Fantôme ni
  Justicier. Le cumul est une demande à part (F-012, backlog).
- Les rôles cochés ne doivent pas demander plus de cartes que de joueurs (Cupidon compte pour
  deux) : sinon « Lancer » est refusé, raison affichée. Cela remplace « aucun minimum en plus de
  RG-1 » quand Cupidon est coché.
- Victoire par camp inchangée ; le premier à parler reste le voisin de l'éliminé au vote (F-009),
  l'élimination par le destin ne compte pas.

Forme des données (lecture tolérante, sans montée de `schemaVersion`) : `RoleSpecial` gagne
`'cupidon'` ; `Elimination.parDestin?` et `ResultatDePartie.eliminations[].parDestin?`,
facultatifs, refusés par les gardes s'ils valent autre chose que `true`.

## Amendement du 2026-12-07 : cumul des rôles spéciaux (F-012)

Arbitrages de l'utilisateur du 2026-12-07 (story
`docs/specs/stories/F-012-cumul-roles-speciaux.story.md`) ; Q-3 devient une option :
- Case « Cumuler les rôles spéciaux », décochée par défaut, affichée quand les rôles spéciaux sont
  activés ; mémorisée et reprise par « Rejouer ». Cochée, la limite « pas plus de cartes à rôle
  spécial que de joueurs » (F-011) ne s'applique plus.
- Placement avec cumul : chaque rôle sur une carte tirée au hasard parmi toutes celles qui ne
  l'ont pas déjà ; Cupidon sur 2 cartes différentes ; Vengeur jamais sur une carte Mr. White.
- Révélation : tous les rôles d'un joueur à son élimination et à la fin ; le Justicier qui tranche
  ne révèle que le Justicier.
- Ordre : élimination → devinette éventuelle → vengeance si l'éliminé est le Vengeur → liés encore
  en vie des éliminés du tour, dans l'ordre des éliminations (chacun avec sa devinette et, s'il est
  le Vengeur, sa vengeance) → un seul test de victoire.

Forme des données (lecture tolérante, sans montée de `schemaVersion`) : `Carte.roleSpecial?` garde
le premier rôle, `Carte.autresRolesSpeciaux?` les suivants ; même forme pour
`ResultatDePartie.joueurs[]` ; `Partie.cumulRolesSpeciaux?: true`,
`ResultatDePartie.cumulRolesSpeciaux?: true`, `ReglagesMemorises.cumulRolesSpeciaux?: boolean`.
