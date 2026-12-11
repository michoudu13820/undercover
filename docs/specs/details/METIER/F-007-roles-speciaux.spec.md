---
id: F-007
title: Rôles spéciaux (Fantôme, Vengeur, Justicier)
category: Metier
priority: Should-Have
complexity: Complexe
status: Livré
depends_on: [F-001, F-003, F-004, NF-004, NF-005]
---

# F-007 — Rôles spéciaux : Fantôme, Vengeur, Justicier

## Contexte

- Situation actuelle : chaque joueur a un seul rôle, son camp (Civil, Undercover ou Mr. White),
  porté par la carte face cachée qu'il choisit à la distribution (F-001 Req-2, Req-4). Le vote est
  collectif, à voix haute ; l'app enregistre seulement l'éliminé, et départage une égalité par
  tirage au sort (ADR 001, F-001 Req-6).
- Problème identifié : le groupe veut varier les parties avec des rôles spéciaux, optionnels,
  qui s'ajoutent au camp d'un joueur sans le remplacer (demande utilisateur du 2026-12-04) :
  - le **Fantôme** peut voter même après avoir été éliminé ;
  - le **Vengeur**, une fois éliminé, et si ce n'est pas Mr. White, peut éliminer quelqu'un ;
  - le **Justicier** tranche en cas d'égalité.
- Fixé par l'utilisateur : option choisie au lancement ; rôle spécial attribué avec la carte que le
  joueur tire ; les autres joueurs ne savent pas qui l'a jusqu'à ce qu'il doive se révéler ; écran
  « Règles du jeu » mis à jour.
- Tout le reste (nombre, cumul, camps éligibles, moments précis, effets en chaîne) a été tranché par
  l'utilisateur le 2026-12-04 : les 16 recommandations (`Q-1` à `Q-16`, section Notes) sont
  retenues telles quelles ; décision consignée dans l'ADR 002.
- Références : `docs/CONTEXT.md` (RG-1 à RG-10), ADR 001, specs F-001, F-003, F-004, NF-004, NF-005.

## Objectifs

- ✅ Activer ou non les rôles spéciaux au lancement, et choisir lesquels
- ✅ Attribuer chaque rôle spécial retenu à une carte au hasard, découvert en privé avec le mot
- ✅ Révéler un rôle spécial seulement quand il sert (Justicier qui tranche) ou à l'élimination
- ✅ Appliquer le pouvoir de chaque rôle : vote du Fantôme éliminé, vengeance, arbitrage des égalités
- ✅ Garder conditions de victoire et barème cohérents ; consigner les rôles spéciaux dans l'historique
- ✅ Mettre à jour l'écran « Règles du jeu » en FR et en EN
- 🚫 Hors périmètre : autres rôles spéciaux, plusieurs exemplaires d'un même rôle (Q-2), points
  propres aux rôles spéciaux (Q-14), vote secret ou décompte des voix dans l'app (ADR 001)

## Exigences fonctionnelles

### Req-1 — Option au lancement

Sur la préparation (F-001 Req-1, Req-2), une section « Rôles spéciaux » permet d'en ajouter.

**Critères d'acceptation**
- Un interrupteur « Ajouter des rôles spéciaux », désactivé par défaut (Q-1).
- Activé, il affiche une case par rôle - Fantôme, Vengeur, Justicier, Cupidon (F-011, Req-12) -,
  toutes cochées, chacune décochable, avec une ligne d'explication (Q-1).
- Chaque rôle coché est présent en **un seul exemplaire** (Q-2), sauf Cupidon, posé sur 2 cartes
  (Req-12) ; un joueur n'a jamais plus d'un rôle spécial (Q-3), sauf option de cumul (Req-13).
- Rôles cochés demandant plus de cartes que de joueurs (Cupidon compte pour deux) : lancement
  refusé, raison « Trop de rôles spéciaux pour si peu de joueurs : décoche-en un, ou coche « Cumuler
  les rôles spéciaux » (Cupidon compte pour deux) » (F-011, F-012).
- Interrupteur activé avec aucune case cochée : lancement refusé, raison affichée « Choisis au
  moins un rôle spécial » (Q-1).
- Aucun nombre minimal de joueurs en plus de RG-1 : 3 joueurs suffisent pour 3 rôles spéciaux (Q-4).
- Le choix n'est pas mémorisé pour une nouvelle préparation (comme la répartition) ; « Rejouer avec
  les mêmes joueurs » le reprend à l'identique (Req-9, Q-15).
- « Retour » : changer l'option compte comme une modification (confirmation « Quitter sans
  lancer ? », F-001 Req-1).

**Cas limites**
- 3 joueurs, 3 rôles cochés : chaque joueur a un rôle spécial ; lancement accepté (Q-4).
- Changer le nombre de joueurs ne touche pas au choix des rôles spéciaux (seule la répartition est
  remise par défaut).
- Interrupteur désactivé : la partie se joue exactement selon F-001 (aucun rôle spécial, aucun
  écran ni texte en plus).

### Req-2 — Attribution secrète à la carte

**Critères d'acceptation**
- Au lancement, après le mélange des camps (F-001 Req-2), chaque rôle spécial retenu est posé sur
  une carte différente tirée au hasard (port `Aleatoire`) ; l'app n'attribue rien à un joueur : il
  reçoit le rôle spécial de la carte qu'il choisit (Req-3).
