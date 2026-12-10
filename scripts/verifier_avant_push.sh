#!/bin/sh
# Vérification avant push : rejoue en local les contrôles du job « Lint, tests, build, e2e » de
# .github/workflows/ci.yml, pour qu'un push ne parte jamais vers une CI rouge (demande de
# l'utilisateur du 2026-12-10, après un échec de la convention e2e en CI).
# Lancé par le hook git .githooks/pre-push (posé par `npm install`, script « prepare ») ; se lance
# aussi à la main : `sh scripts/verifier_avant_push.sh`.
#
# Garder la liste alignée sur ci.yml : toute étape ajoutée à la CI s'ajoute ici.
# Les e2e Playwright ne tournent que si la branche touche ce qu'ils testent (diff avec
# origin/main) ; VERIF_E2E=1 les force, VERIF_E2E=0 les saute.
# Contourner (urgence seulement) : git push --no-verify.
set -eu

etape() {
  printf '\n\033[1m[avant push] %s\033[0m\n' "$1"
}

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  printf '\033[33m[avant push] Attention : des modifications non commitées sont vérifiées avec le reste ;\n'
  printf '             elles ne partent pas avec le push.\033[0m\n'
fi

# Contrôles rapides d'abord : un écart tombe en quelques secondes, pas après les tests.
etape 'Lint'
npm run lint --silent

etape 'Conventions du projet'
for convention in couches i18n_parity tracabilite e2e; do
  bash "scripts/validate_${convention}_convention.sh"
done

etape 'Typage (tsc -b)'
npx tsc -b

etape 'Tests unitaires et couverture'
npx vitest run --coverage --coverage.reporter=lcov
# La convention de couverture lit le rapport LCOV produit juste au-dessus.
bash scripts/validate_coverage_convention.sh

etape 'Audit des dépendances'
npm audit --audit-level=high

etape 'Build'
npm run build

e2e="${VERIF_E2E:-auto}"
if [ "$e2e" = auto ]; then
  e2e=0
  base=$(git merge-base HEAD origin/main 2>/dev/null || true)
  if [ -z "$base" ] ||
    git diff --name-only "$base" HEAD |
    grep -Eq '^(src/|e2e/|public/|index\.html|vite\.config|playwright\.config|package(-lock)?\.json)'; then
    e2e=1
  fi
fi
if [ "$e2e" = 1 ]; then
  etape 'Tests e2e (Playwright)'
  npx playwright test
else
  etape 'Tests e2e sautés : rien de testé par Playwright ne change (VERIF_E2E=1 pour forcer)'
fi

printf '\n\033[32m[avant push] Tous les contrôles de la CI passent.\033[0m\n'
