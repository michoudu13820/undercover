#!/bin/sh
# Convention de couverture (module pre-commit-hooks, gate locale - skill local-gate, FERME-517).
# Echoue (exit 1) quand la couverture des lignes modifiees passe sous le seuil declare, quand la
# couverture globale descend sous le niveau de reference du depot. Une mesure impossible (rapport
# absent ou plus ancien que le code modifie, niveau de reference absent) fait echouer la gate
# (--gate, que passe `make verify`) ; ailleurs (/pre-commit, glob scripts/validate_*_convention.sh,
# lancement a la main), elle avertit et sort en 0 (FERME-526).
#
# Ne lance aucun test : il lit les rapports deja produits par la commande « Couverture » du
# projet, au format LCOV (lcov.info, *.lcov), Cobertura (coverage.xml, *cobertura*.xml), JaCoCo
# (jacoco*.xml) ou profil Go (coverage.out). Aucune ecriture dans le depot, sauf --enregistrer.
#
# Seuil du diff : COUVERTURE_DIFF_MIN, sinon la ligne « Seuil de couverture » de CLAUDE.md,
# AGENTS.md ou .github/copilot-instructions.md, sinon 80 %. Diff : depuis COUVERTURE_BASE, sinon
# depuis la base commune avec la branche par defaut, changements non commites et fichiers non
# suivis compris ; seules comptent les lignes que le rapport sait executables. Rapports :
# COUVERTURE_RAPPORTS (chemins separes par des espaces), sinon detectes hors dependances.
# Niveau de reference : un pourcentage dans scripts/couverture-reference.txt
# (COUVERTURE_REFERENCE) ; --enregistrer y ecrit la couverture globale, jamais plus bas.

ENREGISTRER=
GATE=
for option in "$@"; do
  case "$option" in
    --enregistrer) ENREGISTRER=1 ;;
    --gate) GATE=1 ;;
    *) echo "[COUVERTURE] Option inconnue : $option (options : --gate, --enregistrer)" >&2; exit 1 ;;
  esac
done

# Mesure impossible : seule la gate (ou l'enregistrement du niveau) l'exige.
impossible() {
  [ -n "$1" ] && printf '%s\n' "$1" >&2
  [ -n "$GATE" ] || [ -n "$ENREGISTRER" ] && exit 1
  echo "[COUVERTURE] Avertissement seulement : la gate locale (make verify) exige cette mesure." >&2
  exit 0
}

RACINE=$(git rev-parse --show-toplevel 2>/dev/null) || impossible "[COUVERTURE] Pas de depot git : la couverture du diff ne se mesure pas."
cd "$RACINE" || exit 1

TEST_PATTERN='(^|/)([Tt]ests?|__tests__|[Ss]pec)(/|$)|\.([Tt]est|[Ss]pec)\.[a-zA-Z]+$|[_.][Tt]est\.[a-zA-Z]+$|[a-z][Tt]est\.[a-zA-Z]+$|(^|/)[Tt]est_[^/]+$'
CODE_PATTERN='\.(js|jsx|mjs|cjs|ts|tsx|vue|svelte|py|java|kt|scala|go|rb|php|cs|rs|swift|c|cc|cpp|h|hpp)$'
REFERENCE=${COUVERTURE_REFERENCE:-scripts/couverture-reference.txt}
TAB=$(printf '\t')
# Separateur de la liste des rapports : un blanc d'IFS fusionnerait le prefixe vide avec le chemin.
US=$(printf '\037')
TMP=$(mktemp -d 2>/dev/null) || TMP="${TMPDIR:-/tmp}/couverture.$$"
mkdir -p "$TMP" || exit 1
trap 'rm -rf "$TMP"' EXIT

pourcent() { awk -v c="$1" -v t="$2" 'BEGIN { printf "%.2f", 100 * c / t }'; }
inferieur() { awk -v a="$1" -v b="$2" 'BEGIN { exit !(a + 0 < b + 0) }'; }

