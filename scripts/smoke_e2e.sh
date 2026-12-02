#!/bin/sh
# Smoke e2e de la gate locale (module pre-commit-hooks, skill local-gate, FERME-518), lance par
# `make verify` (verify.mk). Les flux critiques (docs/specs/critical-flows.md) ne passent par
# aucune recette manuelle : sans CI pour lancer leurs tests e2e, la gate locale lance la commande
# « Smoke e2e » du projet, SMOKE_E2E_CMD (celle de CLAUDE.md/AGENTS.md), et echoue avec elle.
#
#   SMOKE_E2E_CMD definie              -> lancee, CI ou pas ; son echec fait echouer la gate.
#   sinon, aucun flux critique declare -> rien a lancer.
#   sinon, une CI est configuree       -> laisse a la CI (fichier nomme).
#   sinon                              -> echec : des flux critiques dont aucun test e2e ne tourne.
#
# CI reconnue : .github/workflows/*.yml|*.yaml, .gitlab-ci.yml, .circleci/config.yml,
# azure-pipelines.yml, bitbucket-pipelines.yml, Jenkinsfile, .woodpecker.yml ou .woodpecker/,
# .drone.yml, .travis.yml, .buildkite/. Une CI configuree mais arretee n'est pas reconnue
# absente : definir alors SMOKE_E2E_CMD. Flux : TRACABILITE_FLUX, comme le controle de tracabilite.

RACINE=$(git rev-parse --show-toplevel 2>/dev/null) || RACINE=$(pwd)
cd "$RACINE" || exit 1
FLUX=${TRACABILITE_FLUX:-docs/specs/critical-flows.md}

if [ -n "${SMOKE_E2E_CMD:-}" ]; then
  echo "[SMOKE E2E] $SMOKE_E2E_CMD" >&2
  sh -c "$SMOKE_E2E_CMD"
  code=$?
  if [ "$code" -ne 0 ]; then
    echo "[SMOKE E2E] Echec (code $code) : un flux critique est casse. Le corriger avant de pousser." >&2
    exit 1
  fi
  exit 0
fi

# Lignes des tableaux de flux qui ont une colonne e2e, hors blocs de code et commentaires HTML.
FLUX_DECLARES=0
if [ -f "$FLUX" ]; then
  FLUX_DECLARES=$(awk '
    function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
    {
      l = $0; sub(/\r$/, "", l)
      if (!commentaire && l ~ /^[ \t]*(```|~~~)/) { bloc = !bloc; next }
      if (bloc) next
      texte = ""
      while (l != "") {
        if (commentaire) { i = index(l, "-->"); if (!i) { l = ""; break } l = substr(l, i + 3); commentaire = 0 }
        else { i = index(l, "<!--"); if (!i) { texte = texte l; break } texte = texte substr(l, 1, i - 1); l = substr(l, i + 4); commentaire = 1 }
      }
      if (texte !~ /^[ \t]*\|/) { etat = 0; next }
      if (etat == 0) { etat = (tolower(texte) ~ /e2e/) ? 1 : 3; next }
      if (etat == 3) next
      if (etat == 1) { etat = 2; if (texte ~ /^[ \t]*\|[ \t:|-]*$/) next }
      split(texte, c, "|")
      if (trim(c[2]) != "") n++
    }
    END { print n + 0 }' "$FLUX")
fi
if [ "$FLUX_DECLARES" -eq 0 ]; then
  echo "[SMOKE E2E] Aucun flux critique declare ($FLUX) : pas de smoke e2e a lancer." >&2
  exit 0
fi

CI=
for f in .github/workflows/*.yml .github/workflows/*.yaml .gitlab-ci.yml .circleci/config.yml \
  azure-pipelines.yml bitbucket-pipelines.yml Jenkinsfile .woodpecker.yml .woodpecker .drone.yml \
  .travis.yml .buildkite; do
  if [ -e "$f" ]; then CI=$f; break; fi
done
if [ -n "$CI" ]; then
  echo "[SMOKE E2E] $FLUX_DECLARES flux critique(s), CI configuree ($CI) : le smoke e2e lui revient. Sans CI qui tourne, definir SMOKE_E2E_CMD." >&2
  exit 0
fi

echo "[SMOKE E2E] $FLUX_DECLARES flux critique(s) declare(s) ($FLUX) et aucune CI pour lancer leurs tests e2e : definir SMOKE_E2E_CMD (commande « Smoke e2e » de CLAUDE.md/AGENTS.md), voir verify.mk." >&2
exit 1
