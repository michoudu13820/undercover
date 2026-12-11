---
id: F-026
title: Polices « enquête » (Black Ops One, Stardos Stencil)
category: Metier
priority: Nice-to-Have
complexity: Facile
status: Livré
depends_on: [F-022, NF-002, SEC-001]
---

# F-026 — Polices « enquête »

## Contexte

- Situation actuelle : toute l'app est en police système (`--font-sans` de
  `src/styles/tokens.css`) ; aucune police n'est téléchargée (F-022 l'a même exclu de son
  périmètre). La CSP de `netlify.toml` (SEC-001) n'autorise que `font-src 'self'` ; le pré-cache
  Workbox (`vite.config.ts`, `globPatterns`) ne prend que `js,css,html,svg,png,webmanifest`.
- Problème identifié : l'ambiance « enquête / détective » du jeu ne passe pas par la typographie ;
  les moments forts (mot secret, rôle révélé, titres) ont le même aspect que le texte courant.
- Décision de l'utilisateur (2026-12-11) : **Black Ops One** pour les titres des écrans, le mot
  secret et le rôle révélé ; **Stardos Stencil** pour les éléments « façon tampon » (liste laissée
  à l'agent, d'après les écrans réels) ; le **texte courant garde la police système**.
- Licences : les deux polices sont sous **SIL Open Font License 1.1** (permissive, compatible
  avec la politique de licences du projet) ; redistribution permise avec le texte de la licence,
  pas de vente seule, nom réservé si la police est modifiée (le sous-ensemble Google « latin »
  est la police d'origine telle que distribuée).
- Références : F-022 Req-4 (taille du texte, 320 px, mot de 30 caractères) et Req-5 (animations
  réduites) ; NF-002 (hors ligne) ; SEC-001 (CSP) ; `docs/ARCHITECTURE.md` (« Hors ligne total »,
  « Données personnelles ») ; WCAG 2.2 (1.4.3 contraste, 1.4.4 redimensionnement, 1.4.12
  espacement du texte, 2.3.3 animations).

## Objectifs

- ✅ Donner une identité « dossier d'enquête » aux titres, au mot secret et au rôle révélé
  (Black Ops One)
- ✅ Marquer comme un tampon les verdicts courts (gagnant, éliminé, origine d'une désignation,
  rôle spécial) (Stardos Stencil)
- ✅ Polices servies par l'app elle-même, disponibles hors ligne, sans aucune requête vers Google
- ✅ Garder le jeu jouable et lisible si une police ne charge pas
- 🚫 Hors périmètre : police du texte courant, des boutons, des champs et de la topbar (police
  système) ; réglage pour choisir ou couper les polices (pourra venir dans les Réglages F-022) ;
  nouvelles couleurs ; icônes ou illustrations « enquête » ; dépendance npm de polices
  (`@fontsource/*`) ; polices pour d'autres écritures que le latin

## Exigences fonctionnelles

### Req-1 — Black Ops One : titres, mot secret, rôle révélé

**Critères d'acceptation**
- Sont en Black Ops One, et seulement eux :
  - le **titre de chaque écran** (`<h1 class="ecran__titre">`, 17 écrans, titre de l'écran de fin
    compris : « Victoire des Civils »… dans `DetailResultat.tsx`) ;
  - le **mot secret** de la carte retournée (`.carte__mot` de `FaceCarte.tsx`, à la distribution
    et sur la tuile du tour de parole), « Tu es Mr. White » compris ;
  - le **rôle révélé** : camp et rôles spéciaux de l'éliminé (`.elimination__role`, avec
    `--special`, `Elimination.tsx`), camp de chaque carte de fin et du détail de l'historique
    (`.carte-fin__role`, `DetailResultat.tsx`), rôle spécial déjà révélé sur la carte désignée
    (`.designation__role`, `Designation.tsx`).
- Les sous-titres (`<h2>`, `<h3>`), boutons, libellés et textes d'aide restent en police système.
- Black Ops One n'existe qu'en un poids : aucun gras synthétisé (faux gras) par le navigateur.

**Cas limites**
- Titre égal au prénom du joueur (fiche joueur F-021, `FicheJoueur.tsx`) de 20 caractères à
  320 px, taille « Très grande » : coupé à la ligne, jamais hors de l'écran.
- Mot ou prénom avec un caractère absent de la police (lettre hors latin, emoji) : ce caractère
  s'affiche dans la police de repli, le reste dans Black Ops One ; rien n'est remplacé par un carré.