# --- Rapports -------------------------------------------------------------------------------
if [ -n "${COUVERTURE_RAPPORTS:-}" ]; then
  set -f
  for r in $COUVERTURE_RAPPORTS; do printf '%s\n' "${r#./}"; done > "$TMP/candidats"
  set +f
else
  find . \( -name .git -o -name node_modules -o -name .venv -o -name venv -o -name vendor \) -prune -o \
    -type f \( -name lcov.info -o -name '*.lcov' -o -name coverage.xml -o -name '*cobertura*.xml' \
    -o -name 'jacoco*.xml' -o -name coverage.out \) -print 2>/dev/null | sed 's#^\./##' | sort > "$TMP/candidats"
fi

format_de() {
  if grep -q '^SF:' "$1" 2>/dev/null; then echo lcov
  elif sed -n 1p "$1" 2>/dev/null | grep -q '^mode: '; then echo go
  elif grep -q '<sourcefile' "$1" 2>/dev/null && grep -q '<report' "$1"; then echo jacoco
  elif grep -q '<coverage' "$1" 2>/dev/null && grep -q 'filename=' "$1"; then echo cobertura
  else echo inconnu
  fi
}

# Module Maven ou Gradle d'un rapport JaCoCo : ce qui precede target/ ou build/. Ses chemins sont
# relatifs au paquet ; sans ce prefixe, deux modules qui ont la meme classe se confondraient.
prefixe_de() {
  case "$1" in
    *jacoco-aggregate*) ;;
    */target/*) printf '%s/' "${1%%/target/*}" ;;
    */build/*) printf '%s/' "${1%%/build/*}" ;;
  esac
}

: > "$TMP/lus"
while IFS= read -r r; do
  [ -n "$r" ] || continue
  if [ ! -f "$r" ]; then
    impossible "[COUVERTURE] Rapport introuvable : $r (COUVERTURE_RAPPORTS)."
  fi
  f=$(format_de "$r")
  if [ "$f" = inconnu ]; then
    echo "[COUVERTURE] Format de rapport non reconnu, ignore : $r (attendu LCOV, Cobertura, JaCoCo ou profil Go)." >&2
    continue
  fi
  p=
  [ "$f" = jacoco ] && p=$(prefixe_de "$r")
  printf '%s%s%s%s%s\n' "$f" "$US" "$p" "$US" "$r" >> "$TMP/lus"
done < "$TMP/candidats"

if [ ! -s "$TMP/lus" ]; then
  impossible "[COUVERTURE] Aucun rapport de couverture trouve (lcov.info, *.lcov, coverage.xml, *cobertura*.xml, jacoco*.xml, coverage.out) : lancer la commande Couverture de CLAUDE.md, ou make verify. Un autre chemin se donne par COUVERTURE_RAPPORTS."
fi

# --- Diff -----------------------------------------------------------------------------------
base_du_diff() {
  if [ -n "${COUVERTURE_BASE:-}" ]; then
    git rev-parse --verify --quiet "${COUVERTURE_BASE}^{commit}" 2>/dev/null
    return
  fi
  defaut=$(git symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null)
  for b in "$defaut" origin/main origin/master main master; do
    [ -n "$b" ] || continue
    git rev-parse --verify --quiet "$b^{commit}" >/dev/null 2>&1 || continue
    git merge-base HEAD "$b" 2>/dev/null && return
  done
  git rev-parse --verify --quiet 'HEAD^{commit}' 2>/dev/null && return
  echo 4b825dc642cb6eb9a060e54bf8d69288fbee4904
}

# Lignes modifiees depuis $1 : chemin|ligne, ou chemin|* pour un fichier non suivi.
lignes_modifiees() {
  git -c core.quotepath=off diff --no-color --no-ext-diff --src-prefix=a/ --dst-prefix=b/ \
    --unified=0 "$1" -- 2>/dev/null |
    awk '/^\+\+\+ / { f = (substr($0, 5, 2) == "b/") ? substr($0, 7) : ""; next }
         /^@@ / && f != "" { split($3, a, ","); debut = substr(a[1], 2) + 0; n = (2 in a) ? a[2] + 0 : 1
                             for (i = 0; i < n; i++) print f "|" (debut + i) }'
  git -c core.quotepath=off ls-files --others --exclude-standard 2>/dev/null | sed 's/$/|*/'
}

