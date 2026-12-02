#!/bin/sh
# Niveau E2E (module pre-commit-hooks, skill e2e, FERME-562) : un test e2e lent, fragile ou au
# mauvais niveau ne passe pas. POSIX sh et awk, sans dependance. Lit les tests e2e du projet
# (dossier e2e/ ou cypress/, *.e2e.*, *.cy.*) et sa configuration Playwright (playwright.config.*).
#
#   budget-test / budget-suite  `timeout` (par test) et `globalTimeout` (suite) ecrits en litteral
#                               au premier niveau de la configuration, sous E2E_BUDGET_TEST_MS
#                               (30000) et E2E_BUDGET_SUITE_MS (600000)
#   lenteur-non-justifiee       test.slow(), test.setTimeout ou setTimeout sans `e2e-lent: <raison>`
#                               (15 caracteres au moins) sur la ligne ou juste au-dessus
#   attente-fixe                waitForTimeout, cy.wait(<nombre>)
#   networkidle                 attente de la fin du reseau
#   visibilite-conditionnelle   if (await ....isVisible()) : le test choisit son chemin
#   expect-catch                .catch sur un expect : l'assertion ne peut plus echouer
#   selecteur-css               classe CSS (.btn, div.carte, [class...], css=)
#   selecteur-texte             text=... generique ; getByRole, getByText ou getByTestId a la place
#   niveau-vitest               rendu sur reponses simulees (route.fulfill) sans geste : test Vitest
#   doublon-unitaire            meme titre qu'un test unitaire du projet
#   retries / workers           retries <= 1 ; workers <= vCPU du runner (E2E_VCPU, sinon nproc)
#   vert-au-rejeu               rapport JSON de Playwright (E2E_RAPPORT) : un test vert au rejeu
#
# Une ligne quand tout passe ; sinon un ecart par ligne (fichier:ligne regle : message), code 1.
# --verbose nomme en plus les fichiers lus. Lance par `make verify` (verify.mk) quand il est pose,
# et au commit par le hook validate-conventions.

VERBOSE=0
for a in "$@"; do
  case $a in
    --verbose) VERBOSE=1 ;;
    -h|--help) sed -n '2,25p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "[E2E] option inconnue : $a (--verbose, --help)" >&2; exit 2 ;;
  esac
done

RACINE=$(git rev-parse --show-toplevel 2>/dev/null) || RACINE=$(pwd)
cd "$RACINE" || exit 1

BUDGET_TEST=${E2E_BUDGET_TEST_MS:-30000}
BUDGET_SUITE=${E2E_BUDGET_SUITE_MS:-600000}
VCPU=${E2E_VCPU:-$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || echo 1)}
for v in "$BUDGET_TEST" "$BUDGET_SUITE" "$VCPU"; do
  case $v in ''|*[!0-9]*) echo "[E2E] E2E_BUDGET_TEST_MS, E2E_BUDGET_SUITE_MS et E2E_VCPU sont des entiers ($v)" >&2; exit 2 ;; esac
done

TRAVAIL=$(mktemp -d "${TMPDIR:-/tmp}/e2e-convention.XXXXXX") || exit 1
trap 'rm -rf "$TRAVAIL"' EXIT HUP INT TERM

if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git ls-files -co --exclude-standard
else
  find . -type f ! -path './.git/*' ! -path '*/node_modules/*' | sed 's|^\./||'
fi | grep -v -E '(^|/)node_modules/' > "$TRAVAIL/tous"

EXT='(ts|tsx|js|jsx|mjs|cjs|mts|cts)'
grep -E "((^|/)(e2e|cypress)/.*\.(spec|test|cy)\.$EXT|\.(e2e|cy)\.$EXT)\$" "$TRAVAIL/tous" > "$TRAVAIL/e2e"
grep -E "\.(spec|test)\.$EXT\$" "$TRAVAIL/tous" | grep -v -x -F -f "$TRAVAIL/e2e" > "$TRAVAIL/unitaires"
grep -E "(^|/)playwright\.config\.$EXT\$" "$TRAVAIL/tous" > "$TRAVAIL/configs"

NB_E2E=$(wc -l < "$TRAVAIL/e2e" | tr -d ' ')
NB_CONF=$(wc -l < "$TRAVAIL/configs" | tr -d ' ')
if [ "$VERBOSE" -eq 1 ]; then
  sed 's/^/[E2E] lu : /' "$TRAVAIL/e2e" "$TRAVAIL/configs" >&2
