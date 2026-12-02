#!/usr/bin/env python3
"""Tests du modèle de smoke après déploiement (module ci-pipeline, FERME-519).

`smoke_post_deploiement.sh` frappe `/health` (ou l'équivalent déclaré), puis au moins un flux
critique en lecture seule, et échoue de façon visible si l'un des deux ne répond pas. Les tests
le lancent contre un serveur HTTP local.

Usage : python3 examples/ci-pipeline/scripts/test_smoke_post_deploiement.py
"""
from __future__ import annotations

import os
import shutil
import socket
import subprocess
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "smoke_post_deploiement.sh"


class _Application(BaseHTTPRequestHandler):
    reponses: dict[str, list[tuple[int, str]]] = {}
    recues: list[tuple[str, str, str]] = []

    def _repondre(self) -> None:
        type(self).recues.append((self.command, self.path, self.headers.get("Authorization", "")))
        file = type(self).reponses.get(self.path, [(404, "absent")])
        code, corps = file.pop(0) if len(file) > 1 else file[0]
        donnees = corps.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Length", str(len(donnees)))
        self.end_headers()
        self.wfile.write(donnees)

    do_GET = do_POST = do_PUT = do_DELETE = _repondre

    def log_message(self, *_args) -> None:
        pass


@unittest.skipUnless(shutil.which("curl"), "curl absent du poste")
class SmokeTests(unittest.TestCase):
    def setUp(self) -> None:
        _Application.reponses = {"/health": [(200, "ok")], "/api/catalogue": [(200, '{"catalogue": []}')],
                                 "/panne": [(500, "erreur")]}
        _Application.recues = []
        self.serveur = ThreadingHTTPServer(("127.0.0.1", 0), _Application)
        threading.Thread(target=self.serveur.serve_forever, daemon=True).start()
        self.addCleanup(self.serveur.server_close)
        self.addCleanup(self.serveur.shutdown)
        self.url = f"http://127.0.0.1:{self.serveur.server_address[1]}"

    def lancer(self, **env: str) -> subprocess.CompletedProcess[str]:
        base = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "SMOKE_URL": self.url,
                "SMOKE_LECTURE": "/api/catalogue", "SMOKE_ESSAIS": "2", "SMOKE_DELAI": "0", "SMOKE_TIMEOUT": "5"}
        r = subprocess.run(["sh", str(SCRIPT)], env={k: v for k, v in {**base, **env}.items() if v is not None},
                           capture_output=True, text=True, check=False)
        r.sortie = r.stdout + r.stderr
        return r

    def test_sante_et_flux_critique_verts_passent(self) -> None:
        r = self.lancer()
        self.assertEqual(r.returncode, 0, r.sortie)
        self.assertIn("OK", r.sortie)

    def test_une_sante_en_erreur_echoue_de_facon_visible(self) -> None:
        r = self.lancer(SMOKE_SANTE="/panne")
        self.assertEqual(r.returncode, 1, r.sortie)
        self.assertIn("[SMOKE DEPLOIEMENT] ECHEC", r.stderr)
        self.assertIn("500", r.stderr)

    def test_le_chemin_de_sante_est_configurable(self) -> None:
        _Application.reponses["/actuator/health"] = [(200, "UP")]
        r = self.lancer(SMOKE_SANTE="/actuator/health")
        self.assertEqual(r.returncode, 0, r.sortie)
        self.assertIn(("GET", "/actuator/health", ""), _Application.recues)

    def test_chaque_flux_critique_doit_repondre(self) -> None:
        r = self.lancer(SMOKE_LECTURE="/api/catalogue /api/absent")
        self.assertEqual(r.returncode, 1, r.sortie)
        self.assertIn("/api/absent", r.stderr)

    def test_le_texte_attendu_doit_figurer_dans_la_reponse(self) -> None:
        self.assertEqual(self.lancer(SMOKE_ATTENDU="catalogue").returncode, 0)
        r = self.lancer(SMOKE_ATTENDU="introuvable")
        self.assertEqual(r.returncode, 1, r.sortie)
        self.assertIn("introuvable", r.stderr)

    def test_sans_url_ni_flux_critique_le_smoke_echoue_au_lieu_de_passer(self) -> None:
        for variable in ("SMOKE_URL", "SMOKE_LECTURE"):
            with self.subTest(variable=variable):
                r = self.lancer(**{variable: None})
                self.assertEqual(r.returncode, 1, r.sortie)
                self.assertIn(variable, r.stderr)

    def test_un_serveur_injoignable_echoue_apres_les_essais(self) -> None:
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            port = s.getsockname()[1]
        r = self.lancer(SMOKE_URL=f"http://127.0.0.1:{port}")
        self.assertEqual(r.returncode, 1, r.sortie)
        self.assertIn("2 essai(s)", r.stderr)

    def test_le_smoke_attend_que_le_deploiement_demarre(self) -> None:
        _Application.reponses["/health"] = [(503, "demarrage"), (503, "demarrage"), (200, "ok")]
        r = self.lancer(SMOKE_ESSAIS="3")
        self.assertEqual(r.returncode, 0, r.sortie)

    def test_uniquement_des_lectures(self) -> None:
        self.lancer(SMOKE_LECTURE="/api/catalogue /health")
        self.assertTrue(_Application.recues)
        self.assertEqual({methode for methode, _, _ in _Application.recues}, {"GET"})

    def test_l_echec_est_annote_sous_github_actions(self) -> None:
        r = self.lancer(SMOKE_SANTE="/panne", GITHUB_ACTIONS="true")
        self.assertEqual(r.returncode, 1, r.sortie)
        self.assertIn("::error", r.stdout)

    def test_l_en_tete_d_authentification_est_transmis_sans_etre_affiche(self) -> None:
        r = self.lancer(SMOKE_EN_TETE="Authorization: Bearer jeton-de-test", SMOKE_SANTE="/panne")
        self.assertIn(("GET", "/panne", "Bearer jeton-de-test"), _Application.recues)
        self.assertNotIn("jeton-de-test", r.sortie)

    def test_le_script_est_executable(self) -> None:
        self.assertTrue(os.access(SCRIPT, os.X_OK))


if __name__ == "__main__":
    unittest.main()
