# Flux critiques

Un flux est **critique** quand son échec en production coûte cher : forte valeur pour
l'utilisateur, risque élevé, argent, données personnelles ou authentification (définition et
matrice des tests : skill `test-strategy`). Le cap est de livrer en production sans recette
manuelle : chaque flux critique a donc ses tests e2e, **exécutés et verts**, pas seulement écrits.

Qui lit ce fichier :

- `/e2e` et `/e2e-api` écrivent puis exécutent le test de chaque flux de leur colonne, et le
  citent ici ;
- `/qa-gate` rend FAIL si un flux critique nouveau ou modifié n'a pas son test e2e ;
- la gate locale (`make verify`, skill `local-gate`), lancée à la demande, contrôle que chaque test
  cité existe, et lance le smoke e2e quand le projet n'a pas de CI pour le faire.

Règles du tableau :

- une ligne par flux, nommé comme dans sa spec ;
- chaque colonne « Test e2e » cite ses tests entre backticks (`chemin/du/test.ext` ou
  `chemin/du/test.ext::nom`), ou porte `sans objet` (pas d'interface, ou pas d'API), ou
  `à écrire (<ID du backlog>)` : une dette déclarée, que `/qa-gate` refuse sur un flux nouveau ou
  modifié ;
- un flux a au moins un test e2e : toutes ses colonnes de test e2e à `sans objet` est une erreur ;
- la colonne « Test de charge (k6) » marque un flux exposé au volume : elle cite son scénario k6
  (écrit par `/performance`, méthode `/test-perf`), ou porte `à écrire (<ID>)`, ou `sans objet`
  si le flux n'est pas exposé au volume. `/qa-gate` vérifie son rapport daté à chaque release.

| Flux | Pourquoi critique | Test e2e (navigateur) | Test e2e API | Test de charge (k6) | Spec |
|---|---|---|---|---|---|
| Partie complète (préparation → distribution → vote → désignation annulée puis révélée (F-015) → victoire → résultat enregistré) | cœur de valeur de l'app ; confidentialité des mots ; seule donnée conservée (historique) | `e2e/distribution.spec.ts::partie jusqu’à la victoire des Civils` (Chromium, WebKit) | sans objet | sans objet | `docs/specs/details/METIER/F-001-partie-complete.spec.md` |
| Partie avec rôles spéciaux (option au lancement → rôle découvert avec le mot → Justicier, Vengeur, Fantôme, Cupidon → fin et historique) | modifie le cœur de valeur (vote, égalité, élimination, victoire) ; confidentialité du rôle spécial | `e2e/roles-speciaux.spec.ts::partie avec rôles spéciaux`, `e2e/roles-speciaux.spec.ts::partie avec Cupidon`, `e2e/roles-speciaux.spec.ts::partie aux rôles cumulés` | sans objet | sans objet | `docs/specs/details/METIER/F-007-roles-speciaux.spec.md` |
| Partie avec revote entre les ex aequo (option au lancement → égalité → revote → encore égalité → tirage → fin) | modifie le vote du flux « Partie complète » (égalité, élimination) | `e2e/revote.spec.ts::partie avec le revote : égalité, revote, encore égalité, tirage, jusqu’à la fin` (Chromium, WebKit) | sans objet | sans objet | `docs/specs/details/METIER/F-019-revote-ex-aequo.spec.md` |
| Renommer / fusionner un joueur (fiche joueur → confirmation avec « Exporter d'abord » → historique et liste mémorisée réécrits) | réécrit de façon irréversible la seule donnée conservée (historique) ; fusion refusée entre deux joueurs d'une même partie | `e2e/fiche-joueur.spec.ts::fusion de « Max » avec « Maxime » confirmée` (Chromium, WebKit) | sans objet | sans objet | `docs/specs/details/METIER/F-023-renommer-fusionner-joueur.spec.md` |
| Sauvegarde exportée puis importée (fichier non fiable fusionné dans le stockage) | seule protection contre la perte des données ; fichier externe validé avant toute écriture | `e2e/ecrans-hors-partie.spec.ts::sauvegarde exportée puis importée` (Chromium, WebKit) | sans objet | sans objet | `docs/specs/details/TECHNIQUE/NF-005-export-import.spec.md` |

<!-- Exemple, à remplacer par les flux du projet :
| Paiement d'une commande | argent | `e2e/paiement.spec.ts::paie une commande` | `tests/api/test_paiement.py::test_paiement_accepte` | `perf/paiement.js` | `docs/specs/details/Metier/F-012-paiement.spec.md` |
-->

Rapports de charge : `docs/audits/<AAAA-MM-JJ>-perf.md`, un par release.
