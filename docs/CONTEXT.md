# Contexte domaine — Undercover

> Glossaire et règles métier du projet. Lu par `product-owner`, `product-spec`, `architect` et
> `story-writer` pour garder un vocabulaire cohérent entre specs, code et ADR.
> Glossaire de départ posé par `/farm-init` ; enrichi au fil de l'eau par `/product-spec`.

## Termes du domaine

| Terme | Définition | Synonymes à éviter |
|---|---|---|
| Partie | Une session de jeu complète, de la distribution des mots à la victoire d'un camp | match, round |
| Joueur | Personne participant à la partie, identifiée par un nom unique dans la partie | utilisateur, compte |
| Liste de joueurs | Joueurs inscrits avant le lancement ; mémorisée localement pour la partie suivante | lobby |
| Rôle | Camp secret d'un joueur : Civil, Undercover ou Mr. White | équipe, statut |
| Rôle spécial | Pouvoir optionnel qui s'ajoute au rôle d'un joueur sans le remplacer : Fantôme, Vengeur, Justicier ou Cupidon ; porté par la carte, découvert avec le mot, secret jusqu'à sa révélation (F-007) | pouvoir, statut, 4e rôle |
| Fantôme | Rôle spécial : une fois éliminé, continue de voter (F-007) | revenant |
| Vengeur | Rôle spécial : une fois éliminé, et si ce n'est pas Mr. White, peut éliminer un joueur (F-007 ; jamais posé sur une carte Mr. White, ADR 002) | chasseur |
| Justicier | Rôle spécial : en cas d'égalité, choisit l'éliminé parmi les ex aequo au lieu du tirage au sort (F-007) | juge, arbitre |
| Cupidon | Rôle spécial porté par 2 cartes : les deux joueurs qui les tirent sont liés par le destin, quel que soit leur camp ; si l'un est éliminé, l'autre l'est aussi (F-011) | amoureux |
| Élimination par le destin | Élimination du lié encore en vie d'un joueur Cupidon éliminé, juste après la sienne, avant le test de victoire (F-011) | |
| Vengeance | Élimination faite par le Vengeur juste après la sienne, avant le test de victoire (F-007) | |
| Révélation | Moment où un rôle spécial devient connu de tous : le Justicier qui tranche, l'élimination de son porteur, l'écran de fin (F-007) | |
| Civil | Rôle majoritaire ; reçoit le mot des civils | citoyen |
| Undercover | Rôle minoritaire ; reçoit un mot proche de celui des civils, sans savoir qu'il est Undercover | imposteur, espion |
| Mr. White | Rôle sans mot ; doit bluffer, et peut deviner le mot des civils s'il est éliminé | blanc |
| Paire de mots | Deux mots proches, non ordonnés, tirés de la banque intégrée ou des paires perso ; au lancement, l'un est tiré au hasard comme mot des Civils, l'autre devient celui des Undercover | |
| Mot | Mot secret attribué à un joueur selon son rôle (aucun pour Mr. White) ; porté par sa carte | |
| Carte | Carte face cachée posée au lancement, une par joueur : elle porte un rôle (et son mot), et le cas échéant un ou plusieurs rôles spéciaux ; le rôle d'un joueur est celui de la carte qu'il choisit à la distribution (F-001, ADR 001) | |
| Distribution | Étape où chaque joueur, dans un ordre tiré au sort au lancement (F-010), s'annonce (« C'est moi », UX-011), choisit une carte face cachée, la retourne pour découvrir son mot puis la recache | |
| Tour | Cycle description → vote → élimination | manche |
| Vote | Choix collectif, à voix haute, du joueur à éliminer, puis désigné dans l'app (voir Désignation) | |
| Élimination | Retrait du joueur désigné ; son rôle est révélé | |
| Historique | Résultats des parties terminées (200 au plus), conservés dans le stockage local du navigateur | scores, base |
| Infiltrés | Camp regroupant les Undercover et les Mr. White | imposteurs |
| Répartition | Nombre d'Undercover et de Mr. White d'une partie (Civils déduits) | composition |
| Ordre de parole | Ordre de la liste dans lequel les joueurs en vie décrivent leur mot, à partir du premier à parler : tiré au sort au 1er tour, puis voisin de gauche de l'éliminé au vote (RG-4, F-009) | |
| Devinette | Tentative de Mr. White éliminé de trouver le mot des Civils | |
| Égalité | Plusieurs joueurs désignés à égalité lors du vote ; départagés par tirage au sort (défaut), par le Justicier en vie (F-007) ou, option cochée au lancement, par un revote (F-019) | ex aequo |
| Points | Score gagné par joueur en fin de partie selon le barème (ADR 001) | |
| Classement | Total des points par joueur, calculé sur l'historique | scoreboard |
| Soirée | Suite de parties enchaînées dont les dates de fin sont séparées de 6 heures au plus (minuit ne coupe pas) ; déduite des dates de l'historique, jamais stockée. Soirée en cours : la plus récente, si sa dernière partie date de 6 heures au plus ; sinon aucune (F-020) | session, séance |
| Bilan de soirée | Classement limité aux parties de la soirée en cours (même barème, mêmes ex aequo que le Classement), avec podium et faits marquants ; onglet « Ce soir » de l'écran Classement, affiché sur demande seulement (F-020) | récap |
| Fait marquant | Distinction du bilan de soirée : meilleur infiltré, plus longue série de victoires, Mr. White devin ; masqué s'il n'a pas de donnée (F-020) | trophée, badge |
| Catégorie (de paire) | Thème d'une paire de la banque intégrée, une seule par paire, parmi 11 communes au FR et à l'EN (Animaux, Nourriture et boissons…, Divers) ; les paires perso n'en ont pas (F-016, ADR 004) | thème, famille |
| Niveau (de paire) | Difficulté d'une paire de la banque : Facile, Normal ou Subtil (F-016, ADR 004) | difficulté, mode |
| Filtre des mots | Catégories cochées et niveau choisis à la préparation ; aucun filtre par défaut ; actif, il exclut les paires perso (F-016) | |
| Seulement mes paires | Option de préparation : le tirage se fait parmi les seules paires perso, filtres ignorés (F-017) | mode perso |
| Revote | Option de préparation « Revote entre les ex aequo » : à l'égalité, les ex aequo se défendent puis le groupe revote entre eux ; nouvelle égalité → tirage au sort (F-019) | second tour |
| Désignation | Étape du vote où l'éliminé est désigné, rôle caché, avant la révélation de son rôle ; annulable sans effet jusqu'à la révélation (F-015) | confirmation |
| Fiche joueur | Écran ouvert en touchant un joueur du classement : ses totaux, statistiques et titres, actions Renommer / Fusionner (F-023, F-021) | profil |
| Renommage | Remplacement d'un nom de joueur dans tout l'historique et la liste mémorisée, irréversible (F-023, ADR 003) | alias |
| Fusion (de joueurs) | Réunion de deux lignes du classement sous le nom de la cible, par réécriture de l'historique ; refusée si les deux ont joué la même partie (F-023, ADR 003) | |
| Titre | Distinction de la fiche joueur décernée au meilleur du groupe sur un critère depuis toujours, avec un minimum ; ex aequo partagent, un joueur peut en cumuler (F-021) | badge, trophée |
| Paire perso | Paire de mots saisie par le groupe (écran « Mes paires », 500 au plus), sans catégorie ni niveau ; candidate au tirage avec la banque intégrée, ou seule avec « Seulement mes paires » (F-002, F-017) | paire personnalisée |
| Sauvegarde | Fichier JSON exporté puis importable, contenant l'historique et les paires perso, sans préférences ni réglages ; l'import fusionne sans doublon (NF-005) | backup |
| Rappel de sauvegarde | Bandeau de l'accueil invitant à exporter après 10 parties sans export ; « Plus tard » le reporte de 10 parties (F-024) | |
| Réglages | Préférences d'affichage de l'appareil : langue, thème, taille du texte, animations, vibrations ; hors sauvegarde (F-022) | options, paramètres |
| Version (de l'application) | Numéro semver `X.Y.Z` de `package.json` et commit court du build, figés au build ; affichés « Version X.Y.Z (abcdef1) » dans les Réglages (« À propos ») et en bas de l'accueil ; commit absent → numéro seul (F-025) | build, release |
| Livraison | Arrivée de code sur `main` (PR fusionnée ou push), qui part en production par la CI (NF-007) ; une livraison visible publie une version du journal (F-025) | release, mise en prod |
| Journal des versions | `CHANGELOG.md` du dépôt (« Keep a Changelog », semver, en français) : `[Non publié]` en tête, puis une section par version publiée ; ouvert depuis les Réglages (F-025) | changelog, notes de version |

## Acteurs / rôles

| Acteur | Description | Permissions clés |
|---|---|---|
| Groupe de joueurs | Personnes réunies autour d'un seul téléphone partagé | Toutes : aucune authentification, aucun compte |

## Règles métier clés

Détail : `docs/adr/001-regles-du-jeu.md` et spec `F-001`.

- **RG-1** : 3 à 20 joueurs ; au moins 1 infiltré et au moins 2 Civils ; plus de Civils que
  d'infiltrés est conseillé, sans bloquer le lancement (F-008, 2026-12-07).
- **RG-2** : les Civils partagent un mot, les Undercover reçoivent l'autre mot de la paire, Mr. White aucun.
- **RG-3** (réécrite le 2026-12-11, alignée sur F-001 Req-4 et Req-13) : un joueur ne voit son mot
  que sur sa carte retournée. À la distribution, il s'annonce (« C'est moi », UX-011) puis choisit
  une carte, sans confirmation OUI / NON ; pour le revoir pendant le tour de parole, il confirme
  son identité (« Je confirme, je suis bien <nom> », OUI / NON).
