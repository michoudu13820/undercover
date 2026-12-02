#!/usr/bin/env python3
"""Tests du garde-fou de parité du module feature-i18n (FERME-410).

Le module sert React. Sur un frontend Angular à i18n native (XLIFF, `messages.fr.xlf`), le garde-fou
ne trouvait aucun catalogue `.js`, `.ts` ou `.json` et sortait en 0 sans rien dire : il doit
signaler ce qu'il ne vérifie pas, et renvoyer vers `stack-angular`.

Usage : python3 examples/feature-i18n/scripts/test_validate_i18n_parity_convention.py
"""
from __future__ import annotations

import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "validate_i18n_parity_convention.sh"


def lancer(fichiers: dict[str, str]) -> subprocess.CompletedProcess:
    with tempfile.TemporaryDirectory() as tmp:
        racine = Path(tmp)
        for chemin, texte in fichiers.items():
            (racine / chemin).parent.mkdir(parents=True, exist_ok=True)
            (racine / chemin).write_text(texte, encoding="utf-8")
        return subprocess.run(["bash", str(SCRIPT)], cwd=racine, capture_output=True, text=True)


class PerimetreTests(unittest.TestCase):
    def test_des_catalogues_xliff_sont_signales_comme_non_verifies(self) -> None:
        r = lancer({"src/locale/messages.fr.xlf": "<xliff/>", "src/locale/messages.en.xlf": "<xliff/>"})
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("XLIFF", r.stderr)
        self.assertIn("stack-angular", r.stderr)

    def test_sans_aucun_catalogue_le_module_n_est_pas_encore_amorce(self) -> None:
        r = lancer({"src/app/a.ts": "export const a = 1;\n"})
        self.assertEqual((r.returncode, r.stderr), (0, ""))


if __name__ == "__main__":
    unittest.main()