### Req-2 — Stardos Stencil : tampons

**Critères d'acceptation**
- Sont en Stardos Stencil, style **tampon** (capitales, interlettrage léger, bordure fine de la
  couleur du texte, coins peu arrondis), et seulement eux :
  - le badge « **Gagnant** » des cartes de fin et du détail de l'historique (`.carte-fin__badge`,
    `DetailResultat.tsx`) ;
  - la mention d'**élimination** des mêmes cartes : « Éliminé », « Éliminé par le Vengeur »,
    « Éliminé par le destin » (`.carte-fin__detail`, `DetailResultat.tsx`) ;
  - l'**origine de la désignation** : « Tiré au sort parmi les ex aequo », « Choisi par le
    Justicier » (`.designation__origine`, `Designation.tsx`) ;
  - les **badges de rôle spécial** : sous le mot de la carte retournée (« Rôle spécial :
    Vengeur », `.carte__role-special`, `FaceCarte.tsx`), sur la carte de vote d'un joueur dont le
    rôle est révélé (`.cible__role`, `Vote.tsx`) et sur les cartes de fin (`.carte-fin__speciaux`,
    `DetailResultat.tsx`).
- Les deux tampons courts (« Gagnant », « Éliminé… ») sont **légèrement inclinés** (−3° au plus) ;
  les autres restent droits (texte plus long, lu à la volée).
- Le tampon est **statique** : aucune animation d'apparition.
- Les couleurs restent celles d'aujourd'hui (paires de tokens déjà validées) : seuls la police,
  la casse, l'interlettrage, la bordure et l'inclinaison changent.

**Cas limites**
- Tampon long en capitales (« ÉLIMINÉ PAR LE VENGEUR », « TIRÉ AU SORT PARMI LES EX AEQUO ») à
  320 px, « Très grande » : coupé à la ligne **entre les mots**, la bordure suit le bloc, rien ne
  sort de la carte ni ne recouvre un autre texte.
- Plusieurs rôles spéciaux (cumul F-012, « Vengeur, Cupidon ») : un seul tampon, sur une ligne
  tant qu'il tient, sinon coupé entre les mots.
- Inclinaison et carte barrée (joueur éliminé, `carte-fin--elimine`) : le tampon reste lisible et
  ne chevauche pas le nom barré.

### Req-3 — Auto-hébergement, hors ligne, vie privée

**Critères d'acceptation**
- Les fichiers de police (WOFF2, sous-ensemble « latin ») sont **dans le dépôt** et servis par
  l'app (même origine) ; **aucune requête** vers `fonts.googleapis.com`, `fonts.gstatic.com` ni
  aucun autre domaine, ni au premier chargement ni en jeu.
- Ils sont **pré-cachés** par le service worker (NF-002) : après la première visite, hors ligne,
  les titres, mots et tampons s'affichent dans leur police.
- Le texte de la licence OFL de chaque police est dans le dépôt, à côté de ses fichiers, avec le
  copyright de l'auteur ; les crédits figurent dans le `README.md`.
- La CSP existante (`font-src 'self'`) reste inchangée et suffit.

**Cas limites**
- Première visite hors ligne (impossible aujourd'hui : l'app elle-même ne charge pas) : sans objet.
- Mise à jour de l'app qui change un fichier de police : nouveau nom par empreinte, ancien retiré
  du cache par `cleanupOutdatedCaches` (comme le reste de l'app shell).

### Req-4 — Repli : la police ne charge pas

**Critères d'acceptation**
- Chaque `@font-face` déclare `font-display: swap` : le texte s'affiche **aussitôt** en police de
  repli, puis dans la police dès qu'elle est prête ; jamais de texte invisible.
- La pile de repli est la police système (`--font-sans`) ; le mot secret et le rôle révélé restent
  en gras dans le repli, comme aujourd'hui.
- Police indisponible (fichier absent, erreur réseau avant mise en cache, navigateur qui refuse
  les polices web) : la partie se joue de bout en bout, tous les textes sont lisibles en police
  système ; aucun message d'erreur à l'écran, aucune erreur journalisée par l'app (le navigateur
  gère le repli, l'app n'a rien à corriger).

**Cas limites**
- Une seule des deux polices disponible : l'autre se replie seule, sans effet sur la première.
- Passage de la police de repli à la police chargée pendant qu'une carte est retournée : le mot
  reste dans la carte (pas de débordement après le changement de largeur).

### Req-5 — Lisibilité