- **RG-4** : au 1er tour, le premier joueur à parler est tiré au sort parmi les vivants, jamais
  Mr. White ; ensuite, c'est le voisin de gauche de l'éliminé au vote, Mr. White compris (F-009,
  2026-12-07). L'ordre de choix des cartes à la distribution est lui aussi tiré au sort (F-010).
- **RG-5** (amendée le 2026-12-10, F-019 et F-015) : vote collectif à voix haute ; l'éliminé est
  désigné dans l'app, rôle caché, puis son rôle est révélé à tous ; la désignation s'annule sans
  effet avant la révélation (F-015). Égalité → tirage au sort parmi les ex aequo par défaut ;
  Justicier en vie → il choisit (F-007) ; option « Revote entre les ex aequo » cochée au lancement
  → les ex aequo se défendent puis revote entre eux, une nouvelle égalité étant tirée au sort
  (F-019).
- **RG-6** : Mr. White éliminé qui devine le mot des Civils (sans casse, accents, espaces) gagne seul.
- **RG-7** : Civils gagnants quand aucun infiltré n'est en vie ; Infiltrés gagnants quand il ne reste qu'1 Civil.
- **RG-8** : points - Civils gagnants 2 chacun (éliminés compris) ; Infiltrés gagnants : Undercover 10 et Mr. White 6, survivants seulement ; perdants 0.
- **RG-9** : aucune donnée ne quitte l'appareil (pas de back-end).
- **RG-10** (F-007, demande du 2026-12-04) : rôles spéciaux en option au lancement ; chacun s'ajoute
  au rôle d'un joueur, est attribué avec la carte qu'il tire et reste secret jusqu'à ce qu'il doive
  se révéler. Fantôme : vote après son élimination ; Vengeur (sauf Mr. White) : élimine un joueur
  après son élimination ; Justicier : tranche les égalités ; Cupidon (F-011) : lie deux joueurs,
  l'élimination de l'un emporte l'autre. Un seul rôle spécial par joueur, sauf option de cumul
  (F-012). Détail : ADR 002.

