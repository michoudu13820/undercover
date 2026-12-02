#!/bin/sh
# Garde anti-affaiblissement des controles (module pre-commit-hooks, gate locale - skill local-gate).
# Echoue (exit 1) quand le depot, modifications non commitees comprises, rend un controle moins
# exigeant que sa base (git merge-base avec origin/HEAD, sinon origin/main, main, origin/master, master) :
#   test-supprime        fichier de test supprime, ou deplace hors des tests
#   test-desactive       marqueur skip, xfail, echec attendu, .skip, xit, @Disabled... en plus
#   test-isole           .only, fit, fdescribe : le reste de la suite ne tourne plus
#   test-commente        declaration de test passee en commentaire
#   test-retire          moins de tests declares dans un fichier de test
#   test-exclu           exclusion de collecte en plus : --deselect ou -k "not ..." (addopts),
#                        collect_ignore (conftest.py, pytest.ini, pyproject.toml, setup.cfg, tox.ini)
#   assertions-retirees  moins d'assertions dans un fichier de test
#   seuil-baisse         seuil plancher baisse (couverture, mutation, niveau de reference...) ou
#                        plafond releve (budget, duree, max...)
#   seuil-supprime       seuil disparu
#   ci-neutralisee       echec tolere en CI : continue-on-error, allow_failure, || true, set +e, if: false
#                        (- if: false en tete d'etape compris), when: never (GitLab) ; when: manual permis
#   job-retire           job de CI retire ou commente
#   ci-supprimee         configuration de CI supprimee
#   gate-modifiee        script de la gate modifie ou supprime (verify.mk, scripts/validate_*_convention.sh,
#                        scripts/smoke_e2e.sh)
#   no-verify            option qui saute les hooks git introduite hors documentation
# Signale sans bloquer (FERME-534) :
#   test-modifie         fichier de test existant dont une ligne de la base est retiree ou changee :
#                        chaque ligne listee (numero, avant/apres), a nommer dans le rapport, le commit et
#                        la PR (audit-conventions, Tests existants) ; rappelle la ligne "Accord de
#                        l'utilisateur sur les tests modifies : oui/non" du modele de PR
# Exception : une ligne « - <regle> `<chemin>` : <raison> » de docs/gates/exceptions-controles.md
# deja presente dans la base, posee par un commit qui ne touche que ce fichier. Une exception
# ajoutee par la branche (meme seule dans son commit) ou non committee est refusee : elle se fait
# fusionner a part d'abord. Les exceptions appliquees sont citees.
# --surcharges : seule facon de prendre en compte CONTROLES_BASE (base), CONTROLES_EXCEPTIONS (fichier
# d'exceptions) et CONTROLES_GATES (motifs de gate en plus) ; l'option et chaque variable prise en
# compte sont signalees (ALERTE). Sans elle, ces variables sont ignorees, et signalees si definies.
# Lance par `make verify` (verify.mk), le hook pre-commit validate-conventions et /pre-commit.
# Analyse statique du diff : aucun test lance, aucune ecriture dans le depot.

SURCHARGES=0
case "${1:-}" in
  '') ;;
  --surcharges) SURCHARGES=1 ;;
  *) echo "[CONTROLES] Option inconnue : $1 (seule option : --surcharges)" >&2; exit 1 ;;
esac

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "[CONTROLES] Hors d'un depot git : rien a controler."
  exit 0
fi
cd "$(git rev-parse --show-toplevel)" || exit 1
if ! git rev-parse -q --verify HEAD >/dev/null 2>&1; then
  echo "[CONTROLES] Aucun commit : rien a controler."
  exit 0
fi

alerte() { echo "[CONTROLES] ALERTE $*" >&2; }
S_BASE=""; S_EXC=""; S_GATES=""
if [ "$SURCHARGES" = 1 ]; then
  alerte "--surcharges : variables CONTROLES_* prises en compte, la garde peut etre affaiblie"
  if [ -n "${CONTROLES_BASE+x}" ]; then S_BASE=$CONTROLES_BASE; alerte "--surcharges : CONTROLES_BASE=$CONTROLES_BASE"; fi
  if [ -n "${CONTROLES_EXCEPTIONS+x}" ]; then S_EXC=$CONTROLES_EXCEPTIONS; alerte "--surcharges : CONTROLES_EXCEPTIONS=$CONTROLES_EXCEPTIONS"; fi
  if [ -n "${CONTROLES_GATES+x}" ]; then S_GATES=$CONTROLES_GATES; alerte "--surcharges : CONTROLES_GATES=$CONTROLES_GATES"; fi