- Un rôle spécial peut tomber sur un Civil, un Undercover ou un Mr. White (Q-5) ; le **Vengeur
  n'est jamais posé sur une carte Mr. White** (Q-5).
- Le placement est toujours possible : il y a au moins 2 cartes Civil (RG-1), donc toujours une
  carte non Mr. White libre pour le Vengeur, posé en premier.

**Cas limites**
- 3 joueurs (2 Civils, 1 Undercover), 3 rôles : chaque carte porte un rôle spécial distinct.
- 5 joueurs dont 1 Mr. White, Vengeur seul retenu : il n'est jamais sur la carte Mr. White
  (aléatoire simulé sur toutes les valeurs).

### Req-3 — Découverte confidentielle

Le rôle spécial se découvre en même temps que le mot, par la même action explicite : retourner sa
carte à la distribution (F-001 Req-4), ou toucher sa tuile puis confirmer « Je confirme, je suis
bien <nom> » par OUI (F-001 Req-13).

**Critères d'acceptation**
- Carte retournée avec un rôle spécial : sous le mot (ou « Tu es Mr. White »), « Rôle spécial :
  <rôle> » et une ligne de pouvoir (textes Req-11).
- Option activée, carte sans rôle spécial : « Aucun rôle spécial », pour que le joueur ne se
  demande pas s'il a mal lu.
- Le rôle spécial n'est présent à l'écran et dans le DOM que tant que la carte (ou la tuile) est
  retournée ; masquage sur `visibilitychange` et rechargement : mêmes règles que le mot (TM-01, TM-02).
- Les cartes grisées de la distribution, l'ordre de parole et le vote n'affichent aucun rôle
  spécial non révélé (Req-4).

**Cas limites**
- Rechargement pendant qu'une carte avec rôle spécial est retournée : carte cachée, rôle spécial
  absent du DOM.
- Option désactivée : aucune mention de rôle spécial sur aucune carte.

### Req-4 — Révélation

**Critères d'acceptation**
- Un rôle spécial n'est révélé à tous qu'à l'un de ces moments :
  1. le Justicier tranche une égalité (Req-6) ;
  2. son porteur est éliminé, par le vote ou par le Vengeur : l'écran d'élimination (UX-005)
     affiche, sous le camp, « Rôle spécial : <rôle> » (Q-12) ;
  3. l'écran de fin, qui affiche le rôle spécial de chaque joueur qui en avait un.
- Une fois révélé, le rôle spécial reste affiché à côté du nom du joueur : ordre de parole (avec
  les éliminés, F-001 Req-5), cartes du vote, tuile d'un éliminé (Q-11).
- Éliminé sans rôle spécial : l'écran d'élimination n'en dit rien (ni « Aucun rôle spécial »).

**Cas limites**
- Justicier révélé puis NON à la confirmation de l'éliminé qu'il a choisi : il reste révélé (Q-11).
- Partie terminée par une devinette juste de Mr. White : l'écran de fin révèle tous les rôles spéciaux.

### Req-5 — Fantôme

**Critères d'acceptation**
- Une fois éliminé, le Fantôme continue de voter, à voix haute comme tous (ADR 001, Q-13) : sa voix
  compte dans le vote collectif, que l'app ne décompte pas.
- Il ne parle plus pendant le tour de parole et ne peut toujours pas être désigné (F-001 Req-6,
  Q-13).
- Écran de vote : tant qu'au moins un Fantôme éliminé existe, une ligne « Vote aussi : <nom>
  (Fantôme) » le rappelle.
- Pour la victoire et les points, il est éliminé comme un autre (Req-8).

**Cas limites**
- Fantôme éliminé par le Vengeur : il vote dès le vote suivant.
- Fantôme Mr. White : devinette d'abord (F-001 Req-7) ; ratée, il vote ensuite comme Fantôme.
- Fantôme jamais éliminé : il n'est jamais révélé avant l'écran de fin.

### Req-6 — Justicier

**Critères d'acceptation**
- Au vote, « Égalité » et la sélection d'au moins 2 ex aequo restent inchangées (F-001 Req-6).
- Justicier **en vie** : le bouton de validation devient « Le Justicier tranche » ; l'app annonce
  « <nom> est le Justicier et choisit l'éliminé » et présente une carte par ex aequo ; toucher
  une carte ouvre « Éliminer <nom> ? » OUI / NON.
- Le Justicier tranche **même s'il est parmi les ex aequo** ; il peut se désigner (Q-10).
- Justicier éliminé (Q-9), ou non retenu au lancement : tirage au sort parmi les ex aequo
  (F-001 Req-6).
- NON à la confirmation : retour à l'écran de vote, sans élimination (comme après un tirage).
- Le Justicier tranche à chaque égalité tant qu'il est en vie.
- Avec l'option « Revote entre les ex aequo » (F-019, amendement du 2026-12-11) : le Justicier en
  vie tranche toujours d'emblée, sans revote ; éliminé ou absent, le revote s'applique.
- Désigner puis révéler (F-015, amendement du 2026-12-11) : toucher un ex aequo ouvre l'écran
  « désigné » (mention « Choisi par le Justicier ») au lieu de « Éliminer <nom> ? » ; « Annuler »
  ramène au vote, le Justicier reste révélé. La cible du Vengeur garde sa confirmation (Req-7).

**Cas limites**
- Égalité avec moins de 2 joueurs sélectionnés : refusée, raison « Sélectionnez au moins 2 joueurs »
  (inchangé).
