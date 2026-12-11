# Mise en phase de la documentation - 2026-12-11

Passe de cohérence d'ensemble après les livraisons parallèles du 2026-12-10 et du 2026-12-11
(F-008 à F-012, UX-011, UX-012, F-015 à F-017, F-019 à F-024, audits UX/UI, hook `pre-push`,
ADR 003 et 004). Base : `main` local `be553d6` (intégration de F-015, F-019, F-021, F-022, F-023
comprise). Docs seulement : aucun fichier de `src/` ni `e2e/` modifié.

## Corrections appliquées

| Fichier | Correction |
|---|---|
| `docs/ARCHITECTURE.md` | Arbre des contextes aligné sur `src/` : cas d'usage réels de `partie` (`creerPartie`, `appliquerAction`, `reprendrePartie`, `abandonner`, `enregistrerFin`) au lieu de `révélerMot`, `voter`… ; `mots/application` (`tirerPaire`, `creerChargeurCandidates`) ; `consulterHistorique` (inexistant) retiré ; `ReglagesMemorises`, `DepotJoueursMemorises`, `DepotPairesRecentes` ajoutés ; `partage/` complété (`Journal`, `MiseAJourApp`) ; `i18n/` et `ui/` décrits |
| `docs/ARCHITECTURE.md` | Pureté du domaine renvoyée à `scripts/validate_couches_convention.sh` ; relations entre contextes : imports par `index.ts` seulement, clé de joueur partagée, `sauvegarde` |
| `docs/ARCHITECTURE.md` | Machine à états réécrite : `Preparation` hors machine (non persistée), distribution par carte (F-010), `Designation` (F-015), test de victoire calculé (pas un état), cible du Vengeur éliminée sans désignation ; liste des écrans hors partie juste (pas d'écran « Joueurs » ; Règles, Sauvegarde, Réglages ajoutés) |
| `docs/ARCHITECTURE.md` | Flux de données : lancement par `creerPartie` avec filtre « Mots » ; distribution par carte |
| `docs/ARCHITECTURE.md` | Décisions : 5 contextes (Sauvegarde), banques FR 454 / EN 436, état d'interface réel (`useState`, `useReducer`, contextes), doublon Hébergement / Déploiement fusionné, « manuel tant que le dépôt n'existe pas » remplacé par l'approbation `production` du 2026-12-04, hook `pre-push` ajouté |
| `docs/ARCHITECTURE.md` | Conventions : clés de stockage séparées des horodatages, bornes (200, 50, 500), `revoteExAequo?` ajouté aux réglages mémorisés, convention « Clé de joueur » (ADR 003) |
| `docs/ARCHITECTURE.md` | Contraintes, intégrations, risques : confidentialité par carte retournée, banques FR et EN pré-cachées, en-têtes de sécurité, quota (200 parties, 500 paires) |
| `docs/ARCHITECTURE.md` | « Décisions reportées » : les 4 sujets ouverts depuis la conception étaient tranchés (ADR 001, 002) ; table refaite avec renvois ADR 001 à 004 |
| `docs/CONTEXT.md` | Glossaire : « Carte », « Paire perso », « Sauvegarde » ajoutés ; « Distribution », « Ordre de parole », « Vote », « Mot », « Rappel de sauvegarde » alignés sur le code |
| `docs/CONTEXT.md` | RG-3 réécrite : pas de OUI / NON à la distribution (« C'est moi » puis carte), confirmation seulement pour revoir son mot (F-001 Req-4, Req-13) |
| `docs/CONTEXT.md` | Arbitrages ouverts : les 8 choix délégués du 2026-12-10 marqués validés par l'utilisateur le 2026-12-11 ; égalité (2026-12-02) et cumul (2026-12-04) annotés de leurs amendements |
| `docs/backlog.md` | Note F-015 à F-024 réécrite (tous livrés, plus d'arbitrage `/architect` attendu pour F-023, plus de « e2e à exécuter ») ; points ouverts réunis en une liste unique ; Prettier marqué résolu (`be553d6`) |
| `docs/done.md` | NF-007 : limite d'approbation levée le 2026-12-04 ; UX-012 : constats 6, 9 à 12 traités le 2026-12-11 (`7251666`) ; F-019 : `retourAuVote` au lieu de `annulerTirage`, plus de « tirage » dans l'état `vote` ; titres séparés par une ligne vide |
| `docs/arbitrages-autonomes.md` | F-016 / F-017 et F-024 : « non commités » remplacé par les PR #5 et #6 fusionnées ; F-019 : `annulerTirage` signalé remplacé par `retourAuVote` ; titres séparés |
| `docs/adr/001-regles-du-jeu.md`, `003-…`, `004-…` | Détails délégués « à relire » marqués validés par l'utilisateur le 2026-12-11 |
| `docs/specs/README.md` | Index : statuts `TODO` / `DONE` remplacés par `Livré` (vocabulaire de `SPECS_CONVENTIONS.md`), ordre par ID, titre F-007 complété (Cupidon, cumul), note sur les items sans spec |

## Vérifié et trouvé sain

- Clés `undercover:*` de `docs/ARCHITECTURE.md` = clés des dépôts (`src/**/infrastructure/*.ts`,
  `src/ui/preferences.ts`, `src/partage/stockage/stockageVersionne.ts`).
- Chaque identifiant en backticks cité par les specs, l'architecture, le glossaire et les ADR
  existe dans `src/` ou `e2e/` (sauf les cas listés plus bas) ; chaque test cité
  `fichier::nom` par les specs et `docs/specs/critical-flows.md` existe.
- Liens `adr/*.md` de l'architecture et chemins de `docs/specs/README.md` valides.
- Banques : 454 paires FR, 436 EN (comptées dans les JSON).
- Conventions `couches`, `tracabilite`, `e2e`, `i18n_parity` : vertes après les changements.

## Dérives specs ↔ code signalées (hors périmètre : `/product-spec`)

1. `docs/specs/details/METIER/F-001-partie-complete.spec.md:339` et `:342` : le diagramme garde
   « confirmer identité / révéler / masquer » et `Vote --> Elimination: confirmer` ; le code
   distribue par carte (F-010, UX-011) et passe par l'état `designation` (F-015).
2. `F-001-partie-complete.spec.md:361` : port `BanqueDeMots` inexistant (le code injecte
   `chargerCandidates` / `creerChargeurCandidates`). `:98-99` : « F-002, ensemble vide tant
   qu'elle n'est pas livrée », périmé.
3. `docs/specs/details/METIER/F-019-revote-ex-aequo.spec.md:168-173` : état `Tirage` avec OUI /
   NON ; depuis F-015, le tirage désigne directement (`vote.tirage` supprimé).
4. `docs/specs/details/METIER/F-004-classement.spec.md:24` : « statistiques par rôle » hors
   périmètre, livrées depuis par F-021 (fiche joueur).
5. En-têtes `status: DONE` (F-001, F-007, F-015 à F-024, ligne 7) au lieu de `Livré`
   (`SPECS_CONVENTIONS.md:56`).
6. F-015, F-016, F-017, F-019, F-021, F-022, F-023, F-024 : Contexte « à relire par
   l'utilisateur » et Notes « Choix par défaut de l'agent, à confirmer » ; validés le 2026-12-11.
7. `docs/adr/001-regles-du-jeu.md:19` : « Révélation du mot après la confirmation « Je confirme,
   je suis bien <nom> » » ; la spec F-001 Req-4 (décision du 2026-12-03) l'a retirée de la
   distribution (`/architect` pour amender l'ADR).

## Hors périmètre, à signaler

- Pas de `README.md` à la racine ; `AGENTS.md` ne l'exige pas, le skill `docs-update` le prévoit
  (features, installation, commandes).
- `AGENTS.md` (hors dépôt) : la Structure omet le contexte `src/sauvegarde/` ; les commandes ne
  citent pas `npm run verifier` ni le hook `pre-push`.

- **Confiance** : haute pour l'architecture, le glossaire et le suivi (relus contre le code) ;
  moyenne pour les dérives des specs (contrôle par identifiants et sections amendées, specs F-001
  et F-007 non relues ligne à ligne).
- **Risques résiduels** : dérives de comportement non nommées par un identifiant dans les longues
  specs (F-001, F-007, F-020) ; passage vert des e2e de l'intégration non constaté.
- **Non vérifié** : lint, tests unitaires et build non lancés (docs seulement, aucun extrait de code
  modifié, `node_modules` absent du worktree) ; scénarios Gherkin des specs non rejoués.
