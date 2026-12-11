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
| F-007 | Rôles spéciaux (Fantôme, Vengeur, Justicier ; Cupidon F-011, cumul F-012) | Metier | `details/METIER/F-007-roles-speciaux.spec.md` | Livré |
| F-015 | Vote : désigner puis révéler | Metier | `details/METIER/F-015-designer-puis-reveler.spec.md` | Livré |
| F-016 | Catégories et niveaux des paires | Metier | `details/METIER/F-016-categories-niveaux.spec.md` | Livré |
| F-017 | Seulement mes paires | Metier | `details/METIER/F-017-seulement-mes-paires.spec.md` | Livré |
| F-019 | Revote entre les ex aequo | Metier | `details/METIER/F-019-revote-ex-aequo.spec.md` | Livré |
| F-020 | Bilan de soirée | Metier | `details/METIER/F-020-bilan-de-soiree.spec.md` | Livré |
| F-021 | Statistiques et titres par joueur | Metier | `details/METIER/F-021-statistiques-titres-joueur.spec.md` | Livré |
| F-022 | Écran Réglages | Metier | `details/METIER/F-022-ecran-reglages.spec.md` | Livré |
| F-023 | Renommer / fusionner un joueur | Metier | `details/METIER/F-023-renommer-fusionner-joueur.spec.md` | Livré |
| F-024 | Protéger l'historique et installer l'app | Metier | `details/METIER/F-024-proteger-historique-installer.spec.md` | Livré |
| F-025 | Version de l'application et journal des versions | Metier | `details/METIER/F-025-version-et-changelog.spec.md` | Livré |
| F-026 | Polices « enquête » (Black Ops One, Stardos Stencil) | Metier | `details/METIER/F-026-polices-enquete.spec.md` | Livré |
| NF-002 | PWA hors ligne et mise à jour (avec F-005) | Technique | `details/TECHNIQUE/NF-002-pwa-hors-ligne-mise-a-jour.spec.md` | Livré |
| NF-003 | Stockage persistant | Technique | `details/TECHNIQUE/NF-003-stockage-persistant.spec.md` | Livré |
| NF-004 | Interface et banque de mots EN | Technique | `details/TECHNIQUE/NF-004-banque-en.spec.md` | Livré |
| NF-005 | Sauvegarde export / import | Technique | `details/TECHNIQUE/NF-005-export-import.spec.md` | Livré |

Statuts selon `SPECS_CONVENTIONS.md` (`TODO`, `In Progress`, `Livré`) ; vérifié le 2026-12-11
contre `docs/backlog.md` : toutes les specs sont livrées. Les items livrés sans spec détaillée
ont une story dans `stories/` (F-008 à F-012, UX-001 à UX-011, NF-001, NF-006, NF-007) ou une
fiche dans `proposals/` (F-005, F-006) ; UX-012 et SEC-001 n'ont que leur détail dans
`docs/done.md`.
