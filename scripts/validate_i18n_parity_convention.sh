#!/usr/bin/env bash
# Garde-fou FERME-73 : "toute clé du catalogue de référence a son équivalent dans les autres".
# Auto-détecté et exécuté par /pre-commit (patron scripts/validate_*_convention.sh) -
# aucune autre plomberie à ajouter après l'avoir copié ici et rendu exécutable.
#
# FERME-168 : ce script cherchait `src/i18n/fr.js` et `en.js` **en dur**. Sur un projet
# TypeScript (`fr.ts`), sur un projet qui range ses catalogues ailleurs (`locales/`,
# `public/locales/`), ou sur un projet qui les écrit en JSON, il ne trouvait rien et sortait
# en 0 **sans aucune sortie** : un garde-fou qui ne garde rien, silencieusement. Découvert sur
# Vite/React/TS - exactement la stack que ce module est censé servir.
#
# Surcharger FR_FILE/EN_FILE pour court-circuiter la détection.
set -euo pipefail

# --- Détection des catalogues -------------------------------------------------------------
# Emplacements et extensions courants, du plus spécifique au plus large. La langue de référence
# est configurable : tous les projets ne partent pas du français.
LANG_REF="${LANG_REF:-fr}"
LANG_CIBLE="${LANG_CIBLE:-en}"

trouver_catalogue() {
  local langue="$1"
  for base in src/i18n src/locales src/lang locales public/locales app/i18n i18n; do
    for ext in js mjs cjs ts tsx json; do
      if [ -f "$base/$langue.$ext" ]; then
        echo "$base/$langue.$ext"
        return 0
      fi
    done
  done
  # Repli : n'importe où sous un dossier i18n/locales, hors dépendances.
  find . -type d \( -name node_modules -o -name .git -o -name dist -o -name build \) -prune -o \
    -type f \( -path "*/i18n/$langue.*" -o -path "*/locales/$langue.*" \) -print 2>/dev/null |
    head -1
}

FR_FILE="${FR_FILE:-$(trouver_catalogue "$LANG_REF")}"
EN_FILE="${EN_FILE:-$(trouver_catalogue "$LANG_CIBLE")}"

if [ -z "$FR_FILE" ] && [ -z "$EN_FILE" ]; then
  # Le module sert React (FERME-410) : l'i18n native d'Angular (XLIFF) n'est pas vérifiée ici, et
  # le taire laisserait croire à une parité contrôlée.
  XLIFF=$(find . -type d \( -name node_modules -o -name .git -o -name dist -o -name build \) -prune -o \
    -type f \( -name '*.xlf' -o -name '*.xliff' \) -print 2>/dev/null | head -1)
  if [ -n "$XLIFF" ]; then
    echo "[i18n parity] Catalogues XLIFF trouvés ($XLIFF) : non vérifiés, ce module sert React. Un frontend Angular prend le module stack-angular." >&2
  fi
  # Aucun catalogue nulle part : le module n'est pas encore amorcé, rien à vérifier.
  exit 0
fi

if [ -z "$FR_FILE" ] || [ -z "$EN_FILE" ]; then
  # Un seul catalogue trouvé : ce n'est PAS un cas neutre, c'est une parité déjà rompue.
  echo "[i18n parity] Un seul catalogue trouvé (${FR_FILE:-aucun pour $LANG_REF} / ${EN_FILE:-aucun pour $LANG_CIBLE})." >&2
  echo "[i18n parity] Créer le catalogue manquant, ou surcharger FR_FILE/EN_FILE si les chemins diffèrent." >&2
  exit 1
fi

# --- Extraction des clés ------------------------------------------------------------------
extract_keys() {
  local fichier="$1"
  case "$fichier" in
    *.ts | *.tsx)
      # `node -e require` ne sait pas charger du TypeScript. Plutôt que de laisser croire à
      # une parité vérifiée, on le dit et on sort en échec : le silence est le pire des cas.
      echo "__TS_NON_SUPPORTE__"
      return 0
      ;;
  esac
  node -e '
    const chemin = process.argv[1];
    const catalog = require(chemin);
    function flatten(obj, prefix, out) {
      for (const [k, v] of Object.entries(obj)) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v !== null && typeof v === "object" && !Array.isArray(v)) {
          flatten(v, key, out);
        } else {
          out.push(key);
        }
      }
      return out;
    }
    console.log(flatten(catalog.default ?? catalog, "", []).sort().join("\n"));
  ' "$(realpath "$fichier")"
}

FR_KEYS=$(extract_keys "$FR_FILE")
EN_KEYS=$(extract_keys "$EN_FILE")

if [ "$FR_KEYS" = "__TS_NON_SUPPORTE__" ] || [ "$EN_KEYS" = "__TS_NON_SUPPORTE__" ]; then
  echo "[i18n parity] Catalogues TypeScript détectés ($FR_FILE, $EN_FILE) : ce script ne sait pas les charger." >&2
  echo "[i18n parity] Parité NON vérifiée. Exporter les catalogues en JSON, ou remplacer ce script par un contrôle adapté à la stack (ex: vitest + import direct)." >&2
  exit 1
fi

MISSING_IN_EN=$(comm -23 <(echo "$FR_KEYS") <(echo "$EN_KEYS"))
MISSING_IN_FR=$(comm -13 <(echo "$FR_KEYS") <(echo "$EN_KEYS"))

if [ -n "$MISSING_IN_EN" ] || [ -n "$MISSING_IN_FR" ]; then
  echo "[i18n parity] Clés désynchronisées entre $FR_FILE et $EN_FILE :"
  [ -n "$MISSING_IN_EN" ] && echo "$MISSING_IN_EN" | sed "s|^|  - manquante dans $EN_FILE : |"
  [ -n "$MISSING_IN_FR" ] && echo "$MISSING_IN_FR" | sed "s|^|  - manquante dans $FR_FILE : |"
  echo "[i18n parity] Lancer /traduction (ou /translations) pour combler les écarts."
  exit 1
fi

echo "[i18n parity] $FR_FILE et $EN_FILE : parité des clés OK."
