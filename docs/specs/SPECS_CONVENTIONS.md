# Conventions de specs — Undercover

Guide de rédaction et d'organisation des spécifications fonctionnelles détaillées.
Maintenu par l'agent `product-owner` (voir `.claude/agents/product-owner.md`), utilisé aussi
par `architect`, `story-writer` et `spec-drift`.

> Cette convention s'applique à **tous les modèles/agents** (Claude, Copilot, Codex, Vibe).

---

## Structure de répertoires

```
docs/specs/
├── backlog.md              # roadmap priorisée (source de vérité)
├── README.md               # index des specs
├── SPECS_CONVENTIONS.md    # ce fichier
└── details/
    ├── _TEMPLATE.spec.md   # squelette à copier
    ├── METIER/             # logique métier propre au domaine
    ├── TECHNIQUE/          # infra, archi, UX technique, perf, pagination…
    ├── SECURITE/           # authz, isolation, RGPD, OWASP
    └── QUALITE/            # accessibilité, ergonomie, dette qualité
```

`BUSINESS/` (modèle économique, go-to-market) est créé à la demande si le volume le justifie.
Tant qu'une catégorie n'a pas de fiche, son dossier peut ne pas exister.

---

## Nommage des fichiers

**Convention** : `<CATEGORIE>/<ID>-<slug>.spec.md`

- `ID` = code de l'item dans `docs/backlog.md` (`F-012`, `NF-003`, `SEC-004`…).
  C'est ce qui assure la traçabilité **backlog ↔ spec ↔ tests ↔ commit**.
- `slug` = nom court en kebab-case, ≤ 30 caractères.

Exemples : `METIER/F-012-export-comptable.spec.md`, `TECHNIQUE/NF-003-pagination-listes.spec.md`.

---

## Structure interne d'une spec

Copier `details/_TEMPLATE.spec.md`. Sections, dans l'ordre :

### Frontmatter (obligatoire)

```yaml
---
id: F-012
title: Export comptable mensuel
category: Metier          # Metier | Technique | Securite | Qualite | Business
priority: Must-Have       # Must-Have | Should-Have | Nice-to-Have
complexity: Moyen         # Facile | Moyen | Complexe
status: TODO              # TODO | In Progress | Livré
depends_on: [F-005]       # IDs, ou []
---
```

### Corps

| Section | Contenu |
|---|---|
| **Contexte** | Situation actuelle, problème, références métier/légales applicables. |
| **Objectifs** | 1 objectif = 1 ligne = 1 action vérifiable, préfixée ✅ (fait) / ⏳ (à faire) / 🚫 (hors périmètre). |
| **Exigences fonctionnelles** | `Req-1`, `Req-2`… Chaque exigence : description + **critères d'acceptation** testables + **cas limites** (liste vide, valeur nulle, concurrence, permission refusée…). |
| **Exigences non-fonctionnelles** | Performance (seuils, index, cache), sécurité (isolation, validation, permissions), compatibilité (navigateurs, versions runtime). Écrire « aucune » si réellement aucune, jamais laisser vide. |
| **Architecture** | Modèles/schémas impactés, workflow (Mermaid ou texte structuré), endpoints API (méthode + route). Comportement attendu, pas le détail d'implémentation. |
| **Scénarios** | Given/When/Then. Couvrir systématiquement : cas nominal, cas d'erreur, cas limite. Annoter les règles de gestion extraites avec `[règle : …]`. C'est cette section que `/spec-drift` compare au code. |
| **Tests** | Checklist cochable : unit/intégration (`- [ ] …`), e2e UI (`/e2e`), e2e API (`/e2e-api`). Coverage attendue si pertinent. Chaque test qui couvre une exigence porte en commentaire le marqueur `req: <ID>.Req-N` - agnostique du langage, cherché par `/qa-gate`. Une case ne se coche (`- [x]`) que quand son test existe, cité entre backticks : `chemin/du/test.ext` ou `chemin/du/test.ext::nom` (le chemin contient un `/`, `./test.ext` à la racine ; un test paramétré par son nom développé, `test_x[cas]` ou le gabarit déroulé) ; `/qa-gate` rend FAIL sur une case cochée sans test existant. Un flux critique (skill `test-strategy`) est aussi déclaré dans `docs/specs/critical-flows.md`. |
| **Notes** | Pièges connus, décisions d'arbitrage, points à valider. Pas de « TBD » sans date cible. |

---

## Checklists

### Avant de committer une spec

- [ ] Fichier nommé `<CATEGORIE>/<ID>-<slug>.spec.md`, `ID` présent dans `backlog.md`
- [ ] Frontmatter complet
- [ ] Objectifs préfixés ✅ / ⏳ / 🚫
- [ ] Chaque `Req-N` a des critères d'acceptation **et** des cas limites
- [ ] Exigences non-fonctionnelles renseignées (ou « aucune » justifié)
- [ ] Section Architecture présente (modèles / workflow / API)
- [ ] Scénarios : nominal + erreur + limite
- [ ] Section Tests avec checklist
- [ ] Chaque terme flou (« rapide », « simple », « robuste »…) quantifié ou écarté avec raison
- [ ] Vocabulaire cohérent avec `docs/CONTEXT.md` (pas de synonyme non résolu)

### Avant de merger une feature (definition of done)

- [ ] Spec détaillée présente dans `details/` et à jour (pas un stub)
- [ ] Tous les tests listés dans la section Tests réalisés
- [ ] `backlog.md` à jour : item livré **retiré** et consigné dans `docs/done.md` (jamais barré inline)
- [ ] `status` de la spec passé à `Livré`
- [ ] Commit référence l'ID : `feat: <ID> — …`

---

## Rôle de `product-owner`

`/product-spec` (ou l'agent `product-owner`) applique ces conventions pour générer et maintenir
les specs, assigner priorité/complexité/dépendances, vérifier la cohérence avec `docs/CONTEXT.md`
et `docs/ARCHITECTURE.md`, et tenir le backlog. La section **Scénarios** reste vérifiable contre
le code réel via `/spec-drift`.