BASE=
if [ -z "$ENREGISTRER" ]; then
  BASE=$(base_du_diff)
  if [ -z "$BASE" ]; then
    impossible "[COUVERTURE] Base du diff introuvable : ${COUVERTURE_BASE:-branche par defaut} n'est pas un commit."
  fi
fi

# --- Mesure ---------------------------------------------------------------------------------
# Un flux : chaque rapport derriere son en-tete, XML coupe a chaque balise, puis le diff.
{
  while IFS="$US" read -r f p r; do
    printf '##RAPPORT\t%s\t%s\t%s\n' "$f" "$p" "$r"
    case "$f" in
      cobertura|jacoco) tr '<' '\n' < "$r" ;;
      *) cat "$r" ;;
    esac
    echo
  done < "$TMP/lus"
  if [ -n "$BASE" ]; then
    echo '##DIFF'
    lignes_modifiees "$BASE"
  fi
} | RACINE="$RACINE" CODE="$CODE_PATTERN" TESTS="$TEST_PATTERN" awk '
function norm(p) {
  gsub(/\\/, "/", p)
  if (racine != "" && p == racine) return ""
  if (racine != "" && index(p, racine "/") == 1) p = substr(p, length(racine) + 2)
  while (substr(p, 1, 2) == "./") p = substr(p, 3)
  return p
}
function attr(l, nom) {
  if (match(l, nom "=\"[^\"]*\"")) return substr(l, RSTART + length(nom) + 2, RLENGTH - length(nom) - 3)
  return ""
}
function trim(s) { gsub(/^[ \t\r\n]+|[ \t\r\n]+$/, "", s); return s }
function cle(chemin) { return prefixe "::" chemin }
# Union des rapports : une ligne est executable si un rapport la mesure, couverte si un rapport la couvre.
function noter(k, n, couvert) {
  if (k == "" || n < 1) return
  if (!((k SUBSEP n) in instr)) { instr[k SUBSEP n] = 1; lignes[k] = lignes[k] " " n }
  if (couvert) cov[k SUBSEP n] = 1
  if (!(k in connues)) { connues[k] = 1; ordre[++ncles] = k }
  contrib[k SUBSEP irapport] = 1
}
function cobertura_chemin(f,    s) {
  f = norm(f)
  if (nsrc == 1 && substr(f, 1, 1) != "/") { s = norm(src[1]); if (s != "" && s != ".") return s "/" f }
  return f
}
function lire_rapport(l,    c, k, n) {
  if (fmt == "lcov") {
    if (substr(l, 1, 3) == "SF:") cur = cle(norm(substr(l, 4)))
    else if (substr(l, 1, 3) == "DA:" && cur != "") { split(substr(l, 4), c, ","); noter(cur, c[1] + 0, c[2] + 0 > 0) }
    else if (l == "end_of_record") cur = ""
  } else if (fmt == "go") {
    if (match(l, /:[0-9]+\.[0-9]+,[0-9]+\.[0-9]+ [0-9]+ [0-9]+$/)) {
      k = cle(norm(substr(l, 1, RSTART - 1)))
      split(substr(l, RSTART + 1), c, /[., ]/)
      if (c[5] + 0 > 0) for (n = c[1] + 0; n <= c[3] + 0; n++) noter(k, n, c[6] + 0 > 0)
    }
  } else if (fmt == "cobertura") {
    if (l ~ /^source>/) src[++nsrc] = trim(substr(l, 8))
    else if (l ~ /^class[ \t]/) cur = cle(cobertura_chemin(attr(l, "filename")))
    else if (l ~ /^line[ \t]/ && cur != "") noter(cur, attr(l, "number") + 0, attr(l, "hits") + 0 > 0)
    else if (l ~ /^\/class>/) cur = ""
  } else if (fmt == "jacoco") {
    if (l ~ /^package[ \t]/) paquet = attr(l, "name")
    else if (l ~ /^sourcefile[ \t]/) cur = cle((paquet == "" ? "" : paquet "/") attr(l, "name"))
    else if (l ~ /^line[ \t]/ && cur != "") {
      if (attr(l, "mi") + attr(l, "ci") > 0) noter(cur, attr(l, "nr") + 0, attr(l, "ci") + 0 > 0)
    }
    else if (l ~ /^\/sourcefile>/) cur = ""
  }
}
function lire_diff(l,    f, n) {
  if (!match(l, /\|[0-9*]+$/)) return
  f = substr(l, 1, RSTART - 1); n = substr(l, RSTART + 1)
  if (!(f in vus)) { vus[f] = 1; fichiers[++nfichiers] = f }
  if (n == "*") entier[f] = 1
  else if (!((f SUBSEP n) in modif)) { modif[f SUBSEP n] = 1; chg[f] = chg[f] " " n }
}
# Entree du rapport pour un fichier du depot : meme chemin, ou suffixe de l un par l autre ; la plus
# longue gagne. Le prefixe de module d un rapport JaCoCo doit preceder le chemin du fichier.
function entree(f,    i, k, p, c, lc, lf, score, meilleur, mscore) {
  lf = length(f); meilleur = ""; mscore = -1
  for (i = 1; i <= ncles; i++) {
    k = ordre[i]; p = substr(k, 1, index(k, "::") - 1); c = substr(k, index(k, "::") + 2)
    if (p != "" && index(f, p) != 1) continue
    lc = length(c)
    if (c == f || (lc < lf && substr(f, lf - lc) == "/" c) || (lf < lc && substr(c, lc - lf) == "/" f)) {
      score = lc * 1000 + length(p)
      if (score > mscore) { mscore = score; meilleur = k }
    }
  }
  return meilleur
}
function plages(liste,    n, t, i, j, x, s, debut, prec) {
  n = split(liste, t, " ")
  for (i = 2; i <= n; i++) { x = t[i] + 0; j = i - 1; while (j >= 1 && t[j] + 0 > x) { t[j + 1] = t[j]; j-- } t[j + 1] = x }
  s = ""; debut = ""
  for (i = 1; i <= n; i++) {
    x = t[i] + 0
    if (debut == "") { debut = prec = x; continue }
    if (x == prec + 1) { prec = x; continue }
    s = s (s == "" ? "" : ", ") (debut == prec ? debut : debut "-" prec); debut = prec = x
  }
  if (debut != "") s = s (s == "" ? "" : ", ") (debut == prec ? debut : debut "-" prec)
  return s
}
BEGIN { racine = ENVIRON["RACINE"]; mode = "" }
/^##RAPPORT\t/ { split($0, t, "\t"); fmt = t[2]; prefixe = t[3]; irapport++; cur = ""; paquet = ""; nsrc = 0; mode = "rapport"; next }
/^##DIFF$/ { mode = "diff"; next }
{ sub(/\r$/, "") }
mode == "rapport" { lire_rapport($0); next }
mode == "diff" { lire_diff($0) }
END {
  OFS = "\t"
  for (kl in instr) { gt++; if (kl in cov) gc++ }
  print "GLOBAL", gc + 0, gt + 0
  for (i = 1; i <= nfichiers; i++) {
    f = fichiers[i]; k = entree(f)
    if (k == "") {
      if (f ~ ENVIRON["CODE"] && f !~ ENVIRON["TESTS"]) absents = absents (absents == "" ? "" : " ") f
      continue
    }
    for (r = 1; r <= irapport; r++) if ((k SUBSEP r) in contrib) print "PAIRE", r, f
    n = split(entier[f] ? lignes[k] : chg[f], nums, " ")
    non = ""
    for (j = 1; j <= n; j++) {
      if (!((k SUBSEP nums[j]) in instr)) continue
      dt++
      if ((k SUBSEP nums[j]) in cov) dc++
      else non = non " " nums[j]
    }
    if (non != "") print "NONCOUVERT", f, plages(non)
  }
  print "DIFF", dc + 0, dt + 0
  if (absents != "") print "ABSENTS", absents
}' > "$TMP/mesure"

