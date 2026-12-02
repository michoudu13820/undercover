#!/bin/sh
# Convention (docs/ARCHITECTURE.md) : le code de src/<contexte>/domain/ est pur.
# Interdit dans domain/ : React, imports d'infrastructure/application/ui, API du navigateur
# (localStorage, window, document, navigator), aléatoire et horloge globaux (Math.random,
# Date.now, new Date()), et le domain/ d'un autre contexte (passer par son index.ts public).
# Fichiers de test exclus. Racine analysée : $SRC (défaut : src).
set -eu
SRC="${SRC:-src}"
[ -d "$SRC" ] || exit 0

FICHIERS=$(find "$SRC" -path '*/domain/*' \( -name '*.ts' -o -name '*.tsx' \) \
  -not -name '*.test.*' -not -name '*.spec.*' 2>/dev/null || true)
[ -n "$FICHIERS" ] || exit 0

ECHECS=""
for f in $FICHIERS; do
  ctx=$(printf '%s\n' "$f" | sed -n "s#^$SRC/\([^/]*\)/domain/.*#\1#p")
  r=$(grep -nE "from ['\"](react|react-dom)(/|['\"])|from ['\"][^'\"]*/(infrastructure|application|ui)(/|['\"])|\b(localStorage|sessionStorage|window|document|navigator)\.|Math\.random|Date\.now|new Date\(" "$f" || true)
  x=$(grep -nE "from ['\"][^'\"]*/[a-z]+/domain(/|['\"])" "$f" | grep -vE "/$ctx/domain(/|['\"])" || true)
  [ -z "$r$x" ] || ECHECS="$ECHECS
$f:${r:+
$r}${x:+
$x}"
done

if [ -n "$ECHECS" ]; then
  echo "[convention couches] Domaine non pur (voir docs/ARCHITECTURE.md, Composants et couches) :" >&2
  printf '%s\n' "$ECHECS" >&2
  exit 1
fi