**Critères d'acceptation**
- Sur un écran de **320 px** de large, aux tailles « Normale » et « Très grande » (F-022 Req-4),
  en thème **clair et sombre** :
  - un mot secret de 25 lettres (« Anticonstitutionnellement », paire perso) tient dans la carte
    retournée de la distribution et dans la tuile du tour de parole : coupé à la ligne si besoin,
    jamais hors de la carte, aucun défilement horizontal de l'écran ;
  - un prénom de 20 caractères tient dans le titre de la fiche joueur et dans la carte
    d'élimination (`{nom} quitte la partie.` reste en police système) ;
  - les tampons de Req-2 tiennent dans leur carte.
- Coupure d'un mot long : à la ligne dans le mot (comme F-022 Req-4 pour un mot de 30
  caractères), la taille du mot pouvant être réduite pour les mots longs (au-delà de 12
  caractères) afin de limiter le nombre de lignes : **3 lignes au plus** pour 25 lettres à
  « Très grande ».
- Contrastes WCAG 2.2 AA **inchangés** : aucune couleur ne change ; texte ≥ 4,5:1 (≥ 3:1 pour
  les titres et le mot, grand texte), bordure des tampons ≥ 3:1 sur leur fond.
- Taille minimale des tampons : `--font-size-sm` (0,85 rem) ; Stardos Stencil n'est jamais
  utilisée plus petit (ses traits ajourés se lisent mal en très petit) : `.carte-fin__speciaux`
  passe de `xs` à `sm`.
- Espacement du texte surchargé par l'utilisateur (WCAG 1.4.12) : rien n'est coupé ni masqué.

**Cas limites**
- Accents et caractères français et anglais : É È Ê Ë À Â Î Ï Ô Ù Û Ü Ç Œ Æ (et minuscules), ’ « »
  … – — et l'apostrophe droite s'affichent dans les deux polices.
- Capitales accentuées des tampons (« ÉLIMINÉ ») : l'accent n'est pas rogné par la bordure.
- Couleurs forcées (Contraste élevé Windows, A11Y-013) : la bordure des tampons prend la couleur
  système du texte.

### Req-6 — Animations réduites

**Critères d'acceptation**
- F-026 n'ajoute **aucune animation** : le tampon est statique, l'inclinaison est une simple mise
  en forme. Le retournement de carte existant garde son comportement (coupé par « Réduites »,
  F-022 Req-5).
- Si une animation de tampon est ajoutée plus tard, elle est coupée par « Réduites » et par
  `prefers-reduced-motion`, et l'état final s'affiche directement.

### Req-7 — Poids des fichiers

**Critères d'acceptation**
- Total des fichiers de police **< 100 Ko** (cible : < 60 Ko), chaque fichier < 50 Ko : WOFF2,
  sous-ensemble « latin » de Google Fonts (U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC,
  U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215,
  U+FEFF, U+FFFD), un seul fichier par police (Black Ops One 400, Stardos Stencil 700).
- `unicode-range` déclaré dans chaque `@font-face` (le navigateur ne télécharge la police que
  pour les caractères couverts).

**Cas limites**
- Hors ligne déjà en cache : aucun coût ; première visite en réseau lent : les textes s'affichent
  en repli (Req-4) le temps du chargement.

## Exigences non-fonctionnelles

- **Performance** : < 100 Ko de polices (Req-7) ajoutés au pré-cache ; aucune requête tierce ;
  pas de préchargement obligatoire (`font-display: swap` suffit ; un `preload` de Black Ops One
  est permis si l'empreinte du fichier le rend simple).
- **Sécurité / vie privée** : aucune requête hors de l'origine (Google Fonts en ligne écarté :
  adresse IP transmise à un tiers, contraire à la CSP SEC-001 et au hors ligne) ; CSP inchangée.
- **Licences** : SIL OFL 1.1 pour les deux polices, texte de licence dans le dépôt ; aucune
  dépendance npm nouvelle (fichiers récupérés une fois depuis Google Fonts ou le dépôt
  `google/fonts`, à leur dernière version publiée).
- **Compatibilité** : celle de F-001 (Safari iOS ≥ 16.4, Chrome Android ≥ 114, Firefox ≥ 115
  ESR) ; WOFF2, `font-display`, `unicode-range` et `font-synthesis` y sont pris en charge.
- **Accessibilité** : WCAG 2.2 AA inchangé (Req-5) ; la casse en capitales des tampons est de la
  mise en forme CSS (`text-transform`), le texte lu par les lecteurs d'écran est inchangé.

