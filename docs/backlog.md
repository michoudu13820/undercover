# Backlog — Undercover

Maintenu par `backlog-manager` (audit, priorisation, clôture) et `product-owner` (ajout d'items
révélés par une nouvelle spec). Format et statuts documentés dans
`.claude/skills/backlog-refinement/SKILL.md`.

**Règle non-négociable du projet** (voir `CLAUDE.md`) : tout item terminé est retiré de ce
fichier à la clôture, jamais laissé barré en attente d'un futur passage — voir
« Clôture d'un item », étape 4 de `.claude/skills/backlog-refinement/SKILL.md`.

## 💰 Valeur élevée

| ID | Titre | Priorité | Effort | Status | Phase | Assignment |
|----|-------|----------|--------|--------|-------|----------|
| F-001 | Jouer une partie complète - livré, détail dans `docs/done.md` | P1 | XL | Done (2026-12-03) | v1 | - |
| F-002 | Gérer ses paires de mots perso (ajout, suppression, tirage avec la banque) | P2 | M | TODO | v1 | - |
| F-003 | Écran Historique des parties (liste, détail d'un résultat, effacement) | P2 | M | TODO | v1 | - |
| F-004 | Écran Classement (points cumulés par joueur, dérivés de l'historique) | P2 | S | TODO | v1 | - |
| F-005 | Mise à jour automatique de l'app installée, appliquée sur l'accueil - livré, détail dans `docs/done.md` | P1 | M | Done (2026-12-03) | v1 | - |
| F-006 | Icône d'espion : en fond léger de toutes les cartes et en icône de l'application | P2 | S | Done (2026-12-03) | v1 | - |

F-005 : fiche `docs/specs/proposals/mise-a-jour-auto-pwa.md` ; arbitré le 2026-12-03 (décision
utilisateur) : `registerType: 'prompt'` conservé, nouvelle version appliquée par l'app sur
l'accueil seulement (`docs/ARCHITECTURE.md`, spec NF-002 Req-3).

F-006 : fiche `docs/specs/proposals/icone-espion.md` ; icône originale dessinée en SVG
(`public/icone-espion.svg`, `public/apple-touch-icon-espion.png`) plutôt que l'aperçu sous trame
de `source-image/spy-icon.png` ; icônes 192/512 du manifest à faire avec NF-002.

Points ouverts à la clôture de F-001 (2026-12-03), à trier : `source-image/` (aperçu sous trame,
non committé) à supprimer ou ignorer ; focus clavier perdu quand « Monter » amène un joueur en tête
(audit `/accessibility`) ; fichiers antérieurs à F-001-2 non formatés par Prettier (dette mineure) ;
masquage sur `visibilitychange` à vérifier sur un vrai Safari iOS ; permissions des commandes de
la stack absentes de `.claude/settings.json`.

## ⚙️ Valeur opérationnelle

| ID | Titre | Priorité | Effort | Status | Phase | Assignment |
|----|-------|----------|--------|--------|-------|----------|
| NF-002 | PWA installable et hors ligne (manifest, service worker) - livré, détail dans `docs/done.md` | P1 | M | Done (2026-12-03) | v1 | - |
| NF-003 | Demander le stockage persistant (`navigator.storage.persist()`) | P3 | S | TODO | v1 | - |
| NF-004 | Traduction EN de l'interface et banque de mots EN | P3 | L | TODO | post-v1 | - |
| NF-005 | Export / import JSON de l'historique et des paires perso | P3 | M | TODO | post-v1 | - |

## 🔧 Technique

| ID | Titre | Priorité | Effort | Status | Phase | Assignment |
|----|-------|----------|--------|--------|-------|----------|
| SEC-001 | En-têtes de sécurité et cache dans `netlify.toml` - livré, détail dans `docs/done.md` | P1 | S | Done (2026-12-03) | v1 | - |
| NF-007 | Pipeline CI (`/ci-init`) et premier déploiement Netlify (`/deploy-audit`) | P2 | S | TODO | v1 | - |

Tout item livré est retiré d'ici et consigné dans `docs/done.md` — jamais laissé barré en
attente d'un futur passage.