valeur() { awk -F "$TAB" -v type="$1" -v col="$2" '$1 == type { print $col; exit }' "$TMP/mesure"; }
GLOBAL_COUVERTES=$(valeur GLOBAL 2)
GLOBAL_TOTAL=$(valeur GLOBAL 3)
RAPPORTS=$(cut -d "$US" -f3 "$TMP/lus" | tr '\n' ' ' | sed 's/ $//; s/ /, /g')

if [ "${GLOBAL_TOTAL:-0}" -eq 0 ]; then
  impossible "[COUVERTURE] Aucune ligne mesuree dans les rapports ($RAPPORTS) : relancer la commande Couverture de CLAUDE.md, ou make verify."
fi
GLOBAL=$(pourcent "$GLOBAL_COUVERTES" "$GLOBAL_TOTAL")

lire_reference() {
  awk '!/^[ \t\r]*(#|$)/ { print; exit }' "$1" | tr -d ' \t\r' | tr , .
}

if [ -n "$ENREGISTRER" ]; then
  if [ -f "$REFERENCE" ]; then
    ACTUEL=$(lire_reference "$REFERENCE")
    case "$ACTUEL" in
      ''|*[!0-9.]*|*.*.*) ACTUEL= ;;
    esac
    if [ -n "$ACTUEL" ] && inferieur "$GLOBAL" "$ACTUEL"; then
      echo "[COUVERTURE] Couverture globale $GLOBAL % sous le niveau enregistre de $ACTUEL % : --enregistrer ne le baisse pas. Une baisse voulue se reporte a la main dans $REFERENCE, avec sa raison dans le message de commit." >&2
      exit 1
    fi
  fi
  mkdir -p "$(dirname "$REFERENCE")" || exit 1
  {
    echo "# Niveau de reference de la couverture globale (%), lu par scripts/validate_coverage_convention.sh."
    echo "# Il ne monte que par --enregistrer ; une baisse voulue se reporte a la main, avec sa raison."
    echo "$GLOBAL"
  } > "$REFERENCE"
  echo "[COUVERTURE] Niveau de reference enregistre : $GLOBAL % ($REFERENCE, rapports : $RAPPORTS)." >&2
  exit 0
