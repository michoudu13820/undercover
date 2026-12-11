# Handover - backlog en cours (2026-12-11)

- **Branche courante** : `main` (PR #6 / F-024 fusionnée le 2026-12-11 sur ordre de l'utilisateur ;
  branches fusionnées supprimées en local et sur GitHub).
- **Branche locale non poussée** : `chore/hook-pre-push-suppressions` (`32c07bc`) - le hook ne
  vérifie plus rien pour une suppression de branche distante ; à livrer sur ordre.

## Règle (recadrage utilisateur du 2026-12-11)
Aucun déploiement Netlify sans ordre explicite de l'utilisateur, à chaque fois : **ouvrir une PR =
deploy preview**, **fusionner dans `main` = job de production**. Commit local ou push de branche
sans PR seulement ; demander avant toute PR, tout merge, toute approbation.

## État des déploiements
- Aucun déploiement de production n'a eu lieu : runs `main` 48652686031 et 48730019281 en attente
  d'approbation (« Review deployments »), 48663035709 annulé.
- Deploy previews Netlify déjà faits : PR #3, #4, #5.

## Reste à faire (specs validées, `docs/arbitrages-autonomes.md`)
F-019, F-015, F-023, F-021, F-022, puis constats 🟡 6, 9, 10, 11, 12 de
`docs/audits/2026-12-10-ux-ui.md`. Pour chacun : branche, agent `tdd`,
`VERIF_E2E=1 sh scripts/verifier_avant_push.sh`, commit local ; PR et merge **sur ordre seulement**.

## À relire par l'utilisateur
`docs/audits/2026-12-11-etiquetage-banques.md` (20 étiquettes douteuses).