- L'éliminé désigné par le Justicier est le Vengeur : vengeance (Req-7) ; Mr. White : devinette.
- Rechargement pendant le choix du Justicier : même écran, mêmes ex aequo, rien n'est tiré.

### Req-7 — Vengeur

**Critères d'acceptation**
- Après l'écran d'élimination du Vengeur (« Rôle spécial : Vengeur »), « Continuer » ouvre la
  vengeance : « <nom>, le Vengeur, peut éliminer un joueur » et une carte par joueur en vie.
- Toucher une carte ouvre « Éliminer <nom> ? » OUI / NON ; NON ramène au choix.
- La vengeance est facultative : « Ne pas se venger » demande « Renoncer à la vengeance ? » OUI /
  NON ; OUI passe au test de victoire (Q-7).
- OUI élimine la cible, au même tour, marquée « éliminé par le Vengeur » ; son écran
  d'élimination révèle son camp et son éventuel rôle spécial ; Mr. White ciblé fait sa devinette
  (F-001 Req-7, Q-6) ; Fantôme ciblé votera ensuite (Req-5).
- Ordre : la vengeance a lieu **avant** le test de victoire ; un seul test de victoire suit, après
  la vengeance et l'éventuelle devinette de la cible (Q-8).
- Un Vengeur Mr. White n'existe pas (Req-2, Q-5).

**Cas limites**
- Après l'élimination du Vengeur, il reste toujours au moins 2 joueurs en vie (la partie continuait
  avec au moins 2 Civils et 1 infiltré) : la vengeance a toujours une cible.
- Vengeur Civil dont l'élimination laisse 1 Civil : la vengeance a lieu quand même, puis le test de
  victoire (Q-8) - s'il élimine le dernier infiltré, les Civils gagnent.
- Le Vengeur ne peut pas cibler un Vengeur : un seul exemplaire (Q-2), aucune chaîne.
- Cible Mr. White qui devine juste : Mr. White gagne seul (Q-6).

### Req-8 — Victoire et points

**Critères d'acceptation**
- Conditions de victoire inchangées (F-001 Req-8, RG-7), calculées sur les joueurs en vie : un
  Fantôme éliminé n'y compte pas.
- Le test de victoire a lieu après la dernière élimination de l'enchaînement : élimination →
  devinette éventuelle → vengeance éventuelle → élimination de la cible → devinette éventuelle →
  test (Q-8).
- Barème inchangé (RG-8, ADR 001) : un rôle spécial ne rapporte aucun point ; un Fantôme infiltré
  éliminé marque 0 en victoire des Infiltrés (Q-14).

**Cas limites**
- Devinette juste de Mr. White avant la vengeance : impossible (Vengeur jamais Mr. White, Req-2).
- Cible du Vengeur = dernier infiltré : victoire des Civils.

### Req-9 — Résultat, historique, classement, rejouer

**Critères d'acceptation**
- Le résultat (F-001 Req-10) garde, pour chaque joueur, son rôle spécial éventuel, et, pour chaque
  élimination, si elle est due au Vengeur (Q-15).
- Écran de fin et détail d'une partie de l'historique (F-003 Req-2) : rôle spécial à côté du camp ;
  « éliminé par le Vengeur » le cas échéant (Q-15). Liste de l'historique : inchangée.
- Classement (F-004) : inchangé, le barème ignorant les rôles spéciaux.
- « Rejouer avec les mêmes joueurs » : même liste, même répartition, mêmes rôles spéciaux retenus.
- Sauvegarde (NF-005) : un fichier contenant des rôles spéciaux s'exporte et s'importe ; un
  résultat antérieur à F-007, sans ces champs, reste valide (aucun rôle spécial).

**Cas limites**
- Historique d'avant F-007 : affiché comme aujourd'hui, aucun rôle spécial.
- Valeur de rôle spécial inconnue dans un résultat stocké ou importé : résultat refusé par la garde
  (mise de côté du stockage illisible, F-001 Req-11 ; import refusé, NF-005).

### Req-10 — Reprise et abandon

**Critères d'acceptation**
- Les nouveaux états (choix du Justicier, vengeance) sont enregistrés avant l'affichage, et repris
  à l'identique à l'ouverture (F-001 Req-11).
- « Abandonner » est proposé dans ces états (F-001 Req-12).
- Une partie en cours enregistrée avant F-007 se reprend sans rôle spécial.

**Cas limites**
- Rechargement pendant la vengeance : même écran, même Vengeur, aucune élimination en plus.

### Req-11 — Règles du jeu

L'écran « Règles du jeu » (UX-006) gagne une section par rôle spécial, après « Mr. White » et avant
« Les points », et le texte du vote mentionne le Justicier. Textes (à ajuster selon les réponses aux
questions ouvertes) :