fi

echo "[COUVERTURE] Rapports lus : $RAPPORTS ; diff depuis $(printf '%s' "$BASE" | cut -c1-12)." >&2

# Un rapport plus ancien que le code qu'il mesure dirait vert sur un code qu'il n'a pas vu.
PERIMES=$(awk -F "$TAB" '$1 == "PAIRE" { print $2 "\t" $3 }' "$TMP/mesure" | while IFS="$TAB" read -r r f; do
  rapport=$(sed -n "${r}p" "$TMP/lus" | cut -d "$US" -f3)
  [ -f "$f" ] && [ -n "$(find "$f" -prune -newer "$rapport" 2>/dev/null)" ] && echo "$rapport$TAB$f"
done)
if [ -n "$PERIMES" ]; then
  printf '%s\n' "$PERIMES" | awk -F "$TAB" '!($1 in vu) { vu[$1] = 1; ordre[++n] = $1 } { fichiers[$1] = fichiers[$1] (fichiers[$1] == "" ? "" : ", ") $2 }
    END { for (i = 1; i <= n; i++) print "[COUVERTURE] Rapport plus ancien que le code modifie (" ordre[i] ") : " fichiers[ordre[i]] ". Relancer la commande Couverture de CLAUDE.md, ou make verify." }' >&2
  impossible ""
fi

ABSENTS=$(valeur ABSENTS 2)
if [ -n "$ABSENTS" ]; then
  echo "[COUVERTURE] Fichiers modifies absents du rapport, donc non mesures : $(printf '%s' "$ABSENTS" | sed 's/ /, /g'). Configurer l'outil pour mesurer tous les fichiers sources (option all, --source, include)." >&2
fi

