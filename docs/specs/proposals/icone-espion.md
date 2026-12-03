# Spec - Icône d'espion sur les cartes et en icône de l'application

**Statut** : Livrée le 2026-12-03 (icônes du manifest : avec NF-002)
**Priorité** : Moyenne
**Dépendances** : image source exploitable (voir Prérequis) ; NF-002 pour l'icône de l'app installée

## Problème
En tant que groupe de joueurs, je veux que les cartes et l'application portent une identité
visuelle « espion », afin que le jeu soit reconnaissable et plus agréable : aujourd'hui les cartes
sont des aplats de couleur et l'onglet ou l'écran d'accueil du téléphone montre une icône générique.

## Solution cible
L'icône d'espion (`source-image/spy-icon.png` : chapeau, lunettes, col de manteau) apparaît en fond
léger sur toutes les cartes, et sert d'icône à l'application (onglet, écran d'accueil du téléphone).

## Story
En tant que joueur, je veux voir l'icône d'espion en filigrane sur chaque carte et comme icône de
l'application, afin de reconnaître le jeu d'un coup d'œil.

## Critères d'acceptation (à reprendre par `/product-spec`)
- Toutes les cartes - distribution (face cachée, prise, retournée), vote, égalité, tuiles des
  joueurs - portent l'icône en fond, centrée, en filigrane léger.
- Le filigrane ne gêne jamais la lecture : contraste du texte (« ? », prénom abrégé, mot, prénom)
  toujours ≥ 4,5:1 (WCAG 1.4.3), en thème clair comme sombre ; l'icône est décorative (aucun texte
  alternatif, absente de l'arbre d'accessibilité).
- Le mot d'une carte retournée reste aussi lisible qu'aujourd'hui (filigrane plus discret, ou
  absent, sur la face visible : à trancher).
- L'onglet du navigateur (favicon) et l'icône posée sur l'écran d'accueil (`apple-touch-icon`,
  icônes 192 et 512 du manifest avec NF-002) montrent l'icône d'espion.
- Hors ligne : l'image est servie avec l'app (aucune requête réseau en partie).

## Architecture
- Image dérivée en SVG (préférable : net à toute taille, recolorable par les tokens) ou en PNG
  aux tailles utiles, rangée dans `src/assets/` (filigrane, via CSS) et `public/` (icônes).
- Filigrane : pseudo-élément `::before` de `.carte`, `background-image`, opacité tirée d'un token
  ajouté à `src/styles/tokens.css` (ex. `--opacity-filigrane`), réglé par thème.
- `index.html` : `<link rel="icon">` et `<link rel="apple-touch-icon">` ; manifest : NF-002.

## Prérequis
- `source-image/spy-icon.png` (256 × 256) contient une **trame en damier semi-transparente**
  incrustée (alpha jusqu'à ~30 sur les lignes), typique d'un aperçu de banque d'icônes. Il faut
  une version sans cette trame, dont la licence autorise l'usage dans l'app (et l'attribution
  éventuelle à afficher), ou une icône redessinée. La trame n'est pas retirée à la main.
  **Décision** : icône originale redessinée en SVG (`public/icone-espion.svg`), filigrane par
  masque CSS dans la couleur du texte (token `--opacity-filigrane`, moitié sur la face visible).

## Ce que ça ne change pas
Aucune règle du jeu, aucun stockage ; tailles et disposition des cartes inchangées.

## Hors scope
Animation de l'icône ; thèmes de cartes au choix ; écran de démarrage (splash) natif.

## Tests prévus
- e2e : favicon et `apple-touch-icon` déclarés et servis (HTTP 200) ; une carte a bien un fond
  d'image (style calculé), hors ligne compris.
- Contraste vérifié dans les deux thèmes (audit `/accessibility`).

## Estimation
| Tâche | Effort |
|---|---|
| Préparer l'icône (SVG ou PNG aux tailles), sans trame | ~1h |
| Filigrane CSS sur toutes les cartes + token d'opacité, deux thèmes | ~1h |
| Favicon + apple-touch-icon (+ manifest avec NF-002) | ~0,5h |
| Tests e2e et vérification de contraste | ~1h |
| **Total** | **~3,5h** |
