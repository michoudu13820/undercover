# Definition of Done — Undercover

## Avant de merger une feature
- [ ] Spec détaillée dans `docs/specs/details/` au format `SPECS_CONVENTIONS.md` (pas un stub)
- [ ] Tests unit / intégration verts (TDD)
- [ ] Erreurs journalisées : opération, objet, cause
- [ ] `/e2e` sur les flux frontend critiques
- [ ] Parité des catalogues i18n FR/EN (`scripts/validate_i18n_parity_convention.sh`)
- [ ] `docs/backlog.md` à jour, item livré déplacé dans `docs/done.md`
- [ ] Commit référence l'ID de spec

## Avant la v1 / une release
- [ ] `/audit-360`
- [ ] `/accessibility`
- [ ] `/dependencies`
- [ ] CI verte (`/ci-init` si absente, puis `/ci`)
- [ ] PWA : installable (manifest valide, HTTPS) et fonctionnelle hors ligne
- [ ] Après le déploiement : smoke vert, page d'accueil servie et un flux en lecture seule
- [ ] `/deploy-audit` : dispositif de déploiement et rollback
- [ ] `docs/ARCHITECTURE.md` à jour (`/architect`)
