#!/bin/sh
# Tracabilite spec <-> test (module pre-commit-hooks, gate locale - skill local-gate, FERME-518).
# Echoue (exit 1) quand une case cochee d'une spec ne cite aucun test, ou cite un test qui n'existe
# pas, et quand un flux critique n'a ni test e2e cite, ni « sans objet », ni dette declaree.
# Lu par /pre-commit (glob scripts/validate_*_convention.sh), lance par `make verify` (verify.mk,
# a la demande) et le hook pre-commit validate-conventions.
#
# Specs : les *.spec.md sous TRACABILITE_SPECS (docs/specs par defaut), sauf les gabarits (_*).
# Une case cochee (- [x]) affirme qu'un test existe, ou qu'elle soit dans la spec : elle le cite
# entre backticks, `chemin/du/test.ext` ou `chemin/du/test.ext::nom` (le chemin contient un /,
# `./test.ext` a la racine ; le nom doit figurer dans le fichier, ou etre le nom developpe d'un test
# parametre : `test_x[cas]`, ou gabarit `... ${cas}`, FERME-612). Une case non cochee est un test
# a ecrire : non controlee.
# Flux critiques : les tableaux de TRACABILITE_FLUX (docs/specs/critical-flows.md par defaut).
# Chaque colonne dont l'en-tete contient « e2e » cite ses tests, ou porte « sans objet », ou
# « a ecrire » : dette declaree, signalee sans bloquer ici - /qa-gate la refuse sur un flux nouveau
# ou modifie. Un flux dont toutes les colonnes e2e sont « sans objet » n'a aucun test : echec.
# La colonne « Test de charge (k6) » (en-tete avec « k6 » ou « charge ») suit les memes regles,
# sans compter comme test e2e : son scenario k6 cite existe (FERME-519).
#
# Blocs de code et commentaires HTML ignores (exemples). Aucune ecriture dans le depot.

case "${1:-}" in
  '') ;;
  *) echo "[TRACABILITE] Option inconnue : $1 (aucune option)" >&2; exit 1 ;;
esac

RACINE=$(git rev-parse --show-toplevel 2>/dev/null) || RACINE=$(pwd)
cd "$RACINE" || exit 1

SPECS=${TRACABILITE_SPECS:-docs/specs}
FLUX=${TRACABILITE_FLUX:-docs/specs/critical-flows.md}
TAB=$(printf '\t')
TMP=$(mktemp -d 2>/dev/null) || TMP="${TMPDIR:-/tmp}/tracabilite.$$"
mkdir -p "$TMP" || exit 1
trap 'rm -rf "$TMP"' EXIT

if [ ! -d "$SPECS" ] && [ ! -f "$FLUX" ]; then
  echo "[TRACABILITE] Ni specs ($SPECS) ni flux critiques ($FLUX) : rien a controler." >&2
  exit 0
fi

