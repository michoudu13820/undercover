# Catalogue des règles métier

> Facultatif. Rien dans la ferme ne l'exige ni ne le vérifie en gate : ce catalogue sert au projet
> qui veut savoir quelles règles métier ses tests couvrent. Le supprimer ne change rien.

Une ligne par règle métier : un identifiant stable (`RM-001`, jamais réutilisé), la règle en une
phrase vérifiable, sa source (spec, ticket, texte de référence) et le test qui la couvre. Le test
cite l'identifiant, en commentaire ou dans son nom : c'est ce qui prouve la couverture, comme le
marqueur `req:` d'une exigence de spec.

Objectif annoncé : 100 % des règles couvertes. Le script `regles_metier.py` du module
`test-evidence` de la ferme liste les règles sans test, les tests cités introuvables et ceux qui ne
citent pas la règle ; il est informatif et sort toujours en 0. Pourquoi, comment l'adopter et des
exemples par stack : `examples/test-evidence/NOTE-INTENTION.md` de la ferme.

| ID | Règle | Source | Test |
|----|-------|--------|------|

<!-- Exemple de ligne, à recopier dans le tableau ci-dessus :
| RM-001 | Une commande de moins de 10 € paie la livraison | Spec F-012 | `tests/commande/test_livraison.py::test_petite_commande` |
Le test porte l'identifiant à côté de l'assertion : `# RM-001` ou `// RM-001`.
Plusieurs tests : les séparer par une virgule.
-->