## Architecture

### Modèles / schémas

Sans objet : aucune donnée stockée, aucun changement de domaine.

### Workflow

- Fichiers : `src/assets/fonts/black-ops-one/` et `src/assets/fonts/stardos-stencil/`, chacun avec
  son `.woff2` et son `OFL.txt`. Importés par `url()` dans le CSS, ils passent par Vite (nom par
  empreinte sous `/assets/`, déjà servi `immutable` par `netlify.toml`).
- `src/styles/tokens.css` : deux `@font-face` (`font-display: swap`, `unicode-range`) et deux
  jetons, `--font-titre: 'Black Ops One', var(--font-sans)` et
  `--font-tampon: 'Stardos Stencil', var(--font-sans)` ; `src/styles/app.css` les applique aux
  classes de Req-1 et Req-2 (aucun composant React modifié, sauf besoin d'une classe pour les
  mots longs de Req-5).
- `vite.config.ts` : `woff2` ajouté à `workbox.globPatterns`.
- Faux gras : `font-synthesis: none` (ou `font-synthesis-weight: none`) sur les éléments en
  Black Ops One, `font-weight` gardé à 700 pour que le repli système reste en gras.

```mermaid
flowchart LR
  F[src/assets/fonts/*.woff2] -- build Vite --> A[/assets/*.woff2 empreinte/]
  A -- globPatterns woff2 --> SW[Pré-cache du service worker]
  CSS[tokens.css @font-face swap] --> A
  CSS -- échec --> R[Repli police système]
```

### API

Sans objet : aucune API HTTP (aucun back-end).

## Scénarios

```gherkin
Feature: Polices « enquête »

  Background:
    Given l'app est chargée et ses polices sont prêtes

  Scenario: Titres en Black Ops One
    When  j'ouvre l'accueil, puis la préparation
    Then  le titre de chaque écran est en Black Ops One
    And   les boutons et le texte courant sont en police système

  Scenario: Mot secret en Black Ops One
    Given une partie lancée
    When  je retourne ma carte à la distribution
    Then  le mot secret est en Black Ops One
    And   le badge « Rôle spécial : … » éventuel est un tampon en Stardos Stencil

  Scenario: Rôle révélé en Black Ops One
    Given un joueur désigné au vote
    When  je touche « Révéler son rôle »
    Then  « Son rôle : Undercover » est en Black Ops One              # [règle : le rôle révélé est en Black Ops One]

  Scenario: Tampons de l'écran de fin
    Given une partie terminée avec un joueur éliminé par le Vengeur
    When  l'écran de fin s'affiche
    Then  les camps des cartes sont en Black Ops One
    And   « GAGNANT » et « ÉLIMINÉ PAR LE VENGEUR » sont des tampons en Stardos Stencil
    And   le lecteur d'écran lit toujours « Gagnant » et « Éliminé par le Vengeur »

  Scenario: Origine de la désignation en tampon
    Given une égalité tranchée par tirage au sort
    When  la carte désignée s'affiche
    Then  « Tiré au sort parmi les ex aequo » est un tampon droit en Stardos Stencil

  Scenario: Aucune requête vers Google
    When  je joue une partie complète depuis une première visite
    Then  aucune requête ne part vers fonts.googleapis.com ni fonts.gstatic.com
    And   toutes les requêtes restent sur l'origine de l'app        # [règle : polices auto-hébergées]

  Scenario: Polices hors ligne
    Given l'app visitée une fois, service worker installé
    When  je recharge l'app hors ligne
    Then  les titres sont en Black Ops One et les tampons en Stardos Stencil

  Scenario: Police indisponible
    Given le fichier de Black Ops One ne se charge pas
    When  je joue une partie complète
    Then  les titres et les mots s'affichent aussitôt en police système, en gras
    And   la partie va jusqu'à l'écran de fin sans message d'erreur   # [règle : font-display swap, repli système]

  Scenario: Les deux polices indisponibles
    Given aucune police web ne se charge
    When  l'écran de fin s'affiche
    Then  tous les textes sont lisibles en police système

  Scenario Outline: Mot long sur la carte à 320 px
    Given un écran de 320 px, la taille <taille> et le thème <theme>
    And   une paire perso dont un mot est « Anticonstitutionnellement »
    When  je retourne la carte qui porte ce mot
    Then  le mot tient dans la carte, sur 3 lignes au plus
    And   l'écran ne défile pas horizontalement
    Examples:
      | taille      | theme  |
      | Normale     | clair  |
      | Normale     | sombre |
      | Très grande | clair  |
      | Très grande | sombre |

  Scenario: Prénom long en titre
    Given un écran de 320 px, la taille « Très grande »
    And   un joueur nommé « Marie-Charlotte Dupo » (20 caractères)
    When  j'ouvre sa fiche depuis le classement
    Then  le titre est coupé à la ligne dans l'écran, sans défilement horizontal

  Scenario: Tampon long à 320 px
    Given un écran de 320 px, la taille « Très grande »
    When  l'écran de fin montre « Éliminé par le destin »
    Then  le tampon est coupé entre les mots et reste dans sa carte

  Scenario: Accents et caractères français
    Given une paire perso « Œuvre » / « Château » et un joueur « Zoé »
    When  ces textes s'affichent en Black Ops One
    Then  Œ, â, é et l'apostrophe ’ sont rendus par la police, sans glyphe manquant

  Scenario: Caractère hors police
    Given un joueur nommé « Łukasz »
    When  sa fiche s'ouvre
    Then  « Ł » s'affiche en police de repli et le reste du titre en Black Ops One

  Scenario: Animations réduites
    Given « Animations » à « Réduites »
    When  l'écran de fin s'affiche
    Then  les tampons sont affichés tels quels, sans aucune animation

  Scenario: Contrastes inchangés
    Given les thèmes clair et sombre
    When  l'audit de contraste passe sur l'écran de fin et la carte désignée
    Then  chaque texte reste ≥ 4,5:1 et chaque bordure de tampon ≥ 3:1

  Scenario: Poids des polices
    When  l'app est construite
    Then  les fichiers de police pèsent moins de 100 Ko au total
    And   chacun est pré-caché par le service worker
```