## Arbitrages ouverts

Valeurs métier que la spec ne fixe pas encore, même si le code en applique une (arrondi, délai,
seuil, accès concurrent) : chacune est une « Question » à l'équipe, sans sévérité, ni défaut du
code ni test manquant, consignée ici avec sa réponse, jamais une valeur inventée en implémentant.
Une valeur de sécurité, mal appliquée ou contraire à la spec, à un test ou au code n'en est pas une.
Une question ouverte hors du périmètre de la tâche va au rapport, jamais dans `docs/CONTEXT.md`.

Aucun arbitrage ouvert au 2026-12-11 : les choix délégués à l'agent le 2026-12-10 (F-015 à F-024)
ont été validés tels quels par l'utilisateur le 2026-12-11 (`docs/arbitrages-autonomes.md`).

| Question | Posée le | Réponse |
|---|---|---|
| Nombre minimal et maximal de joueurs ? | 2026-12-02 | 3 à 20 (ADR 001) |
| Nombre d'Undercover et de Mr. White selon le nombre de joueurs (fixe ou réglable) ? | 2026-12-02 | Table par défaut, réglable (ADR 001) |
| Conditions de victoire exactes de chaque camp ? | 2026-12-02 | Règle classique (ADR 001) |
| Mr. White éliminé : devinette du mot des civils, et effet d'une bonne réponse ? | 2026-12-02 | Saisie vérifiée automatiquement ; juste → victoire seul (ADR 001) |
| Égalité au vote : revote, aucun éliminé, tirage ? | 2026-12-02 | Tirage au sort parmi les ex aequo (ADR 001) ; amendée le 2026-12-10 : Justicier en vie d'abord (ADR 002), revote en option (F-019) |
| Système de points cumulés entre parties ? | 2026-12-02 | Oui, barème classique, classement dérivé de l'historique |
| Taille maximale de l'historique, effacement ? | 2026-12-02 | 200 parties (confirmé) |
| Points des Infiltrés gagnant ensemble ? | 2026-12-02 | Seuls les infiltrés en vie marquent (10 / 6) |
| Rôles spéciaux : choix à la préparation, nombre d'exemplaires, cumul, minimum de joueurs ? | 2026-12-04 | Tranchée le 2026-12-04 (ADR 002) : interrupteur + cases, 1 exemplaire par rôle, pas de cumul (cumul en option depuis F-012, 2026-12-07), pas de minimum en plus de RG-1 |
| Rôles spéciaux : camps éligibles ; « si ce n'est pas Mr. White » vise le Vengeur ou sa cible ? | 2026-12-04 | Tranchée le 2026-12-04 (ADR 002) : tout camp, Vengeur jamais sur Mr. White |
| Vengeur : cible, caractère facultatif, test de victoire avant ou après ? | 2026-12-04 | Tranchée le 2026-12-04 (ADR 002) : tout joueur en vie (Mr. White ciblé devine), facultative, vengeance puis un seul test de victoire |
| Justicier éliminé, concerné par l'égalité, révélé ensuite ? | 2026-12-04 | Tranchée le 2026-12-04 (ADR 002) : éliminé → tirage ; concerné → tranche quand même ; reste révélé |
| Révélation à l'élimination, Fantôme (vote, parole), points, historique, noms EN ? | 2026-12-04 | Tranchée le 2026-12-04 (ADR 002) : révélé avec le camp ; vote à voix haute sans parler ; barème inchangé ; rôle et « éliminé par le Vengeur » gardés ; Ghost, Avenger, Judge |
| Répartition : Civils > infiltrés bloquant ou conseillé ? | 2026-12-07 | Tranchée le 2026-12-07 (utilisateur, F-008) : conseillé seulement ; restent bloquants au moins 1 infiltré et au moins 2 Civils. RG-1 réécrite |
| Premier à parler après une élimination ? | 2026-12-07 | Tranchée le 2026-12-07 (utilisateur, F-009) : 1er tour tiré au sort, jamais Mr. White ; ensuite, voisin de gauche = joueur en vie suivant l'éliminé au vote dans la liste, en bouclant, Mr. White compris ; après une vengeance, compté depuis le Vengeur. RG-4 réécrite |
| Cupidon : les liés le savent-ils ? Mr. White emporté devine-t-il ? Cumul avec le Vengeur ? Victoire ? Trop peu de joueurs ? | 2026-12-07 | Tranchée le 2026-12-07 (utilisateur, F-011) : oui, sur leur carte ; oui, il devine ; un seul rôle spécial par joueur (cumul = F-012) ; victoire par camp inchangée ; « Lancer » bloqué si les rôles cochés demandent plus de cartes que de joueurs |
| Cumul des rôles spéciaux : option, placement, ordre Vengeur / lié ? | 2026-12-07 | Tranchée le 2026-12-07 (utilisateur, F-012) : case « Cumuler les rôles spéciaux » décochée par défaut, mémorisée ; chaque rôle sur une carte tirée au hasard parmi toutes (Cupidon sur 2 cartes différentes, Vengeur jamais Mr. White) ; vengeance d'abord, puis le lié emporté, puis un seul test de victoire |
| Bilan de soirée : définition d'une soirée, affichage, faits marquants, affichage automatique ? | 2026-12-10 | Tranchée le 2026-12-10 (utilisateur, F-020) : soirée = parties sans pause de plus de 6 h, en cours si la dernière date de 6 h au plus ; onglet « Ce soir » / « Depuis toujours » du Classement + raccourci à la fin et à la préparation avec retour sans perte ; meilleur infiltré, plus longue série, Mr. White devin, sans rôles spéciaux ; sur demande uniquement |
| Seulement mes paires : minimum, paires épuisées, mémorisation, articulation avec F-016 ? | 2026-12-10 | Tranchée le 2026-12-10 (agent, délégation de l'utilisateur, choix validés par l'utilisateur le 2026-12-11 : `docs/arbitrages-autonomes.md`, spec F-017) : 1 paire suffit, case désactivée avec raison sans paire ; cycle recommencé avec information ; mémorisée ; filtres F-016 ignorés |
| Catégories et niveaux : liste, niveaux, étiquetage, paires perso, seuil, mémorisation ? | 2026-12-10 | Tranchée le 2026-12-10 (utilisateur : préparation, aucun filtre par défaut, étiquetage par l'agent, banque enrichissable ; agent pour le reste, validé par l'utilisateur le 2026-12-11, spec F-016, ADR 004) : 11 catégories communes, 3 niveaux, paires perso exclues sous filtre, 0 paire bloque « Lancer », filtres mémorisés |
| Installation et protection : emplacement, refus de l'invite, rappel, état, effacement ? | 2026-12-10 | Tranchée le 2026-12-10 (utilisateur : invite native, consignes iOS / Firefox, masqué en standalone ; agent pour le reste, validé par l'utilisateur le 2026-12-11, spec F-024) : accueil et Sauvegarde ; consigne après refus ; rappel à 10 parties, « Plus tard » +10 ; 3 lignes d'état ; « Exporter d'abord » |
| Revote : égalité au revote, Justicier, tour de défense, historique ? | 2026-12-10 | Tranchée le 2026-12-10 (utilisateur : option au lancement, tirage par défaut ; agent pour le reste, validé par l'utilisateur le 2026-12-11, spec F-019, ADR 001 amendée) : tirage après un seul revote ; Justicier d'emblée ; consigne de défense ; rien dans l'historique |
| Désigner puis révéler : remplace la confirmation ? annulation après tirage, Justicier ? Vengeur, Cupidon ? option ? | 2026-12-10 | Tranchée le 2026-12-10 (agent, délégation, validé par l'utilisateur le 2026-12-11, spec F-015, ADR 001 amendée) : remplace ; annuler ramène au vote ; vote seulement ; comportement par défaut |
| Renommer / fusionner : alias ou réécriture, même partie, annulation, liste mémorisée, export ? | 2026-12-10 | Tranchée le 2026-12-10 (utilisateur : réécriture confirmée, export proposé avant, ADR 003 ; agent pour le reste, validé par l'utilisateur le 2026-12-11, spec F-023) : fusion refusée si même partie ; pas d'annulation ; liste mémorisée réécrite |
| Statistiques et titres : historique ancien, titres et seuils, exclusivité, plafond de 200 ? | 2026-12-10 | Tranchée le 2026-12-10 (agent, délégation, validé par l'utilisateur le 2026-12-11, spec F-021) : tout compté ; 5 titres à minimum ; exclusifs, partagés, cumulables ; mention du plafond |
| Réglages : topbar, crans de texte, sons et vibrations, animations forcées, sauvegarde ? | 2026-12-10 | Tranchée le 2026-12-10 (utilisateur : aucune dépendance ni fichier audio ; agent pour le reste, validé par l'utilisateur le 2026-12-11, spec F-022) : topbar gardée ; 100 / 115 / 130 % ; vibrations coupées par défaut, aucun son ; pas d'animations forcées ; hors sauvegarde |

## Hors périmètre (assumé)

- Jeu en réseau / multi-appareils, comptes, synchronisation, back-end.

## Contraintes réglementaires / normatives

- Aucune identifiée à ce jour (prénoms de joueurs stockés localement uniquement).
