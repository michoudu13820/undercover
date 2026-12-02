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
| F-001 | Jouer une partie complète (spec `docs/specs/details/METIER/F-001-partie-complete.spec.md`) ✅ spécifié ; stories : `docs/specs/stories/F-001-1-preparation.story.md`, `docs/specs/stories/F-001-2-distribution.story.md`, `docs/specs/stories/F-001-3-tour-vote-victoire.story.md`, `docs/specs/stories/F-001-4-devinette-mr-white.story.md`, `docs/specs/stories/F-001-5-resultat-points.story.md`, `docs/specs/stories/F-001-6-reprise-abandon.story.md` | P1 | XL | TODO | v1 | - |
| F-002 | Gérer ses paires de mots perso (ajout, suppression, tirage avec la banque) | P2 | M | TODO | v1 | - |
| F-003 | Écran Historique des parties (liste, détail d'un résultat, effacement) | P2 | M | TODO | v1 | - |
| F-004 | Écran Classement (points cumulés par joueur, dérivés de l'historique) | P2 | S | TODO | v1 | - |

## ⚙️ Valeur opérationnelle

| ID | Titre | Priorité | Effort | Status | Phase | Assignment |
|----|-------|----------|--------|--------|-------|----------|
| NF-002 | PWA installable et hors ligne (manifest, service worker, invite « Mettre à jour » sans rechargement forcé) | P1 | M | TODO | v1 | - |
| NF-003 | Demander le stockage persistant (`navigator.storage.persist()`) | P3 | S | TODO | v1 | - |
| NF-004 | Traduction EN de l'interface et banque de mots EN | P3 | L | TODO | post-v1 | - |
| NF-005 | Export / import JSON de l'historique et des paires perso | P3 | M | TODO | post-v1 | - |

## 🔧 Technique

| ID | Titre | Priorité | Effort | Status | Phase | Assignment |
|----|-------|----------|--------|--------|-------|----------|
| NF-001 | Scaffold du projet : Vite + React + TS strict, Vitest, Playwright, i18n, tokens design, couches par contexte (story `docs/specs/stories/NF-001-scaffold.story.md`) | P1 | M | TODO | v1 | - |
| NF-006 | Banque intégrée de plus de 200 paires FR (JSON embarqué, validée par test : pas de doublon, 2 mots distincts ; story `docs/specs/stories/NF-006-banque-mots.story.md`) | P1 | M | TODO | v1 | - |
| SEC-001 | En-têtes de sécurité et cache dans `netlify.toml` (CSP `default-src 'self'`, nosniff, Referrer-Policy, `sw.js` en no-cache) - TM-16 à TM-18 | P1 | S | TODO | v1 | - |
| NF-007 | Pipeline CI (`/ci-init`) et premier déploiement Netlify (`/deploy-audit`) | P2 | S | TODO | v1 | - |

Tout item livré est retiré d'ici et consigné dans `docs/done.md` — jamais laissé barré en
attente d'un futur passage.