# --- Seuil du diff --------------------------------------------------------------------------
STATUT=0
SEUIL=${COUVERTURE_DIFF_MIN:-}
if [ -z "$SEUIL" ]; then
  SEUIL=80
  for f in CLAUDE.md AGENTS.md .github/copilot-instructions.md; do
    [ -f "$f" ] || continue
    LIGNE=$(grep -E '^[[:space:]]*-[[:space:]]+(\*\*)?Seuil de couverture' "$f" | head -n 1)
    [ -n "$LIGNE" ] || continue
    # Jusqu'a trois octets entre le nombre et % : une espace insecable en UTF-8 en fait deux ou trois.
    SEUIL=$(printf '%s\n' "$LIGNE" | awk '{ if (match($0, /[0-9]+([.,][0-9]+)?[^0-9%]?[^0-9%]?[^0-9%]?%/)) {
      v = substr($0, RSTART, RLENGTH); sub(/[^0-9.,].*$/, "", v); sub(/,/, ".", v); print v } }')
    if [ -z "$SEUIL" ]; then
      echo "[COUVERTURE] Ligne \"Seuil de couverture\" illisible dans $f : attendu un pourcentage, ex. 80 %." >&2
      exit 1
    fi
    break
  done
fi
case "$SEUIL" in
  ''|*[!0-9.]*|*.*.*)
    echo "[COUVERTURE] COUVERTURE_DIFF_MIN illisible ($SEUIL) : attendu un pourcentage, ex. 80." >&2
    exit 1 ;;
esac

DIFF_COUVERTES=$(valeur DIFF 2)
DIFF_TOTAL=$(valeur DIFF 3)
if [ "${DIFF_TOTAL:-0}" -eq 0 ]; then
  echo "[COUVERTURE] Couverture du diff : aucune ligne executable modifiee (seuil $SEUIL %)." >&2
else
  DIFF=$(pourcent "$DIFF_COUVERTES" "$DIFF_TOTAL")
  if inferieur "$DIFF" "$SEUIL"; then
    echo "[COUVERTURE] Couverture du diff : $DIFF % ($DIFF_COUVERTES/$DIFF_TOTAL lignes executables modifiees) sous le seuil de $SEUIL %. Lignes modifiees non couvertes :" >&2
    awk -F "$TAB" '$1 == "NONCOUVERT" { print "  " $2 " : " $3 }' "$TMP/mesure" >&2
    STATUT=1
  else
    echo "[COUVERTURE] Couverture du diff : $DIFF % ($DIFF_COUVERTES/$DIFF_TOTAL lignes executables modifiees, seuil $SEUIL %)." >&2
  fi
fi

# --- Niveau de reference --------------------------------------------------------------------
if [ ! -f "$REFERENCE" ]; then
  impossible "[COUVERTURE] Niveau de reference absent ($REFERENCE) : l'enregistrer avec sh scripts/validate_coverage_convention.sh --enregistrer, puis committer le fichier. Couverture globale actuelle : $GLOBAL %."
fi
NIVEAU=$(lire_reference "$REFERENCE")
case "$NIVEAU" in
  ''|*[!0-9.]*|*.*.*)
    echo "[COUVERTURE] Niveau de reference illisible ($REFERENCE) : attendu un pourcentage, ex. 82.50." >&2
    exit 1 ;;
esac
NIVEAU=$(awk -v v="$NIVEAU" 'BEGIN { printf "%.2f", v }')
if inferieur "$GLOBAL" "$NIVEAU"; then
  echo "[COUVERTURE] Couverture globale : $GLOBAL % sous le niveau de reference de $NIVEAU % ($REFERENCE). Ajouter les tests qui manquent ; une baisse voulue se reporte a la main dans ce fichier, avec sa raison dans le message de commit." >&2
  STATUT=1
elif inferieur "$NIVEAU" "$GLOBAL"; then
  echo "[COUVERTURE] Couverture globale : $GLOBAL % (niveau de reference $NIVEAU %). Le niveau peut monter : sh scripts/validate_coverage_convention.sh --enregistrer." >&2
else
  echo "[COUVERTURE] Couverture globale : $GLOBAL % (niveau de reference $NIVEAU %)." >&2
fi

exit $STATUT
