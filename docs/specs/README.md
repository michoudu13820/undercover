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
| F-001 | Jouer une partie complète | Metier | `details/METIER/F-001-partie-complete.spec.md` | Livré |
| F-002 | Paires de mots perso | Metier | `details/METIER/F-002-paires-perso.spec.md` | Livré |
| F-003 | Historique des parties | Metier | `details/METIER/F-003-historique.spec.md` | Livré |
| F-004 | Classement | Metier | `details/METIER/F-004-classement.spec.md` | Livré |
| F-007 | Rôles spéciaux (Fantôme, Vengeur, Justicier) | Metier | `details/METIER/F-007-roles-speciaux.spec.md` | Livré |
| F-020 | Bilan de soirée | Metier | `details/METIER/F-020-bilan-de-soiree.spec.md` | TODO |
| NF-002 | PWA hors ligne et mise à jour (avec F-005) | Technique | `details/TECHNIQUE/NF-002-pwa-hors-ligne-mise-a-jour.spec.md` | Livré |
| NF-003 | Stockage persistant | Technique | `details/TECHNIQUE/NF-003-stockage-persistant.spec.md` | Livré |
| NF-004 | Interface et banque de mots EN | Technique | `details/TECHNIQUE/NF-004-banque-en.spec.md` | Livré |
| NF-005 | Sauvegarde export / import | Technique | `details/TECHNIQUE/NF-005-export-import.spec.md` | Livré |