# Texte utile d'une ligne : hors bloc de code, commentaires HTML retires (meme sur plusieurs lignes).
# Puis les jetons `...` qui designent un test : un chemin relatif avec un /, suivi ou non de ::nom.
COMMUN='
function utile(l,    texte, i) {
  sub(/\r$/, "", l)
  if (!commentaire && l ~ /^[ \t]*(```|~~~)/) { bloc = !bloc; return "" }
  if (bloc) return ""
  texte = ""
  while (l != "") {
    if (commentaire) {
      i = index(l, "-->")
      if (!i) return texte
      l = substr(l, i + 3); commentaire = 0
    } else {
      i = index(l, "<!--")
      if (!i) return texte l
      texte = texte substr(l, 1, i - 1); l = substr(l, i + 4); commentaire = 1
    }
  }
  return texte
}
function citations(texte,    jeton, chemin, nom, i, n) {
  n = 0
  while (match(texte, /`[^`]+`/)) {
    jeton = substr(texte, RSTART + 1, RLENGTH - 2); texte = substr(texte, RSTART + RLENGTH)
    chemin = jeton; nom = ""
    i = index(jeton, "::")
    if (i) { chemin = substr(jeton, 1, i - 1); nom = substr(jeton, i + 2) }
    if (chemin ~ /[ \t:]/ || chemin !~ /\// || substr(chemin, 1, 1) == "/") continue
    while (substr(chemin, 1, 2) == "./") chemin = substr(chemin, 3)
    if (chemin == "") continue
    cite[++n] = chemin SUBSEP nom
  }
  return n
}
function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
'

# --- Cases cochees des specs ------------------------------------------------------------------
# Sortie : spec, ligne, chemin, nom ; chemin vide = case cochee sans test cite.
: > "$TMP/cases"
if [ -d "$SPECS" ]; then
  find "$SPECS" -type f -name '*.spec.md' ! -name '_*' 2>/dev/null | sed 's#^\./##' | sort > "$TMP/specs"
  while IFS= read -r spec; do
    awk "$COMMUN"'
      FNR == 1 { bloc = 0; commentaire = 0 }
      {
        l = utile($0)
        if (l !~ /^[ \t]*[-*+][ \t]+\[[xX]\]([ \t]|$)/) next
        n = citations(l)
        if (!n) { print FILENAME "\t" FNR "\t\t"; next }
        for (j = 1; j <= n; j++) { split(cite[j], c, SUBSEP); print FILENAME "\t" FNR "\t" c[1] "\t" c[2] }
      }' "$spec" >> "$TMP/cases"
  done < "$TMP/specs"
fi

# --- Flux critiques ---------------------------------------------------------------------------
# Sortie : F (flux), C (test cite), V (colonne e2e vide ou illisible), D (dette), Z (aucun test).
: > "$TMP/flux"
if [ -f "$FLUX" ]; then
  awk "$COMMUN"'
    function cellules(l,    n) {
      n = split(l, cel, "|")
      return (l ~ /\|[ \t]*$/) ? n - 1 : n
    }
    BEGIN { etat = 0 }
    {
      l = utile($0)
      if (l !~ /^[ \t]*\|/) { etat = 0; next }
      if (etat == 0) {
        fin = cellules(l); ne2e = 0
        for (i = 2; i <= fin; i++) {
          titre[i] = trim(cel[i])
          e2e[i] = (tolower(titre[i]) ~ /e2e/)
          charge[i] = !e2e[i] && (tolower(titre[i]) ~ /k6|charge/)
          if (e2e[i]) ne2e++
        }
        nentete = fin; etat = ne2e ? 1 : 3; next
      }
      if (etat == 3) next
      if (etat == 1) { etat = 2; if (l ~ /^[ \t]*\|[ \t:|-]*$/) next }
      fin = cellules(l)
      flux = trim(cel[2])
      if (flux == "") next
      print "F\t" FNR "\t" flux
      tests = 0; so = 0; dette = 0
      for (i = 2; i <= nentete; i++) {
        if (!e2e[i] && !charge[i]) continue
        contenu = (i <= fin) ? trim(cel[i]) : ""
        n = citations(contenu)
        if (n) {
          if (e2e[i]) tests++
          for (j = 1; j <= n; j++) { split(cite[j], c, SUBSEP); print "C\t" FNR "\t" flux "\t" titre[i] "\t" c[1] "\t" c[2] }
          continue
        }
        brut = contenu; gsub(/`/, "", brut); bas = tolower(brut)
        if (bas ~ /^(sans objet|n\/a)/) { if (e2e[i]) so++; continue }
        if (bas ~ /^(à|À|a) (é|É|e)crire/) { if (e2e[i]) dette++; print "D\t" FNR "\t" flux "\t" titre[i] "\t" contenu; continue }
        print "V\t" FNR "\t" flux "\t" titre[i]
      }
      if (!tests && !dette && so == ne2e) print "Z\t" FNR "\t" flux
    }' "$FLUX" > "$TMP/flux"
fi

# --- Verdict ----------------------------------------------------------------------------------
STATUT=0
# Un nom cite figure dans le fichier, tel quel ou comme test parametre (FERME-612) : identifiant
# pytest `test_x[cas]` (la base `test_x` suffit), ou nom developpe d'un gabarit `... ${cas}` dont la
# partie fixe (8 caracteres au moins, depuis le guillemet ouvrant) commence le nom cite.
nom_present() {
  grep -Fq -- "$1" "$2" && return 0
  case "$1" in *\[*\]) grep -Fq -- "${1%%\[*}" "$2" && return 0 ;; esac
  awk -v nom="$1" '
    {
      l = $0
      while ((i = index(l, "${")) > 0) {
        avant = substr(l, 1, i - 1); debut = 0
        for (k = length(avant); k > 0; k--) {
          ch = substr(avant, k, 1)
          if (ch == "`" || ch == "\"" || ch == "\047") { debut = k; break }
        }
        if (debut) {
          fixe = substr(avant, debut + 1)
          if (length(fixe) >= 8 && index(nom, fixe) == 1) { trouve = 1; exit }
        }
        l = substr(l, i + 2)
      }
    }
    END { exit !trouve }' "$2"
}
existe() {
  # $1 lieu, $2 chemin, $3 nom
  if [ ! -f "$2" ]; then
    echo "[TRACABILITE] $1 : test cite introuvable : $2." >&2
    STATUT=1
  elif [ -n "$3" ] && ! nom_present "$3" "$2"; then
    echo "[TRACABILITE] $1 : $3 absent de $2." >&2
    STATUT=1
  fi
}

while IFS="$TAB" read -r spec ligne chemin nom; do
  if [ -z "$chemin" ]; then
    echo "[TRACABILITE] $spec:$ligne : case cochee sans test cite. Citer le test entre backticks (\`chemin/du/test.ext\` ou \`chemin/du/test.ext::nom\`), ou decocher la case tant qu'il n'existe pas." >&2
    STATUT=1
  else
    existe "$spec:$ligne" "$chemin" "$nom"
  fi
done < "$TMP/cases"

while IFS="$TAB" read -r type ligne flux colonne chemin nom; do
  lieu="$FLUX:$ligne : flux critique « $flux »"
  case "$type" in
    C) existe "$lieu, $colonne" "$chemin" "$nom" ;;
    V) echo "[TRACABILITE] $lieu : colonne « $colonne » vide. Citer son test, ou ecrire « sans objet », ou « a ecrire (<ID du backlog>) »." >&2
       STATUT=1 ;;
    D) echo "[TRACABILITE] $lieu : $colonne : $chemin - dette declaree, refusee par /qa-gate sur un flux nouveau ou modifie." >&2 ;;
    Z) echo "[TRACABILITE] $lieu sans aucun test e2e : toutes ses colonnes de test sont « sans objet »." >&2
       STATUT=1 ;;
  esac
done < "$TMP/flux"

CASES=$(awk -F "$TAB" '{ print $1 FS $2 }' "$TMP/cases" | sort -u | wc -l | tr -d ' ')
NFLUX=$(grep -c '^F' "$TMP/flux")
if [ "$STATUT" -eq 0 ]; then
  echo "[TRACABILITE] $CASES case(s) cochee(s) et $NFLUX flux critique(s) : chaque test cite existe." >&2
fi
exit $STATUT
