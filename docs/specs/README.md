# Specs — Undercover

Index des spécifications fonctionnelles détaillées, maintenu par l'agent `product-owner`
(voir `.claude/agents/product-owner.md`).

- **Format et organisation** : `SPECS_CONVENTIONS.md`
- **Squelette d'une spec** : `details/_TEMPLATE.spec.md`
- **Règles métier** (facultatif) : `regles-metier.md`, un identifiant par règle et le test qui la
  couvre.
- Chaque feature a une fiche `details/<CATEGORIE>/<ID>-<slug>.spec.md` (`ID` = code backlog).
- La section `## Scénarios` (Given/When/Then) de chaque fiche est vérifiable contre le code réel
  via `/spec-drift`.

## Index

| ID | Titre | Catégorie | Fichier | Statut |
|---|---|---|---|---|
| F-001 | Jouer une partie complète | Metier | `details/METIER/F-001-partie-complete.spec.md` | TODO |