## Tests

<!-- Cocher une case quand son test existe, en le citant : `chemin/du/test.ext::nom`. -->

### Unit / intégration
- [x] Classes de Req-1 et Req-2 : polices appliquées aux seules classes des titres, du mot, du rôle et des tampons (classes déjà posées par les composants) ; classe du mot long posée par `FaceCarte` au-delà de 12 caractères - `src/styles/polices.test.ts::F-026 - Black Ops One`, `src/styles/polices.test.ts::F-026 - tampons en Stardos Stencil`, `src/ui/PolicesEnquete.test.tsx::F-026 - mot secret long`
- [x] Feuilles de style : deux `@font-face` en `font-display: swap`, `url()` locales (aucune URL `http`), `unicode-range`, piles `--font-titre` / `--font-tampon` terminées par `--font-sans` (lecture de `tokens.css` par un test, Req-3, Req-4) - `src/styles/polices.test.ts::F-026 - @font-face des polices « enquête »`, `src/styles/polices.test.ts::F-026 - mot long`
- [x] Configuration : `woff2` dans `workbox.globPatterns` ; `OFL.txt` présent à côté de chaque `.woff2` ; total des `.woff2` < 100 Ko (Req-3, Req-7) - `src/styles/polices.test.ts::F-026 - fichiers de police`
- [x] Aucune règle `animation` / `transition` sur les classes tampon (Req-6) - `src/styles/polices.test.ts::%s est statique : aucune animation ni transition`

### E2E UI (`/e2e`)
- [x] Polices chargées (`document.fonts`, statut `loaded`) et appliquées (style calculé) au titre, au mot et à un tampon ; aucune requête hors origine pendant une partie complète (Chromium, WebKit) - `e2e/polices.spec.ts::polices : titres, mot et tampon dans leur police, aucune requête hors de l’origine`
- [x] Hors ligne après une visite : polices chargées depuis le cache (Chromium) - `e2e/pwa.spec.ts::après une première visite, les polices « enquête » se chargent hors ligne depuis le cache`
- [x] Police indisponible (route des fichiers .woff2 interrompue) : partie complète jouable jusqu'à la fin, titres en repli (Chromium, WebKit) - `e2e/polices.spec.ts::police indisponible : partie complète jouable, titres et mot en repli système, en gras`
- [x] 320 px, « Normale » et « Très grande », clair et sombre : mot de 25 lettres dans la carte (≤ 3 lignes), prénom de 20 caractères en titre, tampon long ; `scrollWidth ≤ clientWidth` partout (Chromium, WebKit) - `e2e/polices.spec.ts::mot de 25 lettres à 320 px, « Très grande » : dans la tuile revue du tour de parole`, `e2e/polices.spec.ts::prénom de 20 caractères en titre de la fiche à 320 px, « Très grande » : coupé dans l’écran`, `e2e/polices.spec.ts::tampons longs de l’écran de fin à 320 px, « Très grande » : coupés entre les mots, dans leur carte`
- [x] Contraste sur l'écran de fin et la carte désignée, clair et sombre : ratios calculés par le test, texte ≥ 4,5:1 et bordure de tampon ≥ 3:1, inclinaison ≤ 3° des seuls « Gagnant » et « Éliminé… » (axe-core n'est pas une dépendance du projet et ne s'ajoute pas sans accord) - `e2e/polices.spec.ts::contrastes des tampons, thème ${theme} : texte ≥ 4,5:1, bordure ≥ 3:1`

