# Done — Undercover

Détail des items livrés. La table de suivi (ID, priorité, statut) reste dans `docs/backlog.md` ;
ce fichier archive pour chaque item ce qui a été fait (fichiers/tests clés, limites assumées),
retiré de `docs/backlog.md` à la clôture pour garder la table consultable rapidement — voir
« Clôture d'un item », étape 4 de `.claude/skills/backlog-refinement/SKILL.md`.

---

## NF-001 - Scaffold du projet (livré le 2026-12-02)

- Story : `docs/specs/stories/NF-001-scaffold.story.md` ; rapport `docs/audits/2026-12-02-tdd.md`.
- Vite + React 19 + TypeScript strict, Vitest, Playwright (Chromium, WebKit), oxlint (posé par create-vite, au lieu d'ESLint : choix utilisateur), Prettier.
- i18n FR/EN (`src/i18n/`), tokens et topbar langue/thème (`src/ui/`), ports Horloge/Aleatoire/Journal et stockage versionné à lecture tolérante (`src/partage/`), écran d'accueil.
- Limites : bouton « Nouvelle partie » sans effet jusqu'à F-001-1 ; corrélation du journal toujours `app` hors partie.

## NF-006 - Banque intégrée et tirage sans répétition récente (livré le 2026-12-02)

- Story : `docs/specs/stories/NF-006-banque-mots.story.md`.
- 337 paires FR (`src/mots/infrastructure/banque-fr.json`), chargées en lazy ; test de validité (plus de 200, sans doublon, 2 mots distincts de 1 à 30 caractères).
- Identifiant de paire normalisé (`src/mots/domain/paireDeMots.ts`), tirage sans répétition récente (`banqueDeMots.ts`), dépôt `undercover:pairesRecentes` limité à 50, cas d'usage `tirerPaire` journalisant l'échec ; contrat public `src/mots/index.ts`.
- Banque relue par l'utilisateur le 2026-12-02 (337 paires après retouches) ; `index.ts` (réexports) absent du rapport de couverture.
