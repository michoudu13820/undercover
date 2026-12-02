#!/bin/sh
# Gate qualite avant fusion (module pre-commit-hooks, gate locale - skill local-gate, FERME-611).
# Echoue (exit 1) quand un item clos depuis la base (titre ajoute a docs/done.md portant un identifiant,
# ex. « ### APP-12 - ... ») n'a pas son rapport /qa-gate, docs/specs/gates/<ID>-gate.json (ou .md),
# ou que son verdict est FAIL. CONCERNS avertit ; PASS et WAIVED passent.
# Base : git merge-base avec QA_BASE, sinon origin/HEAD, origin/main, main, origin/master, master ;
# changements non commites compris. Lu par /pre-commit (glob scripts/validate_*_convention.sh),
# lance par `make verify` s'il est pose. Aucune ecriture dans le depot.

case "${1:-}" in
  '') ;;
  *) echo "[QA-GATE] Option inconnue : $1 (aucune option)" >&2; exit 1 ;;
esac

RACINE=$(git rev-parse --show-toplevel 2>/dev/null) || { echo "[QA-GATE] Pas de depot git : rien a controler."; exit 0; }
cd "$RACINE" || exit 1
DONE=${QA_DONE:-docs/done.md}
GATES=${QA_GATES:-docs/specs/gates}

REF=${QA_BASE:-}
if [ -z "$REF" ]; then
  REF=$(git symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null)
  for candidat in origin/main main origin/master master; do
    [ -n "$REF" ] && break
    git rev-parse -q --verify "$candidat^{commit}" >/dev/null 2>&1 && REF=$candidat
  done
fi
if [ -z "$REF" ] || ! BASE=$(git merge-base HEAD "$REF" 2>/dev/null); then
  echo "[QA-GATE] Aucune branche de base (origin/HEAD, main ou master) : rien a controler."
  exit 0
fi
if [ "$(git rev-parse HEAD)" = "$(git rev-parse "$REF" 2>/dev/null)" ] && git diff --quiet "$BASE" -- "$DONE" 2>/dev/null; then
  echo "[QA-GATE] Sur la branche de base, sans changement de $DONE : rien a controler."
  exit 0
fi

# Identifiants des titres ajoutes a docs/done.md depuis la base (travail en cours compris).
IDS=$(git diff "$BASE" -- "$DONE" 2>/dev/null \
  | sed -n 's/^+#\{1,6\}[ \t]\{1,\}\([A-Z][A-Z0-9]*-[0-9]\{1,\}\).*/\1/p' | sort -u)
if [ -z "$IDS" ]; then
  echo "[QA-GATE] Aucun item clos depuis $REF : rien a controler."
  exit 0
fi

STATUT=0
for id in $IDS; do
  json="$GATES/$id-gate.json"
  md="$GATES/$id-gate.md"
  if [ -f "$json" ]; then
    verdict=$(sed -n 's/.*"verdict"[ \t]*:[ \t]*"\([A-Z]*\)".*/\1/p' "$json" | head -1)
  elif [ -f "$md" ]; then
    verdict=$(sed -n 's/.*Verdict[ \t]*:[ \t]*\**[ \t]*\([A-Z]*\).*/\1/p' "$md" | head -1)
  else
    echo "[QA-GATE] $id clos dans $DONE sans rapport /qa-gate ($json) : lancer /qa-gate $id avant la fusion." >&2
    STATUT=1
    continue
  fi
  case "$verdict" in
    PASS|WAIVED) ;;
    CONCERNS) echo "[QA-GATE] $id : verdict CONCERNS, a lever ou a accepter explicitement avant la fusion." ;;
    FAIL) echo "[QA-GATE] $id : verdict FAIL dans le rapport /qa-gate : l'item n'est pas fusionnable." >&2; STATUT=1 ;;
    *) echo "[QA-GATE] $id : verdict illisible dans le rapport /qa-gate (attendu PASS, CONCERNS, FAIL ou WAIVED)." >&2; STATUT=1 ;;
  esac
done
[ "$STATUT" -eq 0 ] && echo "[QA-GATE] $(echo "$IDS" | wc -w | tr -d ' ') item(s) clos depuis $REF, tous passes par /qa-gate."
exit "$STATUT"