fi
if [ "$NB_E2E" -eq 0 ] && [ "$NB_CONF" -eq 0 ] && [ -z "${E2E_RAPPORT:-}" ]; then
  echo "[E2E] OK : aucun test e2e, rien a controler" >&2
  exit 0
fi

awk -v e2e="$TRAVAIL/e2e" -v unitaires="$TRAVAIL/unitaires" -v configs="$TRAVAIL/configs" \
  -v budget_test="$BUDGET_TEST" -v budget_suite="$BUDGET_SUITE" -v vcpu="$VCPU" '
  function ecart(f, n, regle, msg) { printf "[E2E] %s:%d %s : %s\n", f, n, regle, msg }
  # Code de la ligne sans ses commentaires ; garde les chaines (dans_bloc : commentaire /* */ ouvert).
  function code(l,    i, c, q, r, n) {
    r = ""; q = ""; n = length(l)
    for (i = 1; i <= n; i++) {
      c = substr(l, i, 1)
      if (dans_bloc) { if (c == "*" && substr(l, i + 1, 1) == "/") { dans_bloc = 0; i++ } continue }
      if (q != "") { r = r c; if (c == "\\") { r = r substr(l, i + 1, 1); i++ } else if (c == q) q = ""; continue }
      if (c == "/" && substr(l, i + 1, 1) == "/") break
      if (c == "/" && substr(l, i + 1, 1) == "*") { dans_bloc = 1; i++; continue }
      if (c == "\047" || c == "\"" || c == "`") q = c
      r = r c
    }
    return r
  }
  # Meme code, chaines videes : pour compter les accolades.
  function sans_chaines(l,    i, c, q, r, n) {
    r = ""; q = ""; n = length(l)
    for (i = 1; i <= n; i++) {
      c = substr(l, i, 1)
      if (q != "") { if (c == "\\") i++; else if (c == q) q = ""; continue }
      if (c == "\047" || c == "\"" || c == "`") { q = c; continue }
      r = r c
    }
    return r
  }
  # Chaine qui commence a la position p (un guillemet) ; "" si elle ne se ferme pas sur la ligne.
  function chaine(l, p,    q, i, c, r) {
    q = substr(l, p, 1); r = ""
    for (i = p + 1; i <= length(l); i++) {
      c = substr(l, i, 1)
      if (c == "\\") { r = r substr(l, i + 1, 1); i++; continue }
      if (c == q) return r
      r = r c
    }
    return r
  }
  function justifie(l,    i, raison) {
    i = index(l, "e2e-lent:")
    if (!i) return 0
    raison = substr(l, i + 9); sub(/\*\/.*/, "", raison); gsub(/^[ \t]+|[ \t]+$/, "", raison)
    return length(raison) >= 15
  }
  function classe(s,    t) {
    if (s ~ /^text=/) return "selecteur-texte"
    if (s ~ /\[@?class/) return "selecteur-css"
    t = s; sub(/^css=/, "", t); gsub(/\[[^]]*\]/, "", t)
    if (t ~ /(^|[ >+~,(])[#A-Za-z0-9_*-]*\.[A-Za-z_-]/) return "selecteur-css"
    return ""
  }
  function selecteurs(f, n, c,    reste, p, s, r) {
    reste = c
    while (match(reste, /((page|frame)\.(click|dblclick|fill|check|uncheck|hover|tap|press|type|selectOption|setInputFiles|waitForSelector|isVisible|isHidden|isChecked|textContent|innerText|innerHTML|inputValue|getAttribute|focus|\$\$eval|\$eval|\$\$|\$)|\.locator|cy\.get|cy\.find|\.find)[ \t]*\([ \t]*[\047"`]/)) {
      p = RSTART + RLENGTH - 1
      s = chaine(reste, p)
      r = classe(s)
      if (r == "selecteur-texte") ecart(f, n, r, "selecteur text= generique (" s ") : getByRole, getByText ou getByTestId")
      else if (r != "") ecart(f, n, r, "selecteur de classe CSS (" s ") : getByRole ou getByTestId")
      reste = substr(reste, p + 1)
    }
  }
  function titres(c, liste,    reste, p) {
    reste = c; liste = ""
    while (match(reste, /(^|[^.A-Za-z0-9_$])(test|it)(\.only|\.skip|\.fixme|\.fail)?[ \t]*\([ \t]*[\047"`]/)) {
      p = RSTART + RLENGTH - 1
      liste = liste "\034" chaine(reste, p)
      reste = substr(reste, p + 1)
    }
    return liste
  }
  # Valeur numerique d une cle de configuration : max des branches (? : || ??), produits evalues ;
  # -1 si aucune branche n est un litteral.
  function valeur(v,    morceaux, k, i, m, x, facteurs, j, ok, p) {
    sub(/,[ \t]*$/, "", v)
    while (match(v, /[0-9]_[0-9]/)) v = substr(v, 1, RSTART) substr(v, RSTART + 2)
    gsub(/\?\?|\|\||[?:()]/, "\034", v)
    k = split(v, morceaux, "\034"); m = -1
    for (i = 1; i <= k; i++) {
      x = morceaux[i]; gsub(/^[ \t]+|[ \t]+$/, "", x)
      if (x !~ /^[0-9]+([ \t]*\*[ \t]*[0-9]+)*$/) continue
      j = split(x, facteurs, /[ \t]*\*[ \t]*/); p = 1
      for (ok = 1; ok <= j; ok++) p *= facteurs[ok] + 0
      if (p > m) m = p
    }
    return m
  }
  function texte_valeur(l) { sub(/^[ \t]*[A-Za-z]+[ \t]*:[ \t]*/, "", l); return l }
  BEGIN {
    # 1. Titres des tests unitaires.
    while ((getline f < unitaires) > 0) {
      dans_bloc = 0
      while ((getline l < f) > 0) {
        k = split(titres(code(l)), t, "\034")
        for (i = 2; i <= k; i++) unitaire[t[i]] = f
      }
      close(f)
    }
    # 2. Tests e2e.
    while ((getline f < e2e) > 0) {
      dans_bloc = 0; n = 0; precedente = ""; chaine_expect = 0; simule = 0; geste = 0
      while ((getline l < f) > 0) {
        n++; c = code(l)
        if (c ~ /\.waitForTimeout[ \t]*\(/ || c ~ /cy\.wait[ \t]*\([ \t]*[0-9]/)
          ecart(f, n, "attente-fixe", "attente en dur : attendre un etat (expect web-first, reponse, evenement)")
        if (c ~ /networkidle/)
          ecart(f, n, "networkidle", "attente de la fin du reseau : attendre l element ou la reponse qui compte")
        if (c ~ /if[ \t]*\([ \t!(]*await[^;]*\.is(Visible|Hidden)[ \t]*\(/)
          ecart(f, n, "visibilite-conditionnelle", "le test choisit son chemin selon l ecran : fixer l etat de depart")
        if (c ~ /(^|[^A-Za-z0-9_.])expect[ \t]*(\.[A-Za-z]+[ \t]*)?\(/) chaine_expect = 1
        else if (c !~ /^[ \t]*\./) chaine_expect = 0
        if (chaine_expect && c ~ /\.catch[ \t]*\(/)
          ecart(f, n, "expect-catch", ".catch sur un expect : l assertion ne peut plus echouer")
        if (c ~ /;[ \t]*$/) chaine_expect = 0
        selecteurs(f, n, c)
        if ((c ~ /test\.slow[ \t]*\(/ || c ~ /(^|[^A-Za-z0-9_$])setTimeout[ \t]*\(/ || c ~ /\.setTimeout[ \t]*\(/) \
            && !justifie(l) && !justifie(precedente))
          ecart(f, n, "lenteur-non-justifiee", "ecrire la raison mesuree en commentaire e2e-lent: <raison> sur la ligne ou juste au-dessus")
        if (!simule && c ~ /\.fulfill[ \t]*\(/) simule = n
        if (c ~ /\.(click|dblclick|fill|check|uncheck|setChecked|press|pressSequentially|type|selectOption|setInputFiles|tap|dragTo|hover|clear)[ \t]*\(/ || c ~ /\.(keyboard|mouse|touchscreen)\./) geste = 1
        k = split(titres(c), t, "\034")
        for (i = 2; i <= k; i++) if (t[i] in unitaire)
          ecart(f, n, "doublon-unitaire", "meme titre qu un test unitaire (" unitaire[t[i]] ") : garder le test au niveau le plus bas")
        precedente = l
      }
      close(f)
      if (simule && !geste)
        ecart(f, simule, "niveau-vitest", "rendu sur reponses simulees sans geste de l utilisateur : test Vitest (composant), pas e2e")
    }
    # 3. Configuration Playwright.
    while ((getline f < configs) > 0) {
      dans_bloc = 0; n = 0; prof = 0; vu_test = 0; vu_suite = 0
      while ((getline l < f) > 0) {
        n++; c = code(l)
        if (c ~ /^[ \t]*retries[ \t]*:/) {
          v = valeur(texte_valeur(c))
          if (v > 1) ecart(f, n, "retries", "retries " v " : au plus 1, un test qui ne passe qu au rejeu est instable")
        }
        if (prof == 1 && c ~ /^[ \t]*workers[ \t]*:/) {
          x = texte_valeur(c)
          if (x ~ /[0-9]+[ \t]*%/) { match(x, /[0-9]+[ \t]*%/); p = substr(x, RSTART, RLENGTH) + 0
            if (p > 100) ecart(f, n, "workers", "workers " p "% : au plus 100% des vCPU du runner") }
          else { v = valeur(x); if (v > vcpu) ecart(f, n, "workers", "workers " v " : au plus " vcpu " (vCPU du runner, E2E_VCPU)") }
        }
        if (prof == 1 && c ~ /^[ \t]*timeout[ \t]*:/) {
          vu_test = 1; v = valeur(texte_valeur(c))
          if (v < 0) ecart(f, n, "budget-test", "timeout illisible : l ecrire en litteral (millisecondes)")
          else if (v > budget_test) ecart(f, n, "budget-test", "timeout " v " ms : budget par test " budget_test " ms (E2E_BUDGET_TEST_MS)")
        }
        if (prof == 1 && c ~ /^[ \t]*globalTimeout[ \t]*:/) {
          vu_suite = 1; v = valeur(texte_valeur(c))
          if (v < 0) ecart(f, n, "budget-suite", "globalTimeout illisible : l ecrire en litteral (millisecondes)")
          else if (v > budget_suite) ecart(f, n, "budget-suite", "globalTimeout " v " ms : budget de la suite " budget_suite " ms (E2E_BUDGET_SUITE_MS)")
        }
        s = sans_chaines(c)
        prof += gsub(/\{/, "{", s) - gsub(/\}/, "}", s)
      }
      close(f)
      if (!vu_test) ecart(f, 1, "budget-test", "timeout absent du premier niveau : budget par test a ecrire (<= " budget_test " ms)")
      if (!vu_suite) ecart(f, 1, "budget-suite", "globalTimeout absent du premier niveau : budget de la suite a ecrire (<= " budget_suite " ms)")
    }
  }' > "$TRAVAIL/ecarts" || { echo "[E2E] erreur d analyse (awk)" >&2; exit 2; }

if [ -n "${E2E_RAPPORT:-}" ]; then
  if [ ! -f "$E2E_RAPPORT" ]; then
    echo "[E2E] $E2E_RAPPORT:0 vert-au-rejeu : rapport JSON de Playwright annonce (E2E_RAPPORT) mais absent" >> "$TRAVAIL/ecarts"
  else
    rejoues=$(grep -o -E '"status"[[:space:]]*:[[:space:]]*"flaky"' "$E2E_RAPPORT" | wc -l | tr -d ' ')
    if [ "$rejoues" -gt 0 ]; then
      echo "[E2E] $E2E_RAPPORT:0 vert-au-rejeu : $rejoues test(s) vert(s) seulement au rejeu, instables : les corriger, pas les rejouer" >> "$TRAVAIL/ecarts"
    fi
  fi
fi

NB=$(wc -l < "$TRAVAIL/ecarts" | tr -d ' ')
if [ "$NB" -gt 0 ]; then
  cat "$TRAVAIL/ecarts" >&2
  echo "[E2E] $NB ecart(s) sur $NB_E2E test(s) e2e et $NB_CONF configuration(s) : regles dans NIVEAU-E2E.md (module pre-commit-hooks)" >&2
  exit 1
fi
echo "[E2E] OK : $NB_E2E test(s) e2e, $NB_CONF configuration(s)" >&2
exit 0
