# Gate locale (module pre-commit-hooks de la ferme) : `make verify`, à la demande (/local-gate).
# Commande « Couverture » d'AGENTS.md : rapport LCOV, tous les fichiers sources mesurés.
COUVERTURE_CMD = npx vitest run --coverage --coverage.reporter=lcov
# Commande « Smoke e2e » d'AGENTS.md (utilisée tant qu'aucune CI ne lance les e2e).
SMOKE_E2E_CMD = npx playwright test

include verify.mk
