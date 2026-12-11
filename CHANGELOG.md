# Journal des versions

Toutes les évolutions notables d'Undercover, de la plus récente à la plus ancienne. Le format suit
[Keep a Changelog 1.1.0](https://keepachangelog.com/fr/1.1.0/) et les numéros de version
[Semantic Versioning 2.0.0](https://semver.org/lang/fr/). La version en service s'affiche dans
l'app, sur l'accueil et dans Réglages → À propos.

## [Non publié]

## [1.7.0] - 2026-12-11

### Ajouté

- Numéro de version de l'app affiché en bas de l'accueil et dans Réglages → À propos, avec un lien
  vers ce journal des versions (F-025)
- Ambiance « enquête » : titres, mot secret et rôle révélé en police pochoir Black Ops One,
  mentions « Gagnant », « Éliminé » et rôles spéciaux façon tampon (Stardos Stencil) ; polices
  intégrées à l'app, disponibles hors ligne (F-026)

### Corrigé

- Barre du haut : avec un texte « Très grande » et une police large, le nom de l'app et les
  boutons passent à la ligne au lieu de déborder de l'écran ; le focus clavier n'est plus caché
  sous la barre d'actions

## [1.6.0] - 2026-12-11

### Ajouté

- Le joueur désigné par le vote apparaît d'abord face cachée : « Révéler son rôle » l'élimine,
  « Annuler » ramène au vote (F-015)
- Option « Revote entre les ex aequo » : en cas d'égalité, un second vote entre les seuls ex aequo
  avant le tirage au sort (F-019)
- Fiche de chaque joueur depuis le classement : statistiques et titres (F-021)
- Renommer un joueur ou le fusionner avec un autre depuis sa fiche, dans tout l'historique (F-023)
- Écran Réglages : langue, thème clair, sombre ou système, taille du texte, animations réduites et
  vibrations (F-022)

### Modifié

- Historique : le nombre de joueurs se lit sous les mots de la partie (audit UX/UI du 2026-12-10,
  constat 6)
- Accueil : l'icône d'espion occupe le vide central, les boutons sont mieux répartis (audit UX/UI
  du 2026-12-10, constat 9)
- Sauvegarde : un message confirme l'export du fichier (audit UX/UI du 2026-12-10, constat 10)
- Mes paires : une paire retirée peut être rétablie par « Annuler » (audit UX/UI du 2026-12-10,
  constat 11)

### Corrigé

- Plus de flash clair ou sombre au lancement : le thème choisi s'applique dès l'ouverture (audit
  UX/UI du 2026-12-10, constat 12)
- Préparation : le focus clavier reste sur la flèche après « Monter » ou « Descendre »
  (A11Y-FOCUS-MONTER)
- Fenêtres de confirmation et pop-up « C'est ton tour » : le focus clavier y reste piégé, Échap
  les ferme (A11Y-001)
- Le focus clavier va au titre de l'écran quand l'élément focalisé disparaît, et le titre de
  l'onglet suit l'écran (A11Y-002)
- Un élément focalisé au clavier n'est plus caché sous la barre d'actions fixe (A11Y-003)
- L'élimination est annoncée aux lecteurs d'écran (A11Y-004)
- Cartes du classement : rang et points lus par les lecteurs d'écran (A11Y-005)
- Fin de partie et historique : « Éliminé » écrit sur la carte d'un joueur éliminé par le vote
  (A11Y-006)
- Onglets du classement utilisables aux flèches du clavier (A11Y-007)
- Tour de parole : le rôle spécial révélé d'un joueur est lu par les lecteurs d'écran (A11Y-008)
- « Révéler son rôle » précise quel joueur est désigné (A11Y-009)
- Boutons FR / EN nommés par leur texte visible (A11Y-010)
- Préparation : la nouvelle répartition des rôles est annoncée à chaque changement (A11Y-011)
- Mes paires : champ obligatoire ou en erreur signalé aux lecteurs d'écran (A11Y-012)
- Choix et onglets sélectionnés visibles en mode de contraste élevé (A11Y-013)

## [1.5.0] - 2026-12-11

### Ajouté

- Bouton « Installer l'app » sur l'accueil et l'écran Sauvegarde, avec la marche à suivre selon le
  téléphone, et rappel d'exporter ses données toutes les 10 parties (F-024)

## [1.4.0] - 2026-12-11

### Ajouté

- Option « Seulement mes paires » : ne tirer que ses propres paires de mots (F-017)
- Catégories et niveaux de difficulté des paires à choisir avant la partie ; banques enrichies à
  454 paires en français et 436 en anglais (F-016)

## [1.3.0] - 2026-12-10

### Ajouté

- Bilan de soirée : podium et faits marquants des parties de la soirée, depuis le classement, la
  fin de partie et la préparation (F-020)

## [1.2.0] - 2026-12-10

### Ajouté

- Plus de Civils que d'infiltrés devient un simple conseil à la préparation (F-008)
- Pop-up « C'est ton tour » avec le prénom en grand avant chaque carte (UX-011)
- Le premier à parler est le voisin de gauche de l'éliminé, à partir du 2e tour (F-009)
- Ordre de distribution des cartes tiré au hasard (F-010)
- Rôle spécial Cupidon : deux joueurs liés, éliminés ensemble (F-011)
- Option « Cumuler les rôles spéciaux » : un joueur peut en tenir plusieurs (F-012)

### Modifié

- Égalité au vote : « Annuler » et « Tirer au sort » restent à portée de pouce en bas de l'écran
  (UX-012)
- Cartes à plusieurs rôles, élimination par le destin, écran de fin et règles mieux hiérarchisés
  (audit UX/UI du 2026-12-07)
- Vote : la carte « Égalité » reste visible jusqu'à 9 joueurs, prénoms longs coupés proprement,
  « Retirer » de Mes paires d'un seul tenant (audit UX/UI du 2026-12-10, constats 1 à 5, 7 et 8)

## [1.1.0] - 2026-12-04

### Ajouté

- Rôles spéciaux Fantôme, Vengeur et Justicier, à activer à la préparation (F-007)

### Corrigé

- Plus de défilement horizontal à 360 px, contrastes lisibles en thème sombre, confirmation
  toujours au premier plan, retour Android qui ne ferme plus l'app, réglages de la dernière partie
  reproposés, écran gardé allumé pendant la partie (audit UX/UI du 2026-12-04)

## [1.0.0] - 2026-12-04

### Ajouté

- Partie complète sur un seul téléphone : préparation de 3 à 20 joueurs, distribution des mots
  face cachée, tour de parole, vote, élimination, devinette de Mr. White, points et reprise après
  fermeture (F-001)
- Banque intégrée de 337 paires de mots, sans répétition récente (NF-006)
- Paires de mots perso (F-002)
- Historique des parties (F-003)
- Classement cumulé des joueurs (F-004)
- App installable sur le téléphone et jouable hors ligne (NF-002)
- Mise à jour automatique de l'app installée, appliquée sur l'accueil (F-005)
- Icône d'espion (F-006)
- Stockage protégé contre l'effacement automatique du navigateur (NF-003)
- Partie en anglais, avec sa propre banque de mots (NF-004)
- Sauvegarde : export et import des données (NF-005)
- Écrans de fin, préparation, élimination et règles du jeu revus pour le téléphone (UX-001 à
  UX-010)

### Sécurité

- En-têtes de sécurité et politique de contenu stricte sur le site (SEC-001)
