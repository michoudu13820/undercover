# Exclusions de couverture

Chaque fichier exclu de la mesure de couverture (`coverage.exclude` de `vite.config.ts`) est
justifié ici : motif tel qu'il est écrit, raison, test qui le couvre. Lu par
`scripts/validate_exclusions_couverture_convention.sh`.

| Motif | Raison | Couvert par |
|---|---|---|
| `src/main.tsx` | Seul point de câblage (instancie les adaptateurs navigateur - `localStorage`, `virtual:pwa-register` - et monte l'app) : non chargeable en test unitaire, sans logique propre ; la logique qu'il câble est dans des modules testés (`src/partage/miseAJourServiceWorker.ts`, `src/ui/App.tsx`…). Exclu le 2026-12-03 (NF-002). | Tous les tests e2e (`e2e/distribution.spec.ts`, `e2e/pwa.spec.ts`), qui démarrent l'application réelle. |