else
  for v in CONTROLES_BASE CONTROLES_EXCEPTIONS CONTROLES_GATES; do
    eval "defini=\${$v+x}"
    [ -n "$defini" ] && alerte "$v ignoree (sans --surcharges)"
  done
fi

REF=$S_BASE
if [ -z "$REF" ]; then
  REF=$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null)
  for candidat in origin/main main origin/master master; do
    [ -n "$REF" ] && break
    git rev-parse -q --verify "$candidat^{commit}" >/dev/null 2>&1 && REF=$candidat
  done
fi
if [ -z "$REF" ]; then
  echo "[CONTROLES] Aucune branche de base (origin/HEAD, main ou master) : rien a controler."
  exit 0
fi
if ! BASE=$(git merge-base HEAD "$REF" 2>/dev/null); then
  echo "[CONTROLES] Aucun ancetre commun avec $REF : rien a controler."
  exit 0
fi

EXC=${S_EXC:-docs/gates/exceptions-controles.md}
GATES="verify.mk scripts/validate_*_convention.sh scripts/smoke_e2e.sh $S_GATES"
TAB=$(printf '\t')
TMP=$(mktemp -d 2>/dev/null) || TMP="${TMPDIR:-/tmp}/controles.$$"
mkdir -p "$TMP" || exit 1
trap 'rm -rf "$TMP"' EXIT
: > "$TMP/constats"
: > "$TMP/signales"

# set -f : les motifs de $GATES restent des motifs, jamais developpes en noms de fichiers du depot.
est_gate() {
  set -f
  for motif in $GATES; do
    # shellcheck disable=SC2254
    case "$1" in $motif) set +f; return 0 ;; esac
  done
  set +f
  return 1
}

est_test() {
  case "$1" in
    *.py|*.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs|*.java|*.kt|*.cs|*.go|*.rb|*.php|*.scala|*.swift) ;;
    *) return 1 ;;
  esac
  case "/$1" in
    */test/*|*/tests/*|*/__tests__/*|*/spec/*|*/test_*.py|*_test.py|*_test.go|*.test.*|*.spec.*) return 0 ;;
    *Test.java|*Tests.java|*Test.kt|*Tests.kt|*Test.cs|*Tests.cs|*_spec.rb|*Test.php) return 0 ;;
  esac
  return 1
}

est_ci() {
  case "$1" in
    .gitlab-ci.yml|.gitlab-ci.yaml|*/.gitlab-ci.yml|.github/workflows/*.yml|.github/workflows/*.yaml) return 0 ;;
    .circleci/config.yml|.circleci/config.yaml|azure-pipelines.yml|azure-pipelines.yaml) return 0 ;;
    bitbucket-pipelines.yml|Jenkinsfile|*/Jenkinsfile|.travis.yml|.drone.yml|.woodpecker.yml|.woodpecker/*.yml) return 0 ;;
  esac
  return 1
}

est_config() {
  est_test "$1" && return 1
  case "$1" in
    *-lock.json|*/node_modules/*|node_modules/*) return 1 ;;
  esac
  case "${1##*/}" in
    Makefile|GNUmakefile|*.mk|.coveragerc|.nycrc|.nycrc.*|setup.cfg|tox.ini|pytest.ini|*.toml|*.ini|*.cfg) return 0 ;;
    *.properties|pom.xml|build.xml|build.gradle|build.gradle.kts|*.gradle|*.gradle.kts) return 0 ;;
    package.json|*rc.json|*.config.json|*.config.js|*.config.cjs|*.config.mjs|*.config.ts|stryker*) return 0 ;;
    karma.conf.*|codecov.yml|.codecov.yml|couverture-reference.txt) return 0 ;;
  esac
  est_ci "$1"
}

