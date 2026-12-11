# Arbitrages autonomes - validés par l'utilisateur le 2026-12-11

Session autonome du 2026-12-10 : l'utilisateur a délégué à l'agent toutes les questions ouvertes
des fiches F-015 à F-024. Chaque choix ci-dessous a été tranché par la recommandation la plus
simple et la plus cohérente avec l'existant ; il figure aussi dans la section Notes de sa spec
(« Choix par défaut de l'agent, à confirmer par l'utilisateur »). Pour en changer un : le dire,
la spec et ce fichier seront mis à jour avant l'implémentation.

Les décisions déjà prises par l'utilisateur le 2026-12-10 ne sont pas reprises ici (voir le
Contexte de chaque spec).

**Validation** : l'utilisateur a relu cette liste le 2026-12-11 et validé tous les choix tels quels
(« c'est parfait ») ; les items restants sont implémentés sur cette base.

## F-020 - Bilan de soirée

(choix validés par l'utilisateur le 2026-12-10, rien à relire)

## Implémentation

Avancement et choix d'implémentation tranchés par l'agent (en plus de ceux des specs). Chaque item
livré est fusionné dans `main` ; le déploiement en production attend ton approbation.

### F-020 - livré (PR fusionnée dans `main`)
- Raccourci « Bilan de la soirée » : sur la préparation, sous le titre « Joueurs » (la barre fixe
  Retour / Lancer reste légère à 320 px) ; sur la fin, entre « Rejouer » et « Accueil ».
- Le bilan s'ouvre par-dessus l'écran quitté, qui reste monté mais masqué : rien n'est perdu au
  retour ; la page revient en haut (pas à la position de défilement d'origine).
- Faits marquants en une ligne chacun, ex. « Meilleur infiltré : Alice et Chloé, 1 victoire ».
- Liste nommée « Podium du soir » (« Tonight's podium »).
- Date de partie lue seulement au format ISO (`AAAA-MM-JJTHH:MM…`) ; autre format = ignorée du bilan.

### F-016, F-017 - livrés le 2026-12-11 (branche `feat/f-016-f-017-paires`, PR #5 fusionnée dans `main`)
- Section « Mots » sous les rôles spéciaux ; son en-tête (bouton `aria-expanded`) porte « Mots » et
  le résumé : « Toutes les paires (N) », « Seulement mes paires (N) » ou « Facile · 3 catégories
  (N paires) » (niveau seul : « Facile (N paires) » ; catégories seules : « 3 catégories (N paires) »).
- Compte affiché : « N paires disponibles » (candidates réelles du tirage).
- « Vos paires perso ne sont pas comptées… » n'apparaît que s'il existe des paires perso.
- Textes au vouvoiement, repris tels quels des specs (le reste de l'app mêle tu et vous).
- Modifier un choix de mots compte comme une modification : « Retour » demande confirmation.
- Banque indisponible : filtres ignorés au tirage (paires perso jouées), même si un filtre est coché.
- Réglages mémorisés : seuls les champs hors défaut sont écrits (`categories` si une catégorie est
  décochée, `niveau` s'il est choisi, `seulementMesPaires` si coché et des paires perso existent).
- « Rejouer » avec un filtre devenu vide : refus générique (« aucune paire ») et la raison du
  filtre sous « Lancer ».

### F-024 - livré le 2026-12-11 (branche `feat/f-024-proteger-installer`, PR #6 fusionnée dans `main`)
- Sans navigateur (tests), le port `Installation` est inerte : jamais installée, consigne générique.
- Après l'invite native (acceptée, refusée ou en erreur), l'événement est jeté ; un refus donne la
  consigne générique même sur Samsung Internet ou Edge (pas de consigne par navigateur Chromium).
- Pendant l'invite native, l'état reste « invite » : un deuxième appui ne rouvre rien (pas de feuille).
- Feuille de consigne : retour du système géré par une entrée d'historique propre à la feuille,
  qui ne quitte jamais l'écran (accueil ou Sauvegarde) ; un seul élément focalisable (« Fermer »).
- iOS : l'étape « Ajouter » n'a pas d'illustration (texte seul) ; icônes Partager, ajout et ⋮ en SVG maison.
- Bandeau : texte au vouvoiement de la spec, même sans export jamais fait (« depuis votre dernière
  sauvegarde ») ; boutons « Plus tard » puis « Exporter » (primaire), au-dessus des boutons.
- « Plus tard » mémorise la date du report : le bandeau revient quand 10 parties sont datées après
  elle (et au moins 10 après le dernier export) ; le nombre affiché compte depuis le dernier export.
- Écriture de la date refusée : l'export ou le report vaut pour la session (bandeau masqué), le
  rappel revient au prochain lancement.
- Date du dernier export lisible seulement au format ISO (`AAAA-MM-JJTHH:MM…`), sinon mise de côté.
- Ligne « Stockage protégé » affichée une fois la réponse du navigateur reçue (pas d'état d'attente).
- « Exporter d'abord » : bouton pleine largeur au-dessus de NON / OUI ; le focus reste sur NON à l'ouverture.

### F-019 - livré le 2026-12-11 (branche `feat/f-019-f-015-vote`, commit local)
- Case « Revote entre les ex aequo » dans sa propre section « Égalité au vote », sous les rôles
  spéciaux et au-dessus de « Mots » ; la cocher compte comme une modification (« Retour » confirmé).
- À la sélection des ex aequo, option cochée : consigne « Touchez les joueurs à égalité, puis lancez
  le revote. » (au lieu de « … puis tirez au sort. »).
- Ex aequo du revote rangés dans l'ordre de la liste, quel que soit l'ordre de sélection.
- Écran « Revote » : titre « Revote » gardé pendant « Encore égalité » ; « Annuler » de la nouvelle
  égalité ramène au revote ; « Retour au vote » et « Encore égalité » (principal) en barre fixe.
- « Retour au vote » réutilise l'action `annulerTirage` (même effet : retour au vote complet) ;
  remplacée ensuite par `retourAuVote` avec F-015 (ci-dessous), `annulerTirage` supprimée.
- EN : « Revote between them » (bouton de validation), « Tap the tied players, then start the
  revote. » ; titre « Revote » identique dans les deux langues.
- Clé `bilan.et` renommée `commun.et`, partagée par le bilan et le revote.

### F-015 - livré le 2026-12-11 (branche `feat/f-019-f-015-vote`, commit local)
- Écran « désigné » : titre « Vote », carte face cachée (couleur et filigrane du dos des cartes),
  « Révéler son rôle » (principal) puis « Annuler » puis « Abandonner », dans la colonne d'actions
  de l'élimination ; mention de l'origine sous la carte.
- Sans animation de retournement (rien à couper avec `prefers-reduced-motion`).
- `vote.tirage` supprimé du modèle : une partie enregistrée avec `tirage: null` reprend au vote,
  avec un tiré au sort en attente reprend sur sa désignation « tirage » (tiré au sort éliminé entre
  temps : partie mise de côté).
- Au vote, l'action `eliminer` est refusée : seule la cible du Vengeur l'utilise ; « Retour au vote »
  du revote devient l'action `retourAuVote` (au lieu de `annulerTirage`, supprimée).
- Double appui : un 2e appui arrivé sur « Révéler son rôle » ou « Annuler » est ignoré (comme
  « Continuer »).
- EN : « Drawn at random among the tied players », « Chosen by the Judge ».

### F-021 - livré le 2026-12-11 (branche `feat/f-021-f-023-fiche-joueur`)
- La fiche joueur (F-023 Req-1) est livrée avec F-021 : cartes « Depuis toujours », suite du
  classement et joueurs du podium « Ce soir » sont des boutons « Fiche d’Alice » (EN « Profile of
  Alice »), qui gardent leur contenu visible ; la fiche remplace l'écran Classement, « Retour » le
  retrouve sur l'onglet quitté.
- Statistiques en liste « libellé : valeur » : Parties, Points, Victoires « 2 (67 %) », Victoires en
  Civil, Victoires en infiltré, Rôles tenus « Civil : 2 · Undercover : 1 · Mr. White : 0 »,
  Éliminé au 1er tour, Parties finies en vie, Devinettes réussies, Rôles spéciaux tenus « Fantôme :
  1 · Vengeur : 2 » (ordre fixe Fantôme, Vengeur, Justicier, Cupidon).
- Rôles spéciaux cumulés (F-012) : chaque rôle tenu dans une partie compte une fois.
- Mention : « Sur 1 partie enregistrée… » au singulier ; la complétion « Les plus anciennes… »
  s'affiche dès que l'historique compte 200 parties (plafond).
- Titres dans l'ordre du tableau de la spec ; le nombre affiché est celui du détenteur.

### F-023 - livré le 2026-12-11 (branche `feat/f-021-f-023-fiche-joueur`)
- Une fusion est un renommage vers le nom affiché de la cible (orthographe de sa partie la plus
  récente) : une seule fonction de domaine, `renommerJoueur`, et un seul cas d'usage.
- Clé de joueur : une seule implémentation `cleDeJoueur` dans `historique` (contexte amont de
  `partie` et `classement`), reprise sous leurs anciens noms.
- Renommer vers le nom d'un autre joueur : la proposition et la confirmation ne font qu'une
  fenêtre (« Maxime existe déjà : fusionner Max avec Maxime ? », effet, nombre de parties,
  « Exporter d'abord », Oui / Non).
- Le refus « même partie » s'affiche dans la fiche (alerte) dès le choix de la cible, avant toute
  confirmation ; date au format court de la langue (« 08/12/2026 »).
- « <n> parties modifiées » compte les parties dont un nom change vraiment (correction de casse :
  parties déjà à la bonne orthographe exclues) ; rien à changer : aucune écriture.
- Liste mémorisée non écrite : message « <n> parties mises à jour. La liste des joueurs de la
  préparation garde l’ancien nom. » ; autre échec que le quota : message « stockage indisponible ».
- Messages de nom invalide repris de la préparation (« Le nom ne peut pas être vide »,
  « 20 caractères maximum ») ; « Annuler » ferme le champ ou la liste.
- Après « Oui » ou « Non », la fiche revient à ses deux boutons ; le message de succès reste
  affiché sur la fiche jusqu'à la sortie.

### F-022 - livré le 2026-12-11 (branche `feat/f-022-reglages-audit`, commits locaux)
- Bouton « Réglages » en 6e secondaire de l'accueil (après « Sauvegarde ») : la grille à 2
  colonnes n'a plus de bouton orphelin.
- Valeur inconnue d'un champ de F-022 : ce champ seul revient à son défaut, sans mettre de côté les
  préférences (langue et thème gardés) ; langue ou thème inconnus : préférences mises de côté, comme
  avant.
- « Système » : `data-theme` reçoit le thème affiché (`light` / `dark`), calculé par l'app ; la
  barre du navigateur suit. Sans `matchMedia` : clair.
- Écriture refusée : message seulement sur l'écran Réglages (la topbar ailleurs journalise sans
  message) ; « quota » → « espace de stockage plein », autre cause → « stockage du navigateur
  indisponible ». Le message disparaît à la prochaine écriture réussie.
- Vibrations : à chaque entrée sur l'écran d'élimination, y compris le lié de Cupidon et la cible
  du Vengeur ; interrupteur affiché coupé sur un appareil sans vibration, même si la préférence
  mémorisée est « activée ».
- « Réduites » : une règle globale coupe animations, transitions et défilement doux sous
  `data-animations="reduites"` ; le défilement de la préparation (constat 8) la respecte aussi.
- Aperçu « Aa » unique sous les crans (il suit la taille choisie) ; noms de langue écrits dans
  leur langue (« Français », « English ») dans les deux catalogues.

### Audit UX/UI du 2026-12-10, constats 6, 9, 10, 11, 12 - traités le 2026-12-11 (même branche)
- 9 : icône d'espion en masque CSS (couleur du texte) plutôt qu'en image (SVG noir, invisible en
  sombre) ; bouton orphelin devenu sans objet avec « Réglages ».
- 10 : message après l'export de l'écran Sauvegarde seulement (le rappel de l'accueil disparaît
  déjà à l'export ; « Exporter d'abord » garde la confirmation ouverte) ; tutoiement, comme le
  reste de l'écran Sauvegarde.
- 11 : « Annuler » dans la barre fixe, sans minuterie : il reste jusqu'à l'action suivante (ajout,
  retrait) ou jusqu'à la sortie de l'écran ; le focus n'est pas déplacé.
- 12 : corrigé par l'application des préférences avant le premier rendu (F-022), sans script en
  ligne dans `index.html`.

## F-017 - Seulement mes paires

Spec : `docs/specs/details/METIER/F-017-seulement-mes-paires.spec.md`

- Minimum de paires perso pour l'option ? → 1 ; sans paire perso, case affichée désactivée avec sa raison.
- Toutes les paires perso jouées récemment ? → le cycle recommence (jamais bloquant), information affichée à la préparation.
- Option mémorisée ? → oui, comme les autres réglages, et reprise par « Rejouer ».
- Avec F-016 ? → filtres de catégories et de niveau ignorés, affichés désactivés, valeurs conservées.
- « Rejouer » alors qu'il n'y a plus de paire perso ? → lancement refusé, message dédié (pas de bascule silencieuse sur la banque).
- Libellé ? → « Seulement mes paires » (EN « Only my pairs »).
- Consigné dans l'historique ? → non.

## F-016 - Catégories et niveaux des paires

Spec : `docs/specs/details/METIER/F-016-categories-niveaux.spec.md` - ADR 004

- Catégories ? → 11, communes FR / EN : Animaux, Nourriture et boissons, Objets et maison, Vêtements et accessoires, Transports, Lieux, Métiers et personnages, Imaginaire, Sports jeux et musique, Nature et météo, Divers.
- Plusieurs catégories par paire ? → non, une seule (à défaut : Divers).
- Niveaux ? → 3 : Facile, Normal, Subtil (EN Easy, Normal, Tricky), critères écrits dans la spec.
- Volumes ? → au moins 15 paires par catégorie et 60 par niveau, dans chaque langue (banque enrichie au besoin).
- Paires perso ? → exclues dès qu'un filtre est actif (non classées) ; candidates sans filtre, comme aujourd'hui.
- Filtre trop restrictif ? → seul « 0 paire » bloque « Lancer », raison affichée ; pas de repli silencieux.
- Filtres mémorisés ? → oui, repris par « Rejouer » ; le résumé de la section repliée rappelle le filtre en cours.
- Interface ? → section « Mots » repliée ; catégories en cases (toutes cochées = aucun filtre), niveau en choix unique « Tous niveaux » par défaut.
- Consigné dans l'historique ? → non.

## F-024 - Protéger l'historique et installer l'app

Spec : `docs/specs/details/METIER/F-024-proteger-historique-installer.spec.md`

- Où vit le bouton « Installer l'app » ? → accueil, et écran Sauvegarde (ligne « App installée : non ») ; pas à la fin de partie ni dans Réglages.
- Après un refus de l'invite native ? → le bouton reste et ouvre la consigne du menu, jamais inerte.
- Autres navigateurs (Firefox desktop, Safari macOS…) ? → consigne générique « si votre navigateur le propose ».
- Rappel de sauvegarde ? → bandeau sur l'accueil seulement, dès 10 parties sans export ; « Plus tard » reporte de 10 parties ; pas de « Ne plus me rappeler » ni de critère en jours.
- État de protection ? → 3 lignes factuelles sur l'écran Sauvegarde (dernière sauvegarde, app installée, stockage protégé), sans verdict global.
- Effacer l'historique ? → la confirmation propose « Exporter d'abord » et reste ouverte.
- Stockage ? → clé `undercover:protection` (date du dernier export, date du report), hors export.

## F-019 - Revote entre les ex aequo

Spec : `docs/specs/details/METIER/F-019-revote-ex-aequo.spec.md` - ADR 001 amendée, RG-5 réécrite

- Égalité au revote ? → tirage au sort parmi les ex aequo du revote ; un seul revote.
- Justicier en vie avec l'option ? → il tranche d'emblée, pas de revote.
- Tour de défense ? → consigne affichée (« chacun se défend à tour de rôle, dans l'ordre de la liste »), pas de tour géré par l'app.
- Retour arrière pendant le revote ? → « Retour au vote » ramène au vote complet sans élimination.
- Éliminé au revote ? → compte comme éliminé au vote (premier à parler ensuite, rôles spéciaux).
- Option consignée dans l'historique ? → non ; « Rejouer » la lit dans les réglages mémorisés.
- Option modifiable en cours de partie ? → non, fixée au lancement.

## F-015 - Désigner puis révéler

Spec : `docs/specs/details/METIER/F-015-designer-puis-reveler.spec.md` - ADR 001 amendée, RG-5 réécrite

- Remplace ou complète la confirmation « Éliminer <nom> ? » ? → remplace (même nombre d'appuis).
- Comportement par défaut ou option ? → par défaut, sans option.
- « Annuler » après un tirage au sort ? → retour au vote complet (comme NON aujourd'hui), nouveau tirage possible.
- « Annuler » après le choix du Justicier ? → retour au vote complet, le Justicier reste révélé.
- Cible du Vengeur, lié de Cupidon ? → inchangés : seule l'élimination du vote passe par la désignation.
- Rechargement pendant la désignation ? → désignation enregistrée, rôle toujours caché.
- Texte ? → épicène « <nom> est désigné·e » ; mention « Tiré au sort parmi les ex aequo » ou « Choisi par le Justicier ».

## F-023 - Renommer / fusionner un joueur

Spec : `docs/specs/details/METIER/F-023-renommer-fusionner-joueur.spec.md` - ADR 003

- Fusion de deux joueurs d'une même partie ? → refusée, raison et date affichées.
- Annuler une fusion ? → impossible dans l'app ; « Exporter d'abord » est le filet.
- Liste des joueurs mémorisés ? → réécrite aussi ; paires perso, réglages, préférences jamais touchés.
- Nom gardé à la fusion ? → celui de la cible choisie.
- Renommer vers le nom d'un autre joueur ? → proposition de fusion.
- Point d'entrée ? → fiche joueur en touchant une carte du classement (partagée avec F-021) ; actions masquées quand le classement est ouvert par le raccourci du bilan (F-020).
- Import d'une sauvegarde antérieure ? → les parties déjà présentes gardent le nouveau nom ; les autres arrivent avec l'ancien.

## F-021 - Statistiques et titres par joueur

Spec : `docs/specs/details/METIER/F-021-statistiques-titres-joueur.spec.md`

- Historique ancien (avant les rôles spéciaux) ? → tout est compté ; champ absent = aucun rôle spécial, sans mention.
- Titres ? → 5 : Maître de l'infiltration (≥ 2 victoires en infiltré), Devin (≥ 1 devinette), Pilier des Civils (≥ 3 victoires en Civil), Toujours suspecté (≥ 2 éliminations au 1er tour), Increvable (≥ 3 parties finies en vie).
- Nombres ou taux ? → nombres (pas de seuil d'éligibilité en parties).
- Exclusifs ou cumulables ? → exclusifs au meilleur, partagés en cas d'ex aequo, cumulables par joueur.
- Plafond de 200 parties ? → mention sur chaque fiche, complétée quand il est atteint.
- Titres sur les rôles spéciaux ? → non (comme les faits marquants de F-020).
- Où ? → fiche joueur seulement, pas de badge dans la liste du classement ; statistiques depuis toujours.

## F-022 - Écran Réglages

Spec : `docs/specs/details/METIER/F-022-ecran-reglages.spec.md`

- Sons ? → aucun (ni fichier, ni Web Audio) ; vibrations seulement, retour visuel inchangé.
- Vibrations ? → coupées par défaut ; à la révélation du rôle d'un éliminé et à la fin de partie.
- Appareil sans vibration (iPhone) ? → interrupteur affiché désactivé avec sa raison.
- Langue et thème dans la topbar ? → y restent en raccourci (thème : bascule clair / sombre).
- Thème ? → Clair / Sombre / Système ; « Système » par défaut pour une nouvelle installation, préférences existantes gardées.
- Taille du texte ? → 3 crans : 100 / 115 / 130 %, en plus du réglage du téléphone.
- Animations ? → « Comme le système » / « Réduites » ; pas d'animations forcées.
- Réglages dans la sauvegarde ? → non.
- Installer l'app et état de protection dans Réglages ? → non, restent à l'accueil et sur l'écran Sauvegarde (F-024).