### E2E API (`/e2e-api`)
- Sans objet : aucune API HTTP.

Coverage attendue : 80 % des lignes modifiées.

## Notes

- Pièges :
  - `globPatterns` de `vite.config.ts` ne pré-cache pas les `.woff2` aujourd'hui : sans
    l'ajout, les polices manquent hors ligne (repli silencieux, donc facile à rater).
  - Black Ops One n'a qu'un poids (400) : avec `font-weight: 700` (`.carte__mot`,
    `.elimination__role`), le navigateur synthétise un faux gras baveux ; `font-synthesis: none`
    l'évite et garde le repli système en gras.
  - Black Ops One est **large** : à 2,5 rem × 130 %, « Anticonstitutionnellement » fait plusieurs
    fois la largeur d'une carte de 320 px ; `overflow-wrap: anywhere` seul donne trop de lignes,
    d'où la réduction de taille au-delà de 12 caractères (classe posée par `FaceCarte` selon la
    longueur du mot, ou `font-size` en `clamp()` / unités de conteneur).
  - La tuile du tour de parole (~100 px) affiche aussi `.carte__mot` : vérifier le mot long
    dans la tuile, pas seulement sur la carte de distribution.
  - `text-transform: uppercase` en allemand ou avec « ß » : sans objet (FR / EN).
  - Le changement de police (`swap`) peut élargir un texte après coup : les vérifications de
    débordement se font polices chargées (`document.fonts.ready`).
  - Jsdom ne charge aucune police : les tests unitaires vérifient les classes et le CSS, le
    rendu réel se vérifie en e2e.
- Flux critique : non (apparence, aucune donnée de jeu) ; e2e demandés ci-dessus.
- Décision technique consignée dans `docs/ARCHITECTURE.md` (« Décisions techniques ») : polices
  auto-hébergées, sans dépendance npm.
- **Choix de l'agent** (délégation de l'utilisateur du 2026-12-11, à valider) :
  1. **Tampons retenus** : badge « Gagnant », mentions « Éliminé » / « … par le Vengeur » /
     « … par le destin », origine de la désignation, badges de rôle spécial (carte retournée,
     carte de vote, cartes de fin). **Écartés** : titres de la fiche joueur F-021 (phrases longues
     avec leur raison), faits marquants du bilan F-020, tuile éliminée du tour de parole (nom
     barré déjà explicite), sous-titres `<h2>`.
  2. **Style tampon** : capitales, interlettrage ~0,05 em, bordure 2 px de la couleur du texte,
     rayon `--radius-sm`, petit padding ; inclinaison −3° seulement pour « Gagnant » et
     « Éliminé… » ; couleurs actuelles gardées (le badge « Gagnant » garde son fond accent).
  3. **Aucune animation** de tampon (pas d'« apposition ») : rien à couper pour « Réduites ».
  4. **Poids** : Black Ops One 400 et Stardos Stencil **700** seulement (un fichier chacun) ; le
     gras du pochoir se lit mieux en petit.
  5. **Taille minimale** des tampons : 0,85 rem ; `.carte-fin__speciaux` monte de `xs` à `sm`.
  6. **Rôle révélé** = camp et rôles spéciaux de l'élimination, camp des cartes de fin, rôle
     spécial déjà révélé de la carte désignée ; les rôles spéciaux des cartes de fin et du vote
     sont des tampons (badges), pas en Black Ops One.
  7. **Emplacement** : `src/assets/fonts/` (empreinte et cache `immutable` par Vite) plutôt que
     `public/` (nom fixe, pas de cache long) ; licence `OFL.txt` à côté de chaque police,
     crédits dans le `README.md`.
  8. **Pas de réglage** pour couper les polices : repli et lisibilité suffisent ; proposable
     plus tard dans F-022.
