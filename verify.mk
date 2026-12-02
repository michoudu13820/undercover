# Gate locale (module pre-commit-hooks, skill local-gate) : `make verify` lance la commande de
# couverture du projet, puis le controle du seuil du diff et du niveau de reference
# (scripts/validate_coverage_convention.sh), la tracabilite spec <-> test
# (scripts/validate_tracabilite_convention.sh), les exclusions de couverture justifiees
# (scripts/validate_exclusions_couverture_convention.sh, lance s'il est pose, FERME-605), le passage par
# /qa-gate des items clos (scripts/validate_qa_gate_convention.sh, s'il est pose, FERME-611), le smoke e2e des flux critiques
# (scripts/smoke_e2e.sh), le niveau E2E quand il est pose (scripts/validate_e2e_convention.sh :
# budget de temps, anti-motifs, niveau Vitest, rejeux et workers, NIVEAU-E2E.md) et la garde
# anti-affaiblissement des controles
# (scripts/validate_controles_convention.sh : meme base que le script, origin/HEAD, origin/main,
# main, origin/master, master ; c'est la copie de la base qui tourne, `git show <base>:...`, pas
# celle de l'arbre de travail, que la branche a pu neutraliser ; absente de la base, la copie de
# l'arbre tourne ; absente des deux, elle ne bloque pas). La gate se lance a la demande, sur le poste ou en CI, jamais d'elle-meme
# (FERME-526) ; elle ne depend d'aucune CI.
#
# A inclure depuis le Makefile du projet (`include verify.mk`), ou a recopier, avec la commande
# « Couverture » de CLAUDE.md/AGENTS.md, qui doit ecrire un rapport LCOV, Cobertura, JaCoCo ou Go :
#   COUVERTURE_CMD = ./mvnw -B verify                 # Maven : tests, failsafe, jacoco:check
#   COUVERTURE_CMD = pytest --cov --cov-report=lcov
#   COUVERTURE_CMD = npx vitest run --coverage --coverage.reporter=lcov
# Sans elle, la cible echoue : une gate qui ne mesure rien ne passe pas.
#
# Et la commande « Smoke e2e », obligatoire quand des flux critiques sont declares
# (docs/specs/critical-flows.md) et qu'aucune CI ne lance leurs tests e2e :
#   SMOKE_E2E_CMD = npx playwright test --grep @smoke
#   SMOKE_E2E_CMD = ./mvnw -B verify -Pe2e-smoke

COUVERTURE_CMD ?= $(error COUVERTURE_CMD non defini : y mettre la commande Couverture de CLAUDE.md, voir verify.mk)
SMOKE_E2E_CMD ?=
export SMOKE_E2E_CMD
# Niveau E2E : plafonds et rapport JSON de Playwright (vert au rejeu), lus s'ils sont definis.
export E2E_BUDGET_TEST_MS E2E_BUDGET_SUITE_MS E2E_VCPU E2E_RAPPORT

.PHONY: verify
verify:
	$(COUVERTURE_CMD)
	sh scripts/validate_coverage_convention.sh --gate
	sh scripts/validate_tracabilite_convention.sh
	@[ ! -f scripts/validate_exclusions_couverture_convention.sh ] || sh scripts/validate_exclusions_couverture_convention.sh
	@[ ! -f scripts/validate_qa_gate_convention.sh ] || sh scripts/validate_qa_gate_convention.sh
	sh scripts/smoke_e2e.sh
	@[ ! -f scripts/validate_e2e_convention.sh ] || sh scripts/validate_e2e_convention.sh
	@g=scripts/validate_controles_convention.sh; r=$$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null); \
	for c in origin/main main origin/master master; do [ -n "$$r" ] && break; \
	git rev-parse -q --verify "$$c^{commit}" >/dev/null 2>&1 && r=$$c; done; \
	if [ -n "$$r" ] && b=$$(git merge-base HEAD "$$r" 2>/dev/null) && git cat-file -e "$$b:$$g" 2>/dev/null; then \
	t=$$(mktemp) && git show "$$b:$$g" > "$$t" && { sh "$$t"; s=$$?; rm -f "$$t"; exit $$s; }; \
	elif [ -f "$$g" ]; then sh "$$g"; \
	else echo "[CONTROLES] garde absente ($$g) : la copier depuis le module pre-commit-hooks"; fi
