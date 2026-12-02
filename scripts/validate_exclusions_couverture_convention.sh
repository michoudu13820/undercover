#!/bin/sh
# Exclusions de couverture (module pre-commit-hooks, gate locale - skill local-gate, FERME-605).
# Echoue (exit 1) quand un fichier ou un motif est exclu de la mesure de couverture sans justification
# ecrite : un fichier exclu echappe au seuil du diff et au niveau de reference. Chaque exclusion se
# justifie dans docs/gates/exclusions-couverture.md (EXCLUSIONS_JUSTIFICATIONS) : le motif tel qu'il est
# ecrit, sa raison et le test qui couvre le fichier (souvent un e2e).
# Lu : Vitest/Vite (coverage.exclude), Jest (coveragePathIgnorePatterns, config ou package.json),
# coverage.py (omit de pyproject.toml, .coveragerc, setup.cfg). Exclusions evidentes, jamais
# demandees : fichiers et dossiers de tests, amorcage des tests, dependances, sorties de build,
# declarations de types. Lu par /pre-commit (glob scripts/validate_*_convention.sh), lance par
# `make verify`. Aucune ecriture dans le depot.

case "${1:-}" in
  '') ;;
  *) echo "[EXCLUSIONS] Option inconnue : $1 (aucune option)" >&2; exit 1 ;;
esac

RACINE=$(git rev-parse --show-toplevel 2>/dev/null) || RACINE=$(pwd)
cd "$RACINE" || exit 1
JUSTIF=${EXCLUSIONS_JUSTIFICATIONS:-docs/gates/exclusions-couverture.md}
TMP=$(mktemp 2>/dev/null) || TMP="${TMPDIR:-/tmp}/exclusions.$$"
trap 'rm -f "$TMP"' EXIT
: > "$TMP"

# Chaines entre guillemets d'un tableau ouvert apres la cle donnee (sur une ou plusieurs lignes).
extraire() {
  # $1 fichier, $2 cle (expression awk), $3 1 si la cle doit suivre un bloc « coverage »
  awk -v cle="$2" -v apres_couverture="$3" -v fichier="$1" '
    function chaines(t,    m) {
      while (match(t, /"[^"]*"|\047[^\047]*\047/)) {
        print fichier "\t" substr(t, RSTART + 1, RLENGTH - 2)
        t = substr(t, RSTART + RLENGTH)
      }
    }
    {
      l = $0
      if (!couverture && l ~ /coverage[ \t]*[:=]/) couverture = 1
      if (dedans) {
        i = index(l, "]")
        if (i) { chaines(substr(l, 1, i - 1)); dedans = 0; fini = 1 } else chaines(l)
        next
      }
      if (fini && apres_couverture) next
      if ((!apres_couverture || couverture) && l ~ cle) {
        i = index(l, "[")
        if (!i) next
        reste = substr(l, i + 1); j = index(reste, "]")
        if (j) { chaines(substr(reste, 1, j - 1)); if (apres_couverture) fini = 1 } else { chaines(reste); dedans = 1 }
      }
    }' "$1"
}

trouve=
for f in vitest.config.ts vitest.config.mts vitest.config.js vitest.config.mjs vite.config.ts vite.config.mts vite.config.js vite.config.mjs; do
  [ -f "$f" ] && { trouve=1; extraire "$f" '(^|[^A-Za-z])exclude[ \t]*:' 1 >> "$TMP"; }
done
for f in jest.config.ts jest.config.js jest.config.mjs jest.config.cjs jest.config.json package.json; do
  [ -f "$f" ] && grep -q coveragePathIgnorePatterns "$f" && { trouve=1; extraire "$f" 'coveragePathIgnorePatterns' 0 >> "$TMP"; }
done
# coverage.py : omit = [ ... ] (pyproject) ou omit = suivi de lignes indentees (.coveragerc, setup.cfg)
for f in pyproject.toml .coveragerc setup.cfg; do
  [ -f "$f" ] && grep -Eq '^[ \t]*omit[ \t]*=' "$f" || continue
  trouve=1
  awk -v fichier="$f" '
    /^[ \t]*omit[ \t]*=/ {
      l = $0; sub(/^[^=]*=[ \t]*/, "", l)
      if (l ~ /^\[/) { tableau = 1; l = substr(l, 2) } else { suite = 1 }
    }
    tableau || suite {
      if (!l) l = $0
      if (tableau) {
        fin = index(l, "]")
        t = fin ? substr(l, 1, fin - 1) : l
        while (match(t, /"[^"]*"|\047[^\047]*\047/)) { print fichier "\t" substr(t, RSTART + 1, RLENGTH - 2); t = substr(t, RSTART + RLENGTH) }
        if (fin) tableau = 0
      } else if (l ~ /^[ \t]*$/ || (NR > debut && l !~ /^[ \t]/ && l !~ /=/)) { suite = 0 }
      else { gsub(/^[ \t]+|[ \t]+$/, "", l); if (l != "" && l !~ /=/) print fichier "\t" l }
      l = ""; next
    }' "$f" >> "$TMP"
done

if [ -z "$trouve" ]; then
  echo "[EXCLUSIONS] Aucune configuration de couverture lue (Vitest, Jest, coverage.py) : rien a controler."
  exit 0
fi

evidente() {
  case "$1" in
    *.test.*|*.spec.*|*test_*|*_test.*|*/tests/*|tests/*|*/test/*|test/*|*__tests__*|*e2e*|*setupTests*|*setup-tests*|*conftest*) return 0 ;;
    *node_modules*|*/dist/*|dist/*|*/build/*|build/*|*coverage*|*.d.ts|*/vendor/*|*.config.*) return 0 ;;
  esac
  return 1
}

STATUT=0
total=0
while IFS="$(printf '\t')" read -r config motif; do
  [ -n "$motif" ] || continue
  evidente "$motif" && continue
  total=$((total + 1))
  if [ -f "$JUSTIF" ] && grep -Fq -- "$motif" "$JUSTIF"; then continue; fi
  echo "[EXCLUSIONS] $config : \`$motif\` exclu de la couverture sans justification. L'ajouter a $JUSTIF (motif, raison, test qui le couvre), ou retirer l'exclusion et couvrir le fichier." >&2
  STATUT=1
done < "$TMP"

[ "$STATUT" -eq 0 ] && echo "[EXCLUSIONS] $total exclusion(s) de couverture, toutes justifiees dans $JUSTIF."
exit "$STATUT"
