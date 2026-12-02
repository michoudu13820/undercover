#!/bin/sh
# Smoke apres deploiement (module ci-pipeline, FERME-519), lance par le pipeline juste apres
# chaque deploiement, contre l'environnement deploye. Echoue (exit 1), de facon visible, si :
#   1. GET $SMOKE_URL$SMOKE_SANTE (/health par defaut, ou l'equivalent declare) ne rend pas 2xx ;
#   2. un chemin de SMOKE_LECTURE (au moins un : un flux critique en lecture seule) ne rend pas
#      2xx, ou sa reponse ne contient pas SMOKE_ATTENDU quand il est defini.
# Lecture seule : uniquement des GET, jamais une ecriture qui laisserait des donnees derriere lui.
# Echec visible : message [SMOKE DEPLOIEMENT] sur stderr et, sous GitHub Actions, annotation
# ::error:: ; sans SMOKE_URL ni SMOKE_LECTURE, il echoue au lieu de passer sans rien verifier.
#
# SMOKE_URL      URL de l'environnement deploye (obligatoire)
# SMOKE_SANTE    chemin de sante (defaut /health)
# SMOKE_LECTURE  chemins du flux critique, separes par des espaces (obligatoire)
# SMOKE_ATTENDU  texte attendu dans chaque reponse du flux (optionnel)
# SMOKE_EN_TETE  en-tete HTTP, ex. "Authorization: Bearer $JETON" (optionnel, jamais affiche)
# SMOKE_ESSAIS   essais par chemin, le temps que le deploiement demarre (defaut 5)
# SMOKE_DELAI    secondes entre deux essais (defaut 5)
# SMOKE_TIMEOUT  secondes par requete (defaut 10)

echouer() {
  echo "[SMOKE DEPLOIEMENT] ECHEC : $1" >&2
  if [ -n "${GITHUB_ACTIONS:-}" ]; then
    echo "::error title=Smoke apres deploiement::$1"
  fi
  exit 1
}

[ -n "${SMOKE_URL:-}" ] || echouer "SMOKE_URL non defini : l'URL de l'environnement deploye est obligatoire."
[ -n "${SMOKE_LECTURE:-}" ] || echouer "SMOKE_LECTURE non defini : au moins un flux critique en lecture seule est obligatoire."
command -v curl >/dev/null 2>&1 || echouer "curl introuvable."

BASE=${SMOKE_URL%/}
SANTE=${SMOKE_SANTE:-/health}
ESSAIS=${SMOKE_ESSAIS:-5}
DELAI=${SMOKE_DELAI:-5}
TIMEOUT=${SMOKE_TIMEOUT:-10}
TMP=$(mktemp -d 2>/dev/null) || TMP="${TMPDIR:-/tmp}/smoke.$$"
mkdir -p "$TMP" || exit 1
trap 'rm -rf "$TMP"' EXIT

# Code HTTP de GET $1, corps dans $TMP/corps ; 000 si le serveur ne repond pas.
requete() {
  if [ -n "${SMOKE_EN_TETE:-}" ]; then
    curl -sS -o "$TMP/corps" -w '%{http_code}' --max-time "$TIMEOUT" -H "$SMOKE_EN_TETE" "$BASE$1" 2>"$TMP/erreur"
  else
    curl -sS -o "$TMP/corps" -w '%{http_code}' --max-time "$TIMEOUT" "$BASE$1" 2>"$TMP/erreur"
  fi
}

verifier() {
  chemin=$1
  case "$chemin" in /*) ;; *) chemin="/$chemin" ;; esac
  n=1
  while :; do
    code=$(requete "$chemin") || code=000
    case "$code" in 2??) break ;; esac
    if [ "$n" -ge "$ESSAIS" ]; then
      cause=$(head -c 200 "$TMP/erreur" 2>/dev/null | tr '\n' ' ')
      echouer "$2 : GET $chemin rend $code apres $n essai(s)${cause:+ ($cause)}."
    fi
    n=$((n + 1))
    sleep "$DELAI"
  done
  echo "[SMOKE DEPLOIEMENT] $2 : GET $chemin -> $code" >&2
}

verifier "$SANTE" "sante"
set -f
nombre=0
for chemin in $SMOKE_LECTURE; do
  verifier "$chemin" "flux critique (lecture seule)"
  if [ -n "${SMOKE_ATTENDU:-}" ] && ! grep -Fq -- "$SMOKE_ATTENDU" "$TMP/corps"; then
    echouer "flux critique : la reponse de GET $chemin ne contient pas « $SMOKE_ATTENDU »."
  fi
  nombre=$((nombre + 1))
done
echo "[SMOKE DEPLOIEMENT] OK : sante et $nombre chemin(s) de flux critique en lecture seule." >&2