| Clé | FR | EN |
|---|---|---|
| `regles.rolesSpeciaux.titre` | Rôles spéciaux (en option) | Special roles (optional) |
| `regles.rolesSpeciaux.texte` | Au lancement, on peut ajouter des rôles spéciaux. Chacun s’ajoute au camp d’un joueur (Civil, Undercover ou Mr. White) sans le remplacer, et se découvre en même temps que son mot. Il reste secret tant qu’il ne sert pas ; un joueur éliminé révèle son rôle spécial avec son camp. Les rôles spéciaux ne rapportent aucun point. | When starting a game, you can add special roles. Each one comes on top of a player’s side (Civilian, Undercover or Mr. White) without replacing it, and is revealed to the player along with their word. It stays secret until it is needed; an eliminated player reveals their special role along with their side. Special roles score no points. |
| `regles.fantome.titre` | Le Fantôme | The Ghost |
| `regles.fantome.texte` | Une fois éliminé, le Fantôme continue de voter à voix haute avec les autres. Il ne parle plus pendant le tour de parole. | Once eliminated, the Ghost keeps voting out loud with the others. They no longer speak during the speaking round. |
| `regles.vengeur.titre` | Le Vengeur | The Avenger |
| `regles.vengeur.texte` | Quand le Vengeur est éliminé, il peut aussitôt éliminer un joueur en vie de son choix, avant que l’on regarde si un camp a gagné. Ce rôle n’est jamais donné à Mr. White. | When the Avenger is eliminated, they may immediately eliminate any player still in the game, before checking whether a side has won. This role is never given to Mr. White. |
| `regles.justicier.titre` | Le Justicier | The Judge |
| `regles.justicier.texte` | En cas d’égalité au vote, si le Justicier est encore en vie, c’est lui qui choisit l’éliminé parmi les ex aequo, même s’il en fait partie. Il se révèle à ce moment-là. | In case of a tie, if the Judge is still in the game, they choose who is eliminated among the tied players, even if they are one of them. They reveal themselves at that moment. |
| `regles.vote.texte` (modifié) | Après chaque tour, le groupe vote à voix haute pour éliminer un joueur ; son rôle est alors révélé. En cas d’égalité, l’application tire l’éliminé au sort parmi les ex aequo, sauf si le Justicier est en jeu. | After each round, the group votes out loud to eliminate a player, whose role is then revealed. In case of a tie, the app draws the eliminated player at random among the tied players, unless the Judge is in play. |

**Critères d'acceptation**
- Les sections s'affichent dans l'ordre : rôles, tour de parole, vote, Mr. White, points, rôles
  spéciaux ; Fantôme, Vengeur, Justicier et Cupidon en sous-sections de « Rôles spéciaux »
  (audit 2026-12-07, constat 9) ; toujours affichées, que l'option soit utilisée ou non.
- Chaque clé existe dans les deux catalogues (test de parité des catalogues, NF-004).

**Cas limites**
- Langue EN active : tous les textes ci-dessus en anglais, aucune clé brute affichée.

### Req-12 — Cupidon (F-011, 2026-12-07)

Story : `docs/specs/stories/F-011-cupidon.story.md` ; règles consignées dans l'ADR 002 (amendement
du 2026-12-07).

**Critères d'acceptation**
- Cupidon retenu : posé sur 2 cartes différentes tirées au hasard, tout camp, jamais avec un autre
  rôle spécial ; les deux joueurs qui les tirent sont liés par le destin.
- Carte retournée : « Rôle spécial : Cupidon » et « Ton destin est lié à <nom> : si l'un de vous
  est éliminé, l'autre l'est aussi. » ; si l'autre carte n'est pas encore choisie, « Ton destin
  est lié à un joueur qui n'a pas encore choisi sa carte. Revois ta carte au tour de parole pour
  savoir qui. »
- Un lié éliminé (vote, Vengeur) emporte l'autre au même tour, marqué « par le destin » ; l'écran
  d'élimination du lié dit « Son destin était lié à celui de <nom>. », son camp et son rôle
  spécial. Mr. White emporté fait sa devinette ; Mr. White lié qui devine juste gagne seul, sans
  emporter son lié.
- Un seul test de victoire, après la dernière élimination de l'enchaînement ; victoire par camp
  inchangée (RG-7). Le tour suivant s'ouvre au voisin de gauche de l'éliminé au vote (F-009).
- Fin et historique : « Cupidon » à côté des liés, « Éliminé par le destin » pour le lié emporté ;
  « Rejouer » reprend Cupidon ; classement inchangé.

**Cas limites**
- Lié déjà éliminé : personne d'autre n'est éliminé.
- Cible du Vengeur liée : son lié est emporté, puis test de victoire.

### Req-13 — Cumul des rôles spéciaux (F-012, 2026-12-07)

Story : `docs/specs/stories/F-012-cumul-roles-speciaux.story.md` ; ADR 002 (amendement du
2026-12-07). Remplace Q-3 (« pas de cumul ») par une option.

**Critères d'acceptation**
- Rôles spéciaux activés : case « Cumuler les rôles spéciaux », décochée par défaut, avec l'aide
  « Un joueur peut recevoir plusieurs rôles spéciaux. » ; cochée, « Lancer » n'est plus refusé
  pour trop de rôles (Req-1) ; désactiver les rôles spéciaux la décoche.
- Placement : chaque rôle retenu sur une carte tirée au hasard parmi celles qui ne l'ont pas déjà ;
  Cupidon sur 2 cartes différentes ; Vengeur jamais sur Mr. White.
- Carte, élimination, fin, historique : tous les rôles du joueur, chacun avec son pouvoir sur la
  carte ; le Justicier qui tranche ne révèle que le Justicier.
- Un Vengeur lié se venge d'abord, puis son lié est emporté ; un lié emporté qui est le Vengeur se
  venge ensuite ; un seul test de victoire à la fin.
- Mémorisé avec les réglages ; « Rejouer » le reprend ; les parties et résultats d'avant F-012 se
  lisent tels quels.

## Exigences non-fonctionnelles