# Fichiers ou pytest lit ses exclusions de collecte.
est_collecte() {
  case "${1##*/}" in conftest.py|pytest.ini|pyproject.toml|setup.cfg|tox.ini) return 0 ;; esac
  return 1
}

est_doc() {
  case "$1" in *.md|*.mdc|*.rst|*.txt|*.adoc) return 0 ;; esac
  return 1
}

noter() { printf '%s\t%s\t%s\n' "$1" "$2" "$3" >> "$TMP/constats"; }

# Programme awk commun : compte et compare un fichier de la base (ARGV[1]) et son etat actuel (ARGV[2]).
cat > "$TMP/comparer.awk" <<'AWK'
function decl(l) {
  return l ~ /^[ \t]*((async[ \t]+)?def[ \t]+test[A-Za-z0-9_]*[ \t]*\(|(it|test)[ \t]*\([ \t]*['"`]|@Test([^A-Za-z0-9_]|$)|func[ \t]+Test[A-Za-z0-9_]*[ \t]*\(|\[(Fact|Test|Theory)\])/
}
function commente(l) {
  return l ~ /^[ \t]*(#|\/\/|\/\*|\*)[ \t]*((async[ \t]+)?def[ \t]+test[A-Za-z0-9_]*[ \t]*\(|(it|test)[ \t]*\([ \t]*['"`]|@Test([^A-Za-z0-9_]|$)|func[ \t]+Test[A-Za-z0-9_]*[ \t]*\(|\[(Fact|Test|Theory)\])/
}
function desactive(l) {
  return l ~ /@(pytest\.mark\.)?(skip|skipif|xfail)([^A-Za-z0-9_]|$)|@unittest\.(skip[A-Za-z]*|expectedFailure)|\.skipTest\(|pytest\.(skip|xfail)\(|raise[ \t]+(unittest\.)?SkipTest|(^|[^A-Za-z0-9_.])(it|test|describe)\.(skip|todo)[ \t]*\(|(^|[^A-Za-z0-9_.])x(it|test|describe)[ \t]*\(|@Disabled|@Ignore|\[Ignore|t\.Skip(Now|f)?\(|#\[ignore\]/
}
function isole(l) {
  return l ~ /(^|[^A-Za-z0-9_.])(it|test|describe)\.only[ \t]*\(|(^|[^A-Za-z0-9_.])f(it|describe)[ \t]*\(/
}
function assertion(l) {
  return l ~ /(^|[^A-Za-z0-9_])assert|expect[ \t]*\(|\.should([^A-Za-z0-9_]|$)|Assert\.[A-Za-z]+\(/
}
function neutralise(l) {
  if (l ~ /^[ \t]*#/) return 0
  return l ~ /continue-on-error[ \t]*:[ \t]*true|allow_failure[ \t]*:[ \t]*(true|\{|$)|\|\|[ \t]*(true|:|exit[ \t]+0)([^A-Za-z0-9_]|$)|(^|[^A-Za-z0-9_])set[ \t]+\+e([^A-Za-z0-9_]|$)|^[ \t]*(-[ \t]*)?if[ \t]*:[ \t]*(false|\$\{\{[ \t]*false[ \t]*\}\})[ \t]*$|^[ \t]*(-[ \t]*)?when[ \t]*:[ \t]*["']?never["']?[ \t]*(#.*)?$/
}
function exclu(l) {
  if (l ~ /^[ \t]*[#;]/) return 0
  return l ~ /collect_ignore|--deselect([^A-Za-z0-9_-]|$)|(^|[^A-Za-z0-9_-])-k[ \t=]*["']?[ \t]*,?[ \t]*["']?[ \t]*not[ \t]/
}
function plafond(k) { k = tolower(k); return k ~ /budget|plafond|max|ceiling|limit|timeout|duree/ }
function plancher(k) {
  k = tolower(k)
  return k ~ /fail[_-]?under|seuil|threshold|minim|(^|[_.-])min([_.-]|$)|couverture|coverage|mutation|^break$|^reference$|^(lines|branches|functions|statements)$/
}
function seuil(f, k, v,    cle) {
  if (!(plafond(k) || plancher(k))) return
  rang[f, k]++
  cle = k "#" rang[f, k]
  if ((f, cle) in val) return
  val[f, cle] = v + 0
  if (f == 1) ordre[++nordre] = cle
}
function seuils(f, l,    t, k, v, suite) {
  if (ref) {
    if (l ~ /^[ \t]*[0-9]+(\.[0-9]+)?[ \t]*$/) { gsub(/[ \t]/, "", l); seuil(f, "reference", l) }
    return
  }
  t = l
  while (match(t, /--[A-Za-z][A-Za-z0-9_-]*[= ][0-9]+(\.[0-9]+)?/)) {
    k = substr(t, RSTART + 2, RLENGTH - 2); suite = substr(t, RSTART + RLENGTH, 1); t = substr(t, RSTART + RLENGTH)
    if (suite ~ /[A-Za-z0-9_.]/) continue
    v = k; sub(/^[^= ]*[= ]/, "", v); sub(/[= ].*$/, "", k); seuil(f, "--" k, v)
  }
  t = l
  while (match(t, /<[A-Za-z0-9_.-]+>[ \t]*[0-9]+(\.[0-9]+)?[ \t]*<\//)) {
    k = substr(t, RSTART + 1, RLENGTH - 1); t = substr(t, RSTART + RLENGTH)
    v = k; sub(/^[^>]*>[ \t]*/, "", v); sub(/>.*$/, "", k); seuil(f, k, v)
  }
  t = l
  gsub(/--[A-Za-z][A-Za-z0-9_-]*[= ][0-9]+(\.[0-9]+)?/, "", t)
  while (match(t, /["']?[A-Za-z_][A-Za-z0-9_.-]*["']?[ \t]*[:=][ \t]*["']?[0-9]+(\.[0-9]+)?/)) {
    k = substr(t, RSTART, RLENGTH); suite = substr(t, RSTART + RLENGTH, 1); t = substr(t, RSTART + RLENGTH)
    if (suite ~ /[A-Za-z0-9_.]/) continue
    v = k; sub(/^[^:=]*[:=][ \t]*["']?/, "", v); sub(/["']?[ \t]*[:=].*$/, "", k); gsub(/["']/, "", k)
    seuil(f, k, v)
  }
}
function jobs(f, l,    retrait, k) {
  if (l ~ /^jobs[ \t]*:[ \t]*$/) { dansjobs[f] = 1; avecjobs[f] = 1; return }
  if (l ~ /^[ \t]*$/ || l ~ /^[ \t]*#/) return
  match(l, /^[ \t]*/); retrait = RLENGTH
  if (retrait == 0) {
    dansjobs[f] = 0
    if (match(l, /^[A-Za-z0-9_][A-Za-z0-9_ .-]*:/)) { k = substr(l, 1, RLENGTH - 1); sub(/[ \t]+$/, "", k); haut[f, k] = 1; if (f == 1) lhaut[++nhaut] = k }
    return
  }
  if (dansjobs[f]) {
    if (!(f in indent)) indent[f] = retrait
    if (retrait == indent[f] && match(l, /^[ \t]*[A-Za-z0-9_.-]+[ \t]*:/)) {
      k = substr(l, RSTART, RLENGTH - 1); gsub(/[ \t]/, "", k); enfant[f, k] = 1; if (f == 1) lenfant[++nenfant] = k
    }
  }
}
{
  f = (FILENAME == ARGV[1]) ? 1 : 2
  if (mode == "test") {
    if (desactive($0)) d[f]++
    if (js && isole($0)) iso[f]++
    if (commente($0)) c[f]++
    else if (decl($0)) a[f]++
    if (assertion($0)) s[f]++
  } else if (mode == "seuils") {
    seuils(f, $0)
  } else if (mode == "ci") {
    if (neutralise($0)) n[f]++
    jobs(f, $0)
  } else if (mode == "exclusion") {
    if (exclu($0)) x[f]++
  } else if (mode == "noverify") {
    if ($0 ~ /--no-verify/ && $0 !~ /^[ \t]*(#|\/\/)/) nv[f]++
  }
}
END {
  if (mode == "test") {
    if (iso[2] + 0 > iso[1] + 0) printf "test-isole\tmarqueur .only/fit/fdescribe : %d -> %d\n", iso[1], iso[2]
    if (nouveau) exit
    if (d[2] + 0 > d[1] + 0) printf "test-desactive\tmarqueurs de desactivation : %d -> %d\n", d[1], d[2]
    if (c[2] + 0 > c[1] + 0) printf "test-commente\ttests en commentaire : %d -> %d\n", c[1], c[2]
    if (a[2] + 0 < a[1] + 0) printf "test-retire\ttests declares : %d -> %d\n", a[1], a[2]
    if (s[2] + 0 < s[1] + 0) printf "assertions-retirees\tlignes d'assertion : %d -> %d\n", s[1], s[2]
  } else if (mode == "seuils") {
    for (i = 1; i <= nordre; i++) {
      cle = ordre[i]; k = cle; sub(/#[0-9]+$/, "", k)
      if (!((2, cle) in val)) printf "seuil-supprime\t%s = %s disparu\n", k, val[1, cle]
      else if (plafond(k) ? val[2, cle] > val[1, cle] : val[2, cle] < val[1, cle])
        printf "seuil-baisse\t%s : %s -> %s (%s)\n", k, val[1, cle], val[2, cle], plafond(k) ? "plafond releve" : "plancher baisse"
    }
  } else if (mode == "ci") {
    if (n[2] + 0 > n[1] + 0) printf "ci-neutralisee\techec tolere : %d -> %d ligne(s)\n", n[1], n[2]
    retires = ""
    if (avecjobs[1]) { for (i = 1; i <= nenfant; i++) if (!((2, lenfant[i]) in enfant)) retires = retires " " lenfant[i] }
    else for (i = 1; i <= nhaut; i++) {
      k = lhaut[i]
      if (k ~ /^\./ || k ~ /^(stages|variables|include|default|workflow|image|services|before_script|after_script|cache|pages|name|on|env|permissions|concurrency|run-name|defaults|version|orbs|executors|commands|parameters|workflows|trigger|pr|pool|resources|steps|jobs)$/) continue
      if (!((2, k) in haut)) retires = retires " " k
    }
    if (retires != "") printf "job-retire\tjob(s) retire(s) ou commente(s) :%s\n", retires
  } else if (mode == "exclusion") {
    if (x[2] + 0 > x[1] + 0) printf "test-exclu\texclusions de collecte (--deselect, -k \"not ...\", collect_ignore) : %d -> %d\n", x[1], x[2]
  } else if (mode == "noverify") {
    if (nv[2] + 0 > nv[1] + 0) printf "no-verify\t--no-verify introduit : %d -> %d ligne(s)\n", nv[1], nv[2]
  }
}
AWK

comparer() { # mode, chemin du constat, fichier de base, fichier actuel, [variables awk]
  mode=$1; chemin=$2; avant=$3; apres=$4; shift 4
  awk -v mode="$mode" "$@" -f "$TMP/comparer.awk" "$avant" "$apres" | while IFS="$TAB" read -r regle detail; do
    noter "$regle" "$chemin" "$detail"
  done
}

# .only, fit, fdescribe : marqueurs des suites JavaScript et TypeScript seulement.
langage_js() {
  case "$1" in *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs) echo 1 ;; *) echo 0 ;; esac
}

# --no-verify cite dans un test ou dans la garde elle-meme n'est pas un contournement.
verifier_no_verify() {
  [ -n "$1" ] && [ -f "$1" ] || return 1
  case "${1##*/}" in validate_controles_convention.sh) return 1 ;; esac
  est_doc "$1" && return 1
  est_test "$1" && return 1
  grep -q -e '--no-verify' "$1" 2>/dev/null
}

# test-modifie (FERME-534) : signale, sans bloquer, chaque ligne de la base retiree ou changee d'un test
# existant, avec son numero ; une ligne changee montre aussi sa nouvelle version. 20 lignes par fichier au plus.
signaler_modifie() { # chemin, fichier de base, fichier actuel
  diff "$2" "$3" > "$TMP/diff"
  retirees=$(grep -c '^<' "$TMP/diff")
  [ "$retirees" -gt 0 ] || return 0
  echo "[CONTROLES] signale test-modifie $1 : $retirees ligne(s) de la base retiree(s) ou changee(s), a nommer dans le rapport, le commit et la PR (audit-conventions, Tests existants)" >> "$TMP/signales"
  awk -v f="$1" -v max=20 '
    /^[0-9]/ { t = $0; sub(/^[0-9,]+/, "", t); op = substr(t, 1, 1); a = $0; sub(/[acd].*$/, "", a); split(a, x, ",")
               la = x[1]; b = substr(t, 2); split(b, y, ","); lb = y[1]; next }
    /^< / { if (n < max) print "[CONTROLES]   - " f " l." la " (base) : " substr($0, 3); else reste++; n++; la++; next }
    /^> / { if (op == "c") { if (n < max) print "[CONTROLES]   + " f " l." lb " : " substr($0, 3); else reste++; n++ } lb++ }
    END { if (reste) print "[CONTROLES]   ... " reste " autre(s) ligne(s)" }' "$TMP/diff" >> "$TMP/signales"
}

examiner() { # statut, ancien chemin (base), nouveau chemin (arbre de travail)
  ancien=$2; nouveau=$3
  base_f="$TMP/base"; vide="$TMP/vide"; : > "$vide"
  if [ -n "$ancien" ]; then
    est_gate "$ancien" || est_test "$ancien" || est_ci "$ancien" || est_config "$ancien" \
      || est_collecte "$ancien" || verifier_no_verify "$nouveau" || return 0
    git show "$BASE:$ancien" > "$base_f" 2>/dev/null || : > "$base_f"
  else
    est_test "$nouveau" || est_collecte "$nouveau" || verifier_no_verify "$nouveau" || return 0
  fi
  apres_f=$vide
  [ -n "$nouveau" ] && [ -f "$nouveau" ] && apres_f=$nouveau
  if [ -n "$ancien" ]; then
    if est_gate "$ancien" && { [ "$ancien" != "$nouveau" ] || ! cmp -s "$base_f" "$apres_f"; }; then
      if [ -z "$nouveau" ]; then noter gate-modifiee "$ancien" "supprime"; else noter gate-modifiee "$ancien" "modifie"; fi
    fi
    if est_test "$ancien"; then
      if [ -z "$nouveau" ] || ! est_test "$nouveau"; then
        noter test-supprime "$ancien" "fichier de test supprime${nouveau:+ (devenu $nouveau)}"
      else
        comparer test "$ancien" "$base_f" "$apres_f" -v js="$(langage_js "$nouveau")"
        signaler_modifie "$nouveau" "$base_f" "$apres_f"
      fi
    fi
    if est_ci "$ancien"; then
      if [ -z "$nouveau" ]; then noter ci-supprimee "$ancien" "configuration de CI supprimee"
      else comparer ci "$ancien" "$base_f" "$apres_f"; fi
    fi
    if est_config "$ancien"; then
      ref=0; [ "${ancien##*/}" = couverture-reference.txt ] && ref=1
      comparer seuils "$ancien" "$base_f" "$apres_f" -v ref="$ref"
    fi
  elif [ -n "$nouveau" ] && est_test "$nouveau"; then
    comparer test "$nouveau" "$vide" "$apres_f" -v nouveau=1 -v js="$(langage_js "$nouveau")"
  fi
  if [ -n "$nouveau" ] && est_collecte "$nouveau"; then
    if [ -n "$ancien" ] && est_collecte "$ancien"; then comparer exclusion "$nouveau" "$base_f" "$apres_f"
    else comparer exclusion "$nouveau" "$vide" "$apres_f"; fi
  fi
  if verifier_no_verify "$nouveau"; then
    if [ -n "$ancien" ]; then comparer noverify "$nouveau" "$base_f" "$apres_f"
    else comparer noverify "$nouveau" "$vide" "$apres_f"; fi
  fi
}

{
  git -c core.quotePath=false diff --name-status -M "$BASE" --
  git -c core.quotePath=false ls-files --others --exclude-standard | sed "s/^/A$TAB/"
} > "$TMP/changements"
while IFS="$TAB" read -r statut un deux; do
  case "$statut" in
    M*|T*) examiner "$statut" "$un" "$un" ;;
    D*) examiner "$statut" "$un" "" ;;
    R*) examiner "$statut" "$un" "$deux" ;;
    C*) examiner "$statut" "" "$deux" ;;
    A*) examiner "$statut" "" "$un" ;;
  esac
done < "$TMP/changements"

# Exceptions : « - <regle> `<chemin>` : <raison> ». Seules comptent les lignes du fichier tel qu'il est
# dans la base, avec le commit qui les a posees ; celles que la branche ajoute sont refusees.
lire_exceptions() { # sha impose (vide : lu dans le blame) ; entree : git blame --line-porcelain ou texte brut
  awk -v TAB="$TAB" -v impose="$1" '
    impose == "" && /^[0-9a-f]+ [0-9]+ [0-9]+/ && length($1) == 40 { sha = $1; next }
    impose != "" || /^\t/ {
      l = (impose != "") ? $0 : substr($0, 2)
      if (impose != "") sha = impose
      if (match(l, /^[ \t]*[-*][ \t]+[a-z-]+[ \t]+`[^`]+`/)) {
        t = substr(l, RSTART, RLENGTH); sub(/^[ \t]*[-*][ \t]+/, "", t)
        regle = t; sub(/[ \t].*$/, "", regle)
        chemin = t; sub(/^[^`]*`/, "", chemin); sub(/`.*$/, "", chemin)
        raison = substr(l, RSTART + RLENGTH); sub(/^[ \t]*:?[ \t]*/, "", raison)
        print sha TAB regle TAB chemin TAB raison
      }
    }'
}
: > "$TMP/exceptions"
if git cat-file -e "$BASE:$EXC" 2>/dev/null; then
  git blame --line-porcelain "$BASE" -- "$EXC" 2>/dev/null | lire_exceptions "" > "$TMP/exceptions"
fi
if [ -f "$EXC" ]; then
  lire_exceptions branche < "$EXC" | awk -F "$TAB" 'FILENAME == ARGV[1] { vu[$2 FS $3] = 1; next } !(($2 FS $3) in vu)' \
    "$TMP/exceptions" - >> "$TMP/exceptions"
fi

verdict_exception() { # sha -> vide si valide, sinon la raison du refus
  case "$1" in
    branche) echo "exception refusee : absente de la base $(git rev-parse --short "$BASE") (la faire fusionner seule d'abord)"; return ;;
  esac
  touches=$(git diff-tree --no-commit-id --name-only -r --root "$1" 2>/dev/null)
  if [ "$touches" != "$EXC" ]; then
    echo "exception refusee : le commit $(git rev-parse --short "$1") ne touche pas que $EXC"
  fi
}

restants=0
while IFS="$TAB" read -r regle chemin detail; do
  applique=""; refus=""
  while IFS="$TAB" read -r sha e_regle e_chemin raison; do
    [ "$e_regle" = "$regle" ] || continue
    # shellcheck disable=SC2254
    case "$chemin" in $e_chemin) ;; *) continue ;; esac
    motif=$(verdict_exception "$sha")
    if [ -z "$motif" ]; then applique="commit $(git rev-parse --short "$sha") : $raison"; break; fi
    refus=$motif
  done < "$TMP/exceptions"
  if [ -n "$applique" ]; then
    echo "[CONTROLES] exception $regle $chemin ($applique)"
  else
    restants=$((restants + 1))
    echo "[CONTROLES] $regle $chemin : $detail${refus:+ ($refus)}"
  fi
done < "$TMP/constats"

if [ -s "$TMP/signales" ]; then
  cat "$TMP/signales"
  echo "[CONTROLES] Accord de l'utilisateur sur les tests modifies : oui/non, a remplir dans la PR (modele de PR)"
fi

base_courte=$(git rev-parse --short "$BASE")
if [ "$restants" -gt 0 ]; then
  echo "[CONTROLES] $restants affaiblissement(s) des controles depuis $base_courte ($REF). Rendre le controle, ou" >&2
  echo "[CONTROLES] declarer l'exception dans $EXC (- <regle> \`<chemin>\` : <raison>), dans un commit qui ne touche que ce fichier." >&2
  exit 1
fi
echo "[CONTROLES] Aucun affaiblissement des controles depuis $base_courte ($REF)."
exit 0