- **Performance** : transitions perçues < 100 ms comme F-001 ; aucune requête réseau.
- **Sécurité** : rôle spécial présent dans le DOM uniquement à l'état révélé (carte, tuile) ou
  après révélation publique (Req-4) ; masquage sur `visibilitychange` (TM-01, TM-02) ; noms rendus
  en texte (TM-07) ; gardes du stockage et de l'import étendues aux nouveaux champs, valeurs hors
  liste refusées. Triche par les outils développeur acceptée (TM-13).
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115 ESR,
  portrait 360×640) ; e2e Chromium et WebKit. Aucune API navigateur nouvelle.
- **Accessibilité** : WCAG 2.2 AA ; interrupteur et cases au clavier, avec libellé ; cibles ≥ 44 px ;
  confirmations focalisées, Échap = NON ; l'annonce du Justicier et l'écran de vengeance ont un titre
  lu en premier.
- **Mobile first** : à 360×640, la section « Rôles spéciaux » ne masque pas « Lancer » (UX-003) ;
  la vengeance et le choix du Justicier affichent leurs cartes comme le vote (3 par rangée).
- **i18n** : tous les textes via les catalogues FR et EN (NF-004), y compris les noms de rôles.

## Architecture

### Modèles / schémas

Comportement attendu ; le détail est à arbitrer par `/architect` (Notes, « Pour l'architecte »).
- `RoleSpecial` : `'fantome' | 'vengeur' | 'justicier'` - distinct de `Role` (le camp), qui reste
  inchangé.
- `Carte` : `role` (camp) + `roleSpecial: RoleSpecial | null`.
- Configuration du lancement : `ConfigurationRoles` + `rolesSpeciaux: RoleSpecial[]` (sans doublon,
  vide = option désactivée).
- `Partie` : rôles spéciaux révélés (au moins le Justicier qui a tranché) ; éliminations
  `{ tour, joueurId, parVengeur? }`.
- États : `vote` gagne l'attente du choix du Justicier (ex aequo retenus) ; nouvel état
  `vengeance { vengeurId }`.
- `ResultatDePartie` : `joueurs[].roleSpecial?` et `eliminations[].parVengeur?`, facultatifs (un
  résultat d'avant F-007 reste valide) ; gardes `estHistorique` et import NF-005 étendues.

### Workflow

```mermaid
stateDiagram-v2
  [*] --> Preparation
  Preparation --> Distribution: lancer (camps mélangés, rôles spéciaux posés sur les cartes)
  Distribution --> Discussion: dernier joueur masqué
  Discussion --> Vote: passer au vote
  Vote --> Elimination: désigner + OUI
  Vote --> Vote: égalité, Justicier absent ou éliminé → tirage
  Vote --> ChoixJusticier: égalité, Justicier en vie (révélé)
  ChoixJusticier --> Elimination: choix + OUI
  ChoixJusticier --> Vote: NON
  Elimination --> DevinetteMrWhite: éliminé = Mr. White
  Elimination --> Vengeance: éliminé = Vengeur, vengeance pas encore faite
  Elimination --> TestVictoire: sinon
  DevinetteMrWhite --> Terminee: juste
  DevinetteMrWhite --> TestVictoire: fausse
  Vengeance --> Elimination: cible + OUI (parVengeur)
  Vengeance --> TestVictoire: renoncer + OUI
  TestVictoire --> Terminee: un camp gagne
  TestVictoire --> Discussion: sinon (tour + 1)
```

`abandonner` reste accepté dans tous les états sauf `Terminee`.

### API

Aucune API HTTP. Ports inchangés (`Aleatoire` pour le placement des rôles spéciaux).

## Scénarios

```gherkin
Feature: Rôles spéciaux

  Background:
    Given l'application est ouverte, sans partie en cours

  # --- Option au lancement ---
  Scenario: Option désactivée par défaut
    When j'ouvre la préparation
    Then l'interrupteur "Ajouter des rôles spéciaux" est désactivé    # [règle : option au lancement, Q-1]
    And une partie lancée ainsi n'affiche aucun rôle spécial

  Scenario: Activer les rôles spéciaux
    Given la liste "Alice, Bruno, Chloé, David, Emma"
    When j'active "Ajouter des rôles spéciaux"
    Then les cases Fantôme, Vengeur et Justicier sont cochées         # [règle : Q-1]
    When je décoche Vengeur et lance la partie
    Then la partie compte exactement 1 Fantôme et 1 Justicier, sur 2 cartes différentes   # [règle : 1 exemplaire, pas de cumul, Q-2, Q-3]

  Scenario: Aucun rôle spécial coché
    Given l'interrupteur est activé et aucune case n'est cochée
    Then "Lancer" est désactivé avec la raison "Choisis au moins un rôle spécial"

  Scenario: Trois joueurs, trois rôles spéciaux
    Given la liste "Alice, Bruno, Chloé" et les trois rôles cochés
    When je lance la partie
    Then chaque carte porte un rôle spécial différent                 # [règle : aucun minimum en plus de RG-1, Q-4]

  Scenario: Le Vengeur n'est jamais Mr. White
    Given 5 joueurs dont 1 Mr. White et le Vengeur coché
    When la partie est lancée, pour toute valeur de l'aléatoire
    Then la carte Mr. White ne porte pas le Vengeur                  # [règle : Q-5]

  # --- Découverte confidentielle ---
  Scenario: Découvrir son rôle spécial avec son mot
    Given c'est le tour d'Alice et une carte porte Civil et Fantôme, mot des Civils "chat"
    When Alice touche cette carte
    Then la carte affiche "chat" et "Rôle spécial : Fantôme"          # [règle : rôle spécial découvert à la carte]

  Scenario: Carte sans rôle spécial, option activée
    When Bruno retourne une carte sans rôle spécial
    Then la carte affiche son mot et "Aucun rôle spécial"

  Scenario: Rôle spécial absent du DOM une fois la carte recachée
    Given la carte d'Alice, Fantôme, est retournée
    When Alice la recache, ou l'application passe en arrière-plan, ou elle est rechargée
    Then "Fantôme" n'est présent ni à l'écran ni dans le DOM           # [règle : TM-01, TM-02]

  Scenario: Revoir son rôle spécial pendant le tour de parole
    Given Alice est Justicier, non révélée
    When Alice touche sa tuile et confirme "Je confirme, je suis bien Alice" par OUI
    Then sa tuile affiche son mot et "Rôle spécial : Justicier"
    And les autres tuiles et l'ordre de parole n'affichent aucun rôle spécial

  # --- Révélation ---
  Scenario: Rôle spécial révélé à l'élimination
    Given Bruno est Undercover et Fantôme
    When Bruno est éliminé par le vote
    Then l'écran d'élimination affiche "Undercover" et "Rôle spécial : Fantôme"   # [règle : révélation à l'élimination, Q-12]

  Scenario: Éliminé sans rôle spécial
    When David, Civil sans rôle spécial, est éliminé
    Then l'écran d'élimination affiche "Civil" et aucune mention de rôle spécial

  # --- Fantôme ---
  Scenario: Le Fantôme éliminé vote encore
    Given Bruno, Fantôme, a été éliminé au tour 1
    When le vote du tour 2 s'affiche
    Then l'écran indique "Vote aussi : Bruno (Fantôme)"
    And Bruno ne figure pas parmi les joueurs à désigner ni parmi ceux qui parlent   # [règle : Q-13]

  Scenario: Le Fantôme ne compte pas pour la victoire
    Given 2 Civils et 1 Undercover en vie, et l'Undercover Bruno, Fantôme, éliminé
    When un Civil est éliminé
    Then les Infiltrés gagnent et Bruno marque 0 point               # [règle : barème inchangé, Q-14]

  # --- Justicier ---
  Scenario: Le Justicier tranche une égalité
    Given Alice, Justicier, est en vie et non révélée
    When je choisis "Égalité" et sélectionne Bruno et Chloé
    Then le bouton propose "Le Justicier tranche"
    When je le touche
    Then l'app annonce "Alice est le Justicier et choisit l'éliminé" et présente Bruno et Chloé
    When Alice touche Chloé et la confirmation "Éliminer Chloé ?" reçoit OUI
    Then Chloé est éliminée sans tirage au sort                      # [règle : le Justicier remplace le tirage]
    And "Justicier" reste affiché à côté d'Alice                       # [règle : Q-11]

  Scenario: Le Justicier fait partie des ex aequo
    Given Alice, Justicier, est en vie
    When "Égalité" est choisie avec Alice et Bruno
    Then c'est Alice qui choisit, et elle peut se désigner           # [règle : Q-10]

  Scenario: Justicier éliminé
    Given le Justicier a été éliminé
    When je choisis "Égalité" avec Bruno et Chloé
    Then l'éliminé est tiré au sort parmi eux                         # [règle : F-001 Req-6, Q-9]

  Scenario: NON au choix du Justicier
    Given Alice, Justicier, a choisi Chloé
    When je réponds NON à "Éliminer Chloé ?"
    Then l'écran de vote s'affiche, personne n'est éliminé, Alice reste révélée

  Scenario: Égalité avec un seul joueur, Justicier en vie
    When je choisis "Égalité" et ne sélectionne qu'Alice
    Then la validation est impossible avec la raison "Sélectionnez au moins 2 joueurs"

  # --- Vengeur ---
  Scenario: Le Vengeur élimine un joueur
    Given David, Civil et Vengeur, vient d'être éliminé par le vote
    When je touche "Continuer"
    Then l'écran annonce "David, le Vengeur, peut éliminer un joueur" avec une carte par joueur en vie
    When David touche Emma et la confirmation "Éliminer Emma ?" reçoit OUI
    Then Emma est éliminée au même tour, "éliminée par le Vengeur", et son camp est révélé

  Scenario: Renoncer à la vengeance
    Given l'écran de vengeance de David
    When je touche "Ne pas se venger" et confirme par OUI
    Then personne d'autre n'est éliminé et la victoire est testée     # [règle : vengeance facultative, Q-7]

  Scenario: Vengeance avant le test de victoire
    Given 2 Civils dont David (Vengeur) et 1 Undercover, Chloé, sont en vie
    When David est éliminé par le vote
    Then la vengeance a lieu avant le test de victoire               # [règle : Q-8]
    When David élimine Chloé
    Then les Civils gagnent

  Scenario: Le Vengeur cible Mr. White
    Given le Vengeur élimine Bruno, Mr. White, et le mot des Civils est "chat"
    When Bruno saisit "chat"
    Then Mr. White gagne seul                                         # [règle : devinette de toute élimination de Mr. White, Q-6]

  Scenario: NON au choix du Vengeur
    Given David, Vengeur, a touché Emma
    When je réponds NON à "Éliminer Emma ?"
    Then l'écran de vengeance s'affiche à nouveau, personne n'est éliminé

  # --- Résultat, historique, reprise ---
  Scenario: Rôles spéciaux dans le résultat et l'historique
    Given une partie avec un Vengeur qui a éliminé Emma se termine
    Then l'écran de fin et le détail de l'historique montrent le rôle spécial de chaque joueur qui en avait un
    And Emma est marquée "éliminée par le Vengeur"
    And le classement est identique à celui calculé sans rôles spéciaux   # [règle : Q-14]

  Scenario: Résultat antérieur à F-007
    Given un historique enregistré avant F-007
    When j'ouvre le détail d'une partie
    Then elle s'affiche comme avant, sans rôle spécial

  Scenario: Rejouer avec les mêmes rôles spéciaux
    Given une partie terminée lancée avec Fantôme et Justicier
    When je touche "Rejouer avec les mêmes joueurs"
    Then la nouvelle partie compte 1 Fantôme et 1 Justicier, sur des cartes à nouveau tirées au hasard

  Scenario: Reprise pendant la vengeance
    Given l'écran de vengeance de David est affiché
    When l'application est rechargée
    Then l'écran de vengeance de David s'affiche, sans élimination supplémentaire

  Scenario: Abandon pendant le choix du Justicier
    Given l'écran du choix du Justicier
    When je choisis "Abandonner" et confirme
    Then la partie est effacée sans résultat et l'accueil s'affiche

  Scenario: Rôle spécial inconnu dans un fichier importé
    Given un fichier de sauvegarde dont un joueur a le rôle spécial "sorcier"
    When je l'importe
    Then l'import est refusé et rien n'est écrit                      # [règle : NF-005, garde stricte]

  # --- Règles du jeu ---
  Scenario Outline: Règles du jeu à jour
    Given la langue <langue>
    When j'ouvre "Règles du jeu"
    Then les sous-sections <fantome>, <vengeur> et <justicier> s'affichent dans « Rôles spéciaux », après celle des points
    Examples:
      | langue | fantome    | vengeur     | justicier   |
      | FR     | Le Fantôme | Le Vengeur  | Le Justicier |
      | EN     | The Ghost  | The Avenger | The Judge   |
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Option et validation de la configuration (Req-1) : interrupteur, cases, aucune case cochée - `src/partie/domain/preparationRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`
- [x] Placement des rôles spéciaux, aléatoire simulé : 1 exemplaire, pas de cumul, Vengeur jamais Mr. White, 3 joueurs (Req-2) - `src/partie/domain/roleSpecial.test.ts`, `src/partie/application/creerPartie.test.ts`
- [x] Carte et tuile : rôle spécial affiché à l'état révélé seulement, absent du DOM sinon (Req-3) - `src/ui/RolesSpeciaux.test.tsx`
- [x] Révélation à l'élimination, persistance de la révélation du Justicier (Req-4) - `src/partie/domain/roleSpecial.test.ts`, `src/ui/RolesSpeciaux.test.tsx`
- [x] Fantôme : rappel au vote, non désignable, hors victoire (Req-5, Req-8) - `src/ui/RolesSpeciaux.test.tsx`
- [x] Justicier : choix, concerné, éliminé → tirage, NON → vote (Req-6) - `src/partie/domain/partieRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`
- [x] Vengeur : choix, renoncer, NON, cible Mr. White → devinette, ordre vengeance → victoire (Req-7, Req-8) - `src/partie/domain/partieRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`
- [x] Résultat, gardes du stockage et de l'import, compatibilité des résultats anciens, rejouer (Req-9) - `src/partie/domain/resultat.test.ts`, `src/historique/domain/resultatDePartie.test.ts`, `src/sauvegarde/domain/sauvegarde.test.ts`
- [x] Reprise et abandon dans les nouveaux états (Req-10) - `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/ui/RolesSpeciaux.test.tsx`
- [x] Règles du jeu : sections, ordre, parité FR/EN (Req-11) - `src/ui/ecrans/Regles.test.tsx`
- [x] Cupidon : placement sur 2 cartes, lié, élimination par le destin (vote, Vengeur, Mr. White), voisin de gauche, victoire (Req-12) - `src/partie/domain/cupidon.test.ts`
- [x] Cupidon : trop de rôles pour les joueurs (Req-1, Req-12) - `src/partie/domain/preparationRolesSpeciaux.test.ts`, `src/ui/Cupidon.test.tsx`
- [x] Cupidon : carte (lié connu, inconnu), tuile, élimination par le destin, fin (Req-12) - `src/ui/Cupidon.test.tsx`
- [x] Cumul : placement, rôles d'un joueur, révélation partielle, ordre vengeance puis lié (Req-13) - `src/partie/domain/cumul.test.ts`
- [x] Cumul : case, levée de la limite, mémorisation, création, résultat, gardes, rejouer (Req-13) - `src/partie/domain/preparationRolesSpeciaux.test.ts`, `src/partie/application/creerPartie.test.ts`, `src/partie/domain/resultat.test.ts`, `src/historique/domain/resultatDePartie.test.ts`, `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/historique/infrastructure/depotJoueursMemorises.test.ts`
- [x] Cumul : écrans (case, carte et élimination à plusieurs rôles, fin, rejouer) (Req-13) - `src/ui/CumulRoles.test.tsx`
- [x] Cupidon : résultat, gardes du stockage, de l'historique et des réglages, rejouer (Req-12) - `src/partie/domain/resultat.test.ts`, `src/historique/domain/resultatDePartie.test.ts`, `src/partie/infrastructure/depotPartieEnCours.test.ts`, `src/historique/infrastructure/depotJoueursMemorises.test.ts`

### E2E UI (`/e2e`)
- [x] Partie avec rôles spéciaux : Justicier qui tranche, Vengeur (renonce) et Fantôme rappelé au vote, jusqu'à la fin et l'historique (Chromium, WebKit) - `e2e/roles-speciaux.spec.ts`
- [x] Partie avec Cupidon : un lié éliminé emporte l'autre, devinette de Mr. White emporté, fin (Chromium, WebKit) - `e2e/roles-speciaux.spec.ts::partie avec Cupidon`
- [x] Partie aux rôles cumulés : 3 joueurs, quatre rôles, vengeance puis le lié emporté (Chromium, WebKit) - `e2e/roles-speciaux.spec.ts::partie aux rôles cumulés`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 90 % des lignes sur `src/partie/domain/` ; 80 % des lignes modifiées ailleurs.

## Notes

- Pièges : « voir mon mot » de la demande correspond, dans l'app, à retourner sa carte (distribution)
  ou à toucher sa tuile puis confirmer OUI (revoir son mot) : aucune nouvelle action n'est créée.
  Le vote n'est pas décompté par l'app (ADR 001) : le pouvoir du Fantôme est une règle orale que
  l'app rappelle, sans la faire respecter. `Role` désigne le camp dans le code et le glossaire : le
  rôle spécial est un attribut distinct, jamais un 4e camp.
- Impact sur l'existant : F-001 Req-6 (égalité) et Req-8 (moment du test de victoire) sont
  amendées quand l'option est active ; à la livraison, citer F-007 dans F-001 et consigner les
  règles tranchées dans un ADR 002 (ADR 001 : « changer une règle impose de modifier la spec »).
- Pour l'architecte (`/architect`) : forme du stockage de la partie en cours (nouveau champ des
  cartes, nouveaux états) - lecture tolérante d'un champ facultatif ou montée de `schemaVersion`
  avec migration ; extension du contrat `ResultatDePartie` publié vers `historique` et `classement`.
- Flux critique : « Partie avec rôles spéciaux » ajouté à `docs/specs/critical-flows.md`.

### Questions tranchées

Toutes tranchées le 2026-12-04 : l'utilisateur a validé chaque recommandation (ADR 002).

| # | Question | Recommandation |
|---|---|---|
| Q-1 | Comment choisir à la préparation ? | Interrupteur désactivé par défaut ; activé, les 3 rôles cochés, chacun décochable ; au moins 1 coché |
| Q-2 | Combien d'exemplaires de chaque rôle ? | 1 exemplaire de chaque rôle coché, au plus 3 rôles spéciaux par partie |
| Q-3 | Un joueur peut-il cumuler plusieurs rôles spéciaux ? | Non |
| Q-4 | Nombre minimal de joueurs ? | Aucun en plus de RG-1 (3 joueurs) |
| Q-5 | Sur quels camps un rôle peut-il tomber ? « si ce n'est pas Mr. White » vise-t-il le Vengeur ou sa cible ? | Tout camp ; lu comme « le Vengeur n'est pas Mr. White » : jamais posé sur une carte Mr. White (Mr. White éliminé a déjà sa devinette). Alternative : Vengeur Mr. White sans vengeance |
| Q-6 | Cible du Vengeur : tout joueur en vie ? Mr. White ciblé fait-il sa devinette ? | Tout joueur en vie ; Mr. White ciblé fait sa devinette, juste → il gagne seul. Cibler un Vengeur : sans objet (1 exemplaire) |
| Q-7 | La vengeance est-elle obligatoire ? | Facultative (« il peut ») : « Ne pas se venger », confirmé |
| Q-8 | Test de victoire avant ou après la vengeance ? | Après : vengeance d'abord, puis un seul test de victoire |
| Q-9 | Le Justicier éliminé tranche-t-il encore ? | Non : tirage au sort comme aujourd'hui |
| Q-10 | Le Justicier parmi les ex aequo tranche-t-il ? | Oui, il peut même se désigner ; un tirage dans ce seul cas trahirait sa présence parmi les ex aequo |
| Q-11 | Le Justicier reste-t-il révélé après avoir tranché ? | Oui, affiché à côté de son nom jusqu'à la fin (tout le groupe l'a vu) |
| Q-12 | Révéler le rôle spécial de tout éliminé, même s'il ne sert plus (Justicier, Vengeur qui renonce) ? | Oui, avec le camp, comme RG-5 |
| Q-13 | Le Fantôme vote-t-il à découvert ? Parle-t-il au tour de parole ? | Vote à voix haute comme tous (ADR 001) ; ne parle pas ; rappel « Vote aussi » au vote |
| Q-14 | Les rôles spéciaux rapportent-ils des points ? | Non, barème inchangé ; le Fantôme éliminé compte éliminé |
| Q-15 | Historique : garder le rôle spécial et la cause de l'élimination ? Mémoriser le choix ? | Oui aux deux champs ; choix non mémorisé pour une nouvelle préparation, repris par « Rejouer » |
| Q-16 | Noms anglais des rôles ? | The Ghost, The Avenger, The Judge |
