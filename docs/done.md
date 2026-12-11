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

## F-001 - Jouer une partie complète (livré le 2026-12-03)

- Spec : `docs/specs/details/METIER/F-001-partie-complete.spec.md` ; stories F-001-1 à F-001-6
  (`docs/specs/stories/F-001-*.story.md`) ; revues `docs/audits/2026-12-03-review*.md`.
- Préparation (3 à 20 joueurs, liste mémorisée, répartition réglable), distribution par cartes
  face cachée choisies par chaque joueur (le mot n'est dans le DOM que carte retournée, masquage en
  arrière-plan), tour de parole en cartes numérotées (revoir son mot après confirmation), vote en
  cartes avec égalité tirée au sort, élimination, devinette de Mr. White, fin avec points (barème
  pur de `classement`), résultat dans l'historique (200 parties, sans doublon, quota : réessayer
  ou continuer sans enregistrer), « Rejouer » avec les mêmes joueurs et la même répartition.
- Reprise exacte à chaque état après fermeture, donnée corrompue mise de côté ; abandon confirmé
  dans tout état sauf la fin.
- Interface mobile first (retours utilisateur du 2026-12-03) : cartes 3 par rangée, carte
  retournée en surbrillance par-dessus l'écran, chaque écran repart en haut ; icône d'espion (F-006).
- Tests clés : `src/ui/ecrans/*.test.tsx`, `src/ui/Reprise.test.tsx`, `src/partie/**/*.test.ts`,
  e2e `e2e/distribution.spec.ts` (Chromium, WebKit).
- Limites : masquage sur `visibilitychange` non vérifié sur un vrai Safari iOS ; écrans
  Historique et Classement livrés ensuite (F-003, F-004, 2026-12-04).

## NF-002 - PWA installable et hors ligne (livré le 2026-12-03)

- Spec : `docs/specs/details/TECHNIQUE/NF-002-pwa-hors-ligne-mise-a-jour.spec.md` ; gate
  `docs/specs/gates/NF-002-gate.md`.
- `vite-plugin-pwa` 2.0.0 (dépendance acceptée par l'utilisateur) : manifest (nom, plein écran,
  portrait, icônes 192/512 dont maskable tirées de l'icône d'espion), service worker Workbox
  pré-cachant app shell, banque de mots et icônes ; jouable hors ligne après une première visite.
- Tests : `e2e/pwa.spec.ts` sur le build de production (`vite preview`, projet Playwright « pwa »).
- Limites : e2e du hors ligne sur Chromium seulement ; `npm audit` : 4 alertes modérées dans les
  dépendances de build de Workbox (`glob`, `minimatch`), non livrées au navigateur.

## F-005 - Mise à jour automatique de l'app installée (livré le 2026-12-03)

- Spec : NF-002 Req-3 ; gate `docs/specs/gates/F-005-gate.md`.
- Port `MiseAJourApp` (`src/partage/miseAJour.ts`), adaptateur service worker
  (`src/partage/miseAJourServiceWorker.ts`) : nouvelle version cherchée à l'ouverture et au retour
  au premier plan, appliquée par `src/ui/App.tsx` sur l'accueil seulement (jamais en partie, ni sur
  la préparation ou la fin) ; aucune réinstallation.
- Tests : `src/ui/MiseAJour.test.tsx`, `src/partage/miseAJourServiceWorker.test.ts`.
- Limite : remplacement d'une version installée non rejoué de bout en bout (deux builds successifs).

## SEC-001 - En-têtes de sécurité et cache (livré le 2026-12-03)

- `netlify.toml` : build et publication, CSP `default-src 'self'` sans `unsafe-*`, nosniff,
  `Referrer-Policy: no-referrer`, `Permissions-Policy`, `sw.js` et manifest en `no-cache`,
  `/assets/*` immuables ; gate `docs/specs/gates/SEC-001-gate.md`.
- Tests : `e2e/pwa.spec.ts` (en-têtes lus dans `netlify.toml` ; partie jouée sous cette CSP,
  aucune violation - test vu échouer avec `default-src 'none'`).
- Limite : en-têtes réellement servis par Netlify à vérifier après le premier déploiement
  (`scripts/smoke_post_deploiement.sh`).

## UX-001 à UX-010 - Corrections de l'audit UX/UI (livré le 2026-12-03)

- Audit `docs/audits/2026-12-03-ux-ui.md` ; une story par constat (`docs/specs/stories/UX-0*.story.md`).
- Fin en cartes, gagnants d'abord, mots une seule fois (UX-001, UX-010) ; actions collées en bas
  de la fin et de la préparation (UX-002, UX-003, préparation quittée par « Retour » seul) ; cartes
  prises lisibles, contraste ≥ 4,5:1 (UX-004) ; élimination sur une grande carte (UX-005) ; règles
  du jeu depuis l'accueil (UX-006) ; filigrane discret sur les cartes à texte (UX-007) ; « Égalité »
  visible sans défiler, consigne et retour en haut (UX-008, UX-009).
- Tests : `e2e/ergonomie.spec.ts` (360 × 640, Chromium, WebKit), `src/ui/ecrans/Fin.test.tsx`,
  `src/ui/ecrans/Regles.test.tsx`, `src/ui/ecrans/TourDeVote.test.tsx`.
- Limite : vérifié en navigateur de bureau au format téléphone, pas sur un vrai téléphone.

## F-003 - Écran Historique des parties (livré le 2026-12-04)

- Spec : `docs/specs/details/METIER/F-003-historique.spec.md`.
- Accueil → « Historique » : parties en cartes, la plus récente d'abord (date, camp gagnant, mots,
  nombre de joueurs) ; détail identique à l'écran de fin (`src/ui/composants/DetailResultat.tsx`) ;
  effacement confirmé (`effacerHistorique`), échec d'écriture signalé.
- Tests : `src/ui/ecrans/Historique.test.tsx`, `src/historique/application/effacerHistorique.test.ts`,
  e2e `e2e/ecrans-hors-partie.spec.ts`.

## F-004 - Écran Classement (livré le 2026-12-04)

- Spec : `docs/specs/details/METIER/F-004-classement.spec.md`.
- `calculerClassement` (pur, `src/classement/domain/classement.ts`) : points cumulés par joueur,
  même nom sans casse ni accents, tri points → victoires → nom, rangs ex aequo ; réinitialisé en
  effaçant l'historique.
- Tests : `src/classement/domain/classement.test.ts`, `src/ui/ecrans/Classement.test.tsx`, e2e.

## F-002 - Paires de mots perso (livré le 2026-12-04)

- Spec : `docs/specs/details/METIER/F-002-paires-perso.spec.md`.
- Écran « Mes paires » : ajout validé (vide, 30 caractères, mots identiques, doublon, 500 au plus),
  retrait ; `undercover:pairesPerso` ; tirage banque + paires perso sans doublon
  (`creerChargeurCandidates`), paires perso suffisantes si la banque est indisponible.
- Tests : `src/mots/**/pairesPerso*.test.ts`, `chargerCandidates.test.ts`,
  `src/ui/ecrans/MesPaires.test.tsx`, e2e.

## NF-003 - Stockage persistant (livré le 2026-12-04)

- Spec : `docs/specs/details/TECHNIQUE/NF-003-stockage-persistant.spec.md`.
- `navigator.storage.persist()` demandé après la première partie enregistrée de la session
  (`src/partage/stockagePersistant.ts`), seulement si le stockage n'est pas déjà persistant.
- Limite : effet réel (accordé ou non) laissé au navigateur, non vérifiable en test.

## NF-005 - Sauvegarde : export / import JSON (livré le 2026-12-04)

- Spec : `docs/specs/details/TECHNIQUE/NF-005-export-import.spec.md`.
- Écran « Sauvegarde » : export `undercover-sauvegarde-<date>.json` (historique + paires perso),
  import fusionné sans doublon et borné ; fichier > 1 Mo ou non conforme refusé sans rien écrire
  (contexte `src/sauvegarde/`).
- Tests : `src/sauvegarde/**/*.test.ts`, `src/ui/ecrans/Sauvegarde.test.tsx`,
  `src/ui/telechargement.test.ts`, e2e export puis import (Chromium, WebKit).
- Limite : téléchargement sous la CSP de production non rejoué en e2e (projet « pwa »).

## NF-004 - Jouer en anglais (livré le 2026-12-04)

- Spec : `docs/specs/details/TECHNIQUE/NF-004-banque-en.spec.md`.
- Interface EN déjà livrée au fil de l'eau ; banque EN de 317 paires originales
  (`src/mots/infrastructure/banque-en.json`), tirée quand la langue active est l'anglais.
- Tests : `src/mots/infrastructure/banqueIntegree.test.ts`, e2e partie en anglais.
- Limite : banque EN non relue par un anglophone.

## NF-007 - CI GitHub Actions et déploiement Netlify (livré le 2026-12-04)

- Story : `docs/specs/stories/NF-007-ci-github-actions.story.md` ; pipeline `.github/workflows/ci.yml`.
- Dépôt public https://github.com/michoudu13820/undercover ; secrets `NETLIFY_AUTH_TOKEN` et
  `NETLIFY_SITE_ID`. Un push sur `main` lance les contrôles puis déploie en production et lance le
  smoke ; une PR du dépôt déploie un preview `pr-<n>`.
- Correctif en route : conventions lancées par `bash` (le `sh` d'Ubuntu est dash).
- Fichiers de la ferme agentique retirés du dépôt et de son historique (`.gitignore`).
- Limite à la livraison : un push sur `main` partait en production sans approbation manuelle ;
  levée le 2026-12-04 (environnement GitHub `production` à approbation requise, `AGENTS.md`).

## F-007 - Rôles spéciaux : Fantôme, Vengeur, Justicier (livré le 2026-12-04)

- Spec : `docs/specs/details/METIER/F-007-roles-speciaux.spec.md` ; stories F-007-1, F-007-2,
  F-007-3 ; règles et forme des données : `docs/adr/002-roles-speciaux.md` (16 questions tranchées
  par l'utilisateur, recommandations retenues).
- Préparation : interrupteur « Ajouter des rôles spéciaux », trois cases cochées par défaut une fois
  activé. Rôles posés au hasard sur les cartes (`src/partie/domain/roleSpecial.ts`), découverts avec
  le mot ; Justicier qui tranche les égalités (état `vote.exAequo`), Vengeur qui peut éliminer à son
  élimination (nouvel état et écran `Vengeance`), Fantôme rappelé au vote ; rôle spécial révélé à
  l'élimination et à la fin, gardé dans l'historique ; « Rejouer » reprend les rôles retenus ;
  écran « Règles du jeu » complété (FR, EN).
- Tests : `src/partie/domain/roleSpecial.test.ts`, `partieRolesSpeciaux.test.ts`,
  `preparationRolesSpeciaux.test.ts`, `src/ui/RolesSpeciaux.test.tsx`, e2e
  `e2e/roles-speciaux.spec.ts` (Chromium, WebKit).
- Limites : le vote du Fantôme reste une règle orale (l'app ne compte pas les voix) ; e2e écrit
  après le code (jamais vu rouge) ; aucun essai sur un vrai téléphone.

## F-008, UX-011, F-009, F-010 - Répartition conseillée, pop-up du joueur, premier à parler, ordre de distribution (livrés le 2026-12-07)

- Stories : `docs/specs/stories/F-008-repartition-recommandee.story.md`,
  `UX-011-distribution-prenom-en-grand.story.md`, `F-009-premier-a-parler.story.md`,
  `F-010-ordre-distribution-aleatoire.story.md` ; spec F-001 Req-2, Req-4, Req-5 amendées ; RG-1 et
  RG-4 (`docs/CONTEXT.md`) et ADR 001 réécrites.
- F-008 : plus de Civils que d'infiltrés devient un conseil (`repartitionDesequilibree`) ; restent
  bloquants au moins 1 infiltré et au moins 2 Civils (`auMoinsDeuxCivils`, « + » plafonné par
  `peutAjouterInfiltre`).
- UX-011 : pop-up modale `AnnonceJoueur` (prénom en grand, « C'est moi »), à chaque joueur et à
  l'ouverture de l'écran ; cartes inactives tant qu'elle est ouverte ; état d'interface, non
  enregistré.
- F-009 : `voisinDeGauche` ouvre chaque tour après le 1er (joueur en vie suivant l'éliminé au vote,
  Mr. White compris, compté depuis le Vengeur après une vengeance) ; `tirerPremier` ne sert plus
  qu'au 1er tour ; règles du jeu de l'app mises à jour (FR, EN).
- F-010 : `tirerOrdreDistribution` (Fisher-Yates, tiré en dernier au lancement), enregistré dans
  `Partie.ordreDistribution`, validé par le dépôt ; partie d'avant F-010 distribuée dans l'ordre de
  la liste.
- Tests : unitaires du domaine et des écrans, e2e `e2e/distribution.spec.ts` (Chromium, WebKit) ;
  aides e2e partagées `e2e/distribution-aides.ts`.
- Limites : aucun essai sur un vrai téléphone ; la consigne sous la pop-up garde le prénom
  (« Au tour de <prénom> : choisis une carte ») plutôt que « Choisis une carte » seul.

## F-011 - Rôle spécial Cupidon (livré le 2026-12-07)

- Story : `docs/specs/stories/F-011-cupidon.story.md` ; spec F-007 Req-12 ; ADR 002 amendé ;
  arbitrages dans `docs/CONTEXT.md`. Gate : `docs/specs/gates/F-011-gate.md`.
- Domaine : `'cupidon'` posé sur 2 cartes (`placerRolesSpeciaux`), lié = joueur de l'autre carte
  (`lieDe`), `cartesARoleSpecial` ; `suiteDeLElimination` enchaîne lié emporté (`parDestin`),
  vengeance, test de victoire (`src/partie/domain/partie.ts`) ; raison
  `rolesSpeciauxTropNombreux` à la préparation.
- Stockage et contrat : `parDestin` et `'cupidon'` acceptés par les gardes de la partie en cours,
  de l'historique (import compris) et des réglages mémorisés ; lecture tolérante, sans migration.
- Écrans : carte et tuile (lié connu ou inconnu), élimination par le destin, fin et historique,
  règles du jeu FR/EN.
- Tests : `src/partie/domain/cupidon.test.ts`, `src/ui/Cupidon.test.tsx`, e2e
  `e2e/roles-speciaux.spec.ts::partie avec Cupidon`.
- Limites : un seul rôle spécial par joueur (cumul = F-012) ; activer les rôles spéciaux coche
  aussi Cupidon, donc à 3 ou 4 joueurs « Lancer » reste bloqué tant qu'on n'a pas décoché un rôle.

## F-012 - Option « Cumuler les rôles spéciaux » (livré le 2026-12-07)

- Story : `docs/specs/stories/F-012-cumul-roles-speciaux.story.md` ; spec F-007 Req-13 ; ADR 002
  amendé ; arbitrages dans `docs/CONTEXT.md`. Gate : `docs/specs/gates/F-012-gate.md`.
- Domaine : `placerRolesSpeciaux(..., cumul)`, `Carte.autresRolesSpeciaux`, accesseurs
  `rolesDeCarte`, `rolesSpeciauxDe`, `aLeRoleSpecial`, `rolesSpeciauxReveles` (remplacent
  `roleSpecialDe` / `roleSpecialRevele`) ; suite d'élimination : vengeance, puis liés du tour
  (`emporterLiesOuTester`), puis victoire.
- Préparation : case « Cumuler les rôles spéciaux » (`basculerCumul`), mémorisée, reprise par
  « Rejouer » (`cumulRolesSpeciaux` dans la partie, le résultat et les réglages).
- Écrans : carte, tuile, vote, élimination et fin à plusieurs rôles ; règles du jeu FR/EN.
- Tests : `src/partie/domain/cumul.test.ts`, `src/ui/CumulRoles.test.tsx`, e2e
  `e2e/roles-speciaux.spec.ts::partie aux rôles cumulés`.

## UX-012 et finitions de l'audit UX/UI du 2026-12-10 (livré le 2026-12-10)

- Audit : `docs/audits/2026-12-10-ux-ui.md`, constats 1 (UX-012, 🟠), 2, 3, 4, 5, 7 et 8 (🟡).
- UX-012 : à l'égalité, « Annuler » et « Tirer au sort » / « Le Justicier tranche » dans une barre
  fixe en bas, la raison du refus au-dessus ; consigne du vote masquée pendant l'égalité et le
  choix du Justicier (`src/ui/ecrans/Vote.tsx`). Raison au vouvoiement (« Sélectionnez au moins
  2 joueurs »), comme la consigne voisine ; EN inchangé.
- Vote : au-delà de 6 joueurs, cartes basses (`.cibles--compactes`, 72 px) : « Égalité » à
  l'écran jusqu'à 9 joueurs à 360 × 640.
- Prénoms des tuiles, cartes de vote et de fin coupés aux espaces et traits d'union
  (`overflow-wrap: break-word`) ; face revue d'une tuile au corps et au poids de la carte de
  distribution ; « Retirer » de Mes paires d'un seul tenant ; à l'activation des rôles spéciaux,
  la case « Cumuler » amenée au-dessus de la barre fixe (`amenerAuDessusDe`, `src/ui/defilement.ts`).
- Tests : `src/ui/ecrans/TourDeVote.test.tsx`, `src/ui/RolesSpeciaux.test.tsx`,
  `src/ui/defilement.test.ts`, e2e `e2e/ergonomie.spec.ts` (section « audit 2026-12-10 »,
  Chromium et WebKit, vus rouges avant le correctif).
- Limites : constats 6, 9, 10, 11 et 12 de l'audit traités ensuite, le 2026-12-11 (`7251666`, avec
  F-022 ; choix dans `docs/arbitrages-autonomes.md`) ; pas de césure automatique
  (`hyphens`) : un mot seul plus large que la carte se coupe encore au milieu ; aucun essai sur un
  vrai téléphone ni avec une police système agrandie.

## F-020 - Bilan de soirée (livré le 2026-12-10)

- Spec : `docs/specs/details/METIER/F-020-bilan-de-soiree.spec.md` (choix validés par
  l'utilisateur le 2026-12-10, choix d'implémentation dans ses Notes).
- Domaine pur (`src/classement/domain/`) : `partiesDeLaSoireeEnCours` (tri par date, pause de 6 h
  au plus, borne incluse, date future ramenée à l'instant courant, date non ISO ignorée),
  `faitsMarquants` (meilleur infiltré, plus longue série sur les parties du joueur, Mr. White
  devin ; seuils 1, 2, 1 ; ex aequo dans l'ordre du classement), `bilanDeSoiree` sur
  `calculerClassement` ; aucun stockage nouveau, contrat `ResultatDePartie` inchangé.
- Écran Classement : onglets « Ce soir » / « Depuis toujours » (rôle d'onglet, état sélectionné,
  trait épais), ouvert sur « Ce soir » s'il y a une soirée en cours ; podium au rang écrit
  (« 1er », « 2e », « 3e »), suite du classement, faits marquants ; état vide avec lien vers
  « Depuis toujours ».
- Raccourci « Bilan de la soirée » sur la fin (résultat enregistré) et la préparation, masqué sans
  soirée en cours, inactif pendant un lancement ; le bilan se superpose à l'écran quitté sans le
  démonter : « Retour à la partie » ou le retour du système le retrouvent intact.
- Textes FR / EN (24 clés par catalogue).
- Tests : `src/classement/domain/soiree.test.ts`, `src/classement/domain/faitsMarquants.test.ts`,
  `src/ui/ecrans/Classement.test.tsx`, `src/ui/BilanDeSoiree.test.tsx`, e2e
  `e2e/ecrans-hors-partie.spec.ts::soirée de deux parties` (Chromium, WebKit).

## F-017 - Seulement mes paires (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-017-seulement-mes-paires.spec.md` (choix de l'agent à
  relire : `docs/arbitrages-autonomes.md`) ; ADR 004.
- Case « Seulement mes paires » dans la section « Mots » de la préparation : compte des paires
  perso, désactivée avec sa raison sans paire perso (option mémorisée alors affichée décochée et
  ignorée), information quand toutes les paires perso ont été jouées récemment (le cycle
  recommence), filtres F-016 désactivés et conservés.
- Tirage : `chargerCandidates(reglages)` rend les paires perso seules sans charger la banque ;
  option mémorisée (`ReglagesMemorises.seulementMesPaires?`) et reprise par « Rejouer » ; « Rejouer »
  sans paire perso refusé avec un message dédié.
- Tests : `src/mots/domain/filtreDePaires.test.ts`, `src/mots/application/chargerCandidates.test.ts`,
  `src/partie/domain/preparationMots.test.ts`, `src/ui/SectionMots.test.tsx`, e2e
  `e2e/mots.spec.ts` (Chromium, WebKit).

## F-016 - Catégories et niveaux des paires (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-016-categories-niveaux.spec.md` ; ADR 004 ; étiquetage à
  relire : `docs/audits/2026-12-11-etiquetage-banques.md`.
- Banques au format `{"mots": [a, b], "categorie", "niveau"}` : FR 454 paires (337 + 117), EN 436
  (317 + 119), identifiants des paires existantes inchangés (paires récentes valides), 11
  catégories et 3 niveaux, minimums (15 par catégorie, 60 par niveau) et poids (< 40 Ko) vérifiés
  par test ; chunks pré-cachés (`banque-fr` 33 Ko, `banque-en` 31 Ko).
- Domaine pur `src/mots/domain/filtreDePaires.ts` : constantes, `filtrerPaires`,
  `candidatesDuTirage`, `raisonTirageImpossible`, lecture tolérante `lireFiltre` ;
  `PaireDeMots.categorie?` / `niveau?`.
- Préparation : section « Mots » repliée (résumé et compte), cases des catégories avec « Tout
  cocher » / « Tout décocher », niveau en radios, compte `aria-live`, raisons de « Lancer » (aucune
  catégorie, 0 paire), banque chargée dès l'ouverture (« … », échec journalisé → « Banque de mots
  indisponible »), rechargée au changement de langue ; filtres mémorisés et repris par « Rejouer ».
- Textes FR / EN : 40 clés par catalogue (F-016 et F-017).
- Tests : `src/mots/infrastructure/banqueIntegree.test.ts`, `src/mots/domain/filtreDePaires.test.ts`,
  `src/historique/infrastructure/depotJoueursMemorises.test.ts`, `src/ui/SectionMots.test.tsx`,
  e2e `e2e/mots.spec.ts` (Chromium, WebKit).

## F-026 - Polices « enquête » (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-026-polices-enquete.spec.md` (choix de l'agent en Notes).
- Polices auto-hébergées, sous-ensemble latin de Google Fonts, SIL OFL 1.1 (licence à côté) :
  `src/assets/fonts/black-ops-one/` (400, 31 Ko) et `src/assets/fonts/stardos-stencil/` (700,
  14 Ko), 45 Ko au total ; aucune dépendance npm, CSP `font-src 'self'` inchangée.
- `src/styles/tokens.css` : deux `@font-face` (`swap`, `unicode-range`), jetons `--font-titre` et
  `--font-tampon` (repli `--font-sans`). `src/styles/app.css` : Black Ops One sur les titres
  d'écran, le mot secret et le rôle révélé (`font-synthesis: none`, gras gardé pour le repli) ;
  tampons Stardos Stencil (capitales CSS, bordure `currentColor`, statiques) pour « Gagnant »,
  « Éliminé… », l'origine de la désignation et les badges de rôle spécial ; « Gagnant » et
  « Éliminé… » inclinés de −2° ; `.carte-fin__speciaux` passe de `xs` à `sm`.
- Mot de plus de 12 caractères : classe `carte__mot--long` posée par `FaceCarte`
  (`--font-size-lg`, coupé dans le mot). `vite.config.ts` : `woff2` pré-caché.
- Crédits dans `README.md`.
- Tests : `src/styles/polices.test.ts`, `src/ui/PolicesEnquete.test.tsx`, e2e
  `e2e/polices.spec.ts` (Chromium, WebKit) et `e2e/pwa.spec.ts` (hors ligne).
- Limites : rendu des polices non vérifié sur appareils réels (Safari iOS, Chrome Android).

## F-024 - Protéger l'historique et installer l'app (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-024-proteger-historique-installer.spec.md` (choix de l'agent
  à relire : `docs/arbitrages-autonomes.md`).
- Port `Installation` (`src/partage/installation.ts`), adaptateur `installationNavigateur.ts` créé
  dans `main.tsx` avant le rendu : `beforeinstallprompt` capté (`preventDefault`), invite native
  unique, `appinstalled`, `display-mode: standalone` / `navigator.standalone`, consigne selon
  l'agent utilisateur (iOS et iPad en site de bureau, Firefox Android, générique).
- Bouton « Installer l'app » sur l'accueil (sous les autres) et l'écran Sauvegarde, masqué une fois
  l'app installée ; feuilles de consigne en dialogue modal (SVG maison décoratifs, focus piégé,
  Échap, « Fermer », retour du système), focus rendu au bouton.
- Rappel de sauvegarde (domaine pur `src/sauvegarde/domain/protection.ts`) : bandeau `role="status"`
  sur l'accueil après 10 parties datées après le dernier export, « Exporter » / « Plus tard »
  (report de 10 parties) ; dépôt `undercover:protection`, écriture refusée journalisée
  `protection.memoriser`.
- Écran Sauvegarde : dernière sauvegarde, app installée, stockage protégé (`estPersistant()` ajouté
  au port NF-003, « inconnu » si absent ou en erreur) ; « Exporter d'abord » dans la confirmation
  d'effacement de l'historique. Textes FR / EN : 22 clés par catalogue.
- Tests : `src/partage/installationNavigateur.test.ts`, `src/partage/stockagePersistant.test.ts`,
  `src/sauvegarde/domain/protection.test.ts`, `src/sauvegarde/application/protection.test.ts`,
  `src/ui/Installation.test.tsx`, `src/ui/RappelSauvegarde.test.tsx`,
  `src/ui/ecrans/Sauvegarde.test.tsx`, `src/ui/ecrans/Historique.test.tsx`, e2e
  `e2e/installation.spec.ts` (Chromium, WebKit ; invite native simulée).
- Limites : l'invite native et la consigne iOS restent à vérifier sur un Android et un iPhone
  réels ; la date du dernier export marque l'appui, pas la conservation du fichier.

## F-019 - Revote entre les ex aequo (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-019-revote-ex-aequo.spec.md` (ADR 001 amendée, RG-5 ; choix
  de l'agent : `docs/arbitrages-autonomes.md`).
- Domaine : `Partie.revoteExAequo?: true` (option fixée au lancement, `creerPartie`), état
  `vote.revote` (ex aequo dans l'ordre de la liste) exclusif du choix du Justicier ;
  Justicier en vie prioritaire ; « Encore égalité » = tirage parmi les ex aequo du revote, jamais de
  second revote ; « Retour au vote » = `retourAuVote` (d'abord `annulerTirage`, remplacée par F-015) ;
  l'éliminé au revote est un éliminé au vote.
- Gardes : partie en cours (option `true` ou absente ; ex aequo = au moins 2 joueurs en vie
  distincts, sans autre attente) et `ReglagesMemorises.revoteExAequo?: true` ; « Rejouer » lit
  l'option dans les réglages mémorisés ; historique inchangé.
- Interface : section « Égalité au vote » de la préparation ; écran « Revote » (consigne « Égalité
  entre A, B et C… », cartes des seuls ex aequo, « Retour au vote » et « Encore égalité » en barre
  fixe) ; règles du jeu complétées. Textes FR / EN : 9 clés par catalogue, `bilan.et` devenu
  `commun.et` (liste « A, B et C » partagée avec le bilan, `src/ui/enumeration.ts`).
- Tests : `src/partie/domain/revote.test.ts`, `src/partie/domain/preparationRevote.test.ts`,
  `src/partie/infrastructure/depotPartieEnCours.test.ts`,
  `src/historique/infrastructure/depotJoueursMemorises.test.ts`,
  `src/partie/application/creerPartie.test.ts`, `src/ui/Revote.test.tsx`,
  `src/ui/enumeration.test.ts`, `src/ui/ecrans/Regles.test.tsx` ; e2e `e2e/revote.spec.ts`
  (Chromium, WebKit), écrit mais exécuté à l'intégration de la branche.

## F-015 - Désigner puis révéler (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-015-designer-puis-reveler.spec.md` (ADR 001 amendée, RG-5 ;
  choix de l'agent : `docs/arbitrages-autonomes.md`).
- Domaine : état persisté `designation { joueurId, origine: vote | revote | tirage | justicier,
  revote? }` ; actions `designer`, `reveler` (élimination et tous ses effets), `annulerDesignation`
  (retour au revote ou au vote complet selon l'origine) ; le tirage d'égalité désigne directement ;
  `vote.tirage` supprimé ; `eliminer` réservé à la cible du Vengeur ; `retourAuVote` pour le revote.
- Garde : désignation = joueur en vie, origine connue, ex aequo du revote seulement pour
  l'origine `revote` ; partie d'avant F-015 en `vote.tirage` reprise sur la désignation « tirage ».
- Interface : écran `src/ui/ecrans/Designation.tsx` (carte face cachée au gabarit de l'élimination,
  « <nom> est désigné·e », rôle spécial déjà révélé seulement, mention de l'origine, focus sur
  « Révéler son rôle », Échap et retour du système = « Annuler », double appui ignoré) ; annonce de
  l'élimination en `aria-live` ; confirmation « Éliminer <nom> ? » du vote retirée. Textes FR / EN :
  5 clés ajoutées, `vote.tirage` et `vote.confirmation` retirées ; règles du jeu complétées.
- Tests : `src/partie/domain/designation.test.ts`, `src/partie/infrastructure/depotPartieEnCours.test.ts`,
  `src/ui/Designation.test.tsx` ; tests du vote adaptés (domaine et interface) ; e2e
  `e2e/distribution.spec.ts`, `e2e/roles-speciaux.spec.ts`, `e2e/ergonomie.spec.ts`,
  `e2e/ecrans-hors-partie.spec.ts`, `e2e/revote.spec.ts` adaptés, exécutés à l'intégration.

## F-021 - Statistiques et titres par joueur (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-021-statistiques-titres-joueur.spec.md` (choix validés par
  l'utilisateur le 2026-12-11 : `docs/arbitrages-autonomes.md`).
- Domaine pur `src/classement/domain/statistiques.ts` : `statistiquesDe(historique, cle)`
  (parties, points, victoires et taux arrondi, victoires en Civil / en infiltré, rôles tenus,
  éliminations au 1er tour, parties finies en vie, devinettes, rôles spéciaux tenus, cumul F-012
  compris) et `titres(historique)` (5 règles déclaratives critère + minimum, ex aequo partagés,
  cumulables), sur `pointsDe` et la clé de joueur du classement ; rien n'est stocké.
- Fiche joueur `src/ui/ecrans/FicheJoueur.tsx` : cartes du classement et joueurs du podium en
  boutons (« Fiche d’Alice »), statistiques en liste de définitions, mention du nombre de parties
  enregistrées (complétée à 200), section « Titres » absente sans titre ; « Retour » ramène à
  l'onglet quitté. La fiche porte aussi F-023 Req-1 (actions ajoutées par F-023).
- Textes FR / EN : 36 clés par catalogue, nombres accordés.
- Tests : `src/classement/domain/statistiques.test.ts`, `src/ui/ecrans/FicheJoueur.test.tsx`, e2e
  `e2e/fiche-joueur.spec.ts::fiche joueur ouverte depuis le classement` (Chromium, WebKit ; écrit,
  exécuté à l'intégration).

## F-023 - Renommer / fusionner un joueur (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-023-renommer-fusionner-joueur.spec.md` ; ADR 003 (réécriture
  de l'historique) ; choix validés par l'utilisateur le 2026-12-11 (`docs/arbitrages-autonomes.md`).
- Clé de joueur unique `cleDeJoueur` (`src/historique/domain/cleDeJoueur.ts`), reprise par le
  classement (`cleDuJoueur`) et la partie (`cleDeComparaison`).
- Domaine pur `src/historique/domain/renommage.ts` : `renommerJoueur` (toutes les parties de la
  clé, identifiants intacts, parties sans changement gardées, nombre de parties modifiées ; vers la
  clé d'un autre joueur = fusion, refusée si une même partie, avec sa date) et
  `renommerDansLaListe` (liste mémorisée, une entrée par clé, à la place de la cible).
- Cas d'usage `appliquerRenommage` : historique en une écriture après la garde `estHistorique`,
  puis liste mémorisée (échec non bloquant) ; erreurs journalisées `historique.renommerJoueur` /
  `joueurs.renommerMemorises`, sans aucun nom. `DepotJoueursMemorises.memoriser` rend l'issue de
  l'écriture.
- Fiche joueur (F-021) : « Renommer » (champ prérempli, validé comme un nom de joueur, désactivé si
  identique), « Fusionner avec… » (autres joueurs, nom et parties ; désactivé « Aucun autre
  joueur »), confirmation avec « Exporter d'abord », message « <n> parties mises à jour. » ;
  actions masquées depuis le raccourci du bilan (F-020).
- Textes FR / EN : 20 clés par catalogue. Flux critique déclaré dans `docs/specs/critical-flows.md`.
- Tests : `src/historique/domain/renommage.test.ts`, `src/historique/domain/cleDeJoueur.test.ts`,
  `src/historique/application/appliquerRenommage.test.ts`,
  `src/historique/infrastructure/depotJoueursMemorises.test.ts`,
  `src/ui/ecrans/RenommerFusionner.test.tsx`, e2e
  `e2e/fiche-joueur.spec.ts::fusion de « Max » avec « Maxime » confirmée` (Chromium, WebKit ; écrit,
  exécuté à l'intégration).
- Limites : aucune annulation dans l'app (l'export fait avant est le filet).

## F-022 - Écran Réglages (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-022-ecran-reglages.spec.md` (choix de l'agent validés :
  `docs/arbitrages-autonomes.md`).
- Écran `src/ui/ecrans/Reglages.tsx`, bouton secondaire « Réglages » à l'accueil : langue, thème
  (Clair / Sombre / Système), taille du texte (Normale / Grande / Très grande, aperçu « Aa »),
  animations (Comme le système / Réduites) en groupes de radios, interrupteur « Vibrations »
  (désactivé avec sa raison sans `navigator.vibrate`). Chaque choix s'applique et se mémorise
  aussitôt ; écriture refusée : réglage gardé pour la session, message `role="status"`, erreur
  journalisée `preferences.ecrire`. Aucun son.
- `undercover:preferences` étendue (`theme: 'systeme'`, `tailleTexte?`, `animations?`,
  `vibrations?`) ; lecture tolérante champ par champ, préférences d'avant F-022 gardées ;
  nouvelle installation en « Système ».
- Application sur `<html>` (`data-theme`, `data-taille-texte`, `data-animations`, `theme-color`)
  par `src/ui/appliquerPreferences.ts`, appelée par `main.tsx` avant le premier rendu (corrige
  aussi le constat 12 de l'audit UX du 2026-12-10) puis à chaque changement. Taille : 115 / 130 %
  de la taille de base ; « Réduites » coupe animations, transitions et défilement doux.
- Ports `ThemeSysteme` (`prefers-color-scheme`, suivi en direct) et `Vibreur` (`src/partage/`),
  adaptateurs câblés dans `main.tsx`, inertes en test. Topbar : la bascule choisit l'inverse du
  thème affiché ; son état « pressé » suit le thème affiché.
- Vibrations (coupées par défaut) : 200 ms à l'entrée sur l'écran d'élimination, 3 × 100 ms à la
  fin (`src/ui/vibrations.ts`), jamais à la reprise.
- Textes FR / EN : 22 clés par catalogue.
- Tests : `src/ui/preferences.test.ts`, `src/partage/themeSysteme.test.ts`,
  `src/partage/vibreur.test.ts`, `src/ui/appliquerPreferences.test.ts`, `src/ui/vibrations.test.ts`,
  `src/ui/Reglages.test.tsx`, `src/ui/defilement.test.ts` ; e2e `e2e/reglages.spec.ts` (Chromium,
  WebKit ; écrits le 2026-12-11, lancés à l'intégration).
- Limites : vibrations à vérifier sur un Android réel ; à « Très grande », l'absence de défilement
  horizontal à 320 px n'est vérifiée que sur la préparation, le vote et la fin (e2e).
## A11Y-FOCUS-MONTER - Focus gardé après « Monter » / « Descendre » (corrigé le 2026-12-11)

- Point ouvert à la clôture de F-001 (audit `/accessibility`) : quand « Monter » amenait un joueur
  en tête (ou « Descendre » en fin), sa flèche se désactivait et le focus clavier tombait sur
  `body` (WCAG 2.4.3, 2.4.7).
- Correctif `src/ui/ecrans/Preparation.tsx` : après un déplacement, le focus reste sur la flèche
  utilisée du joueur déplacé ; si elle est désactivée (borne atteinte), il passe sur son autre
  flèche.
- Test de non-régression `src/ui/ecrans/Preparation.test.tsx` (`bug:A11Y-FOCUS-MONTER`) : montée
  jusqu'en tête puis descente jusqu'en fin, focus vérifié à chaque pas.

## A11Y-001 à A11Y-005 - Constats élevés de l'audit d'accessibilité du 2026-12-11 (corrigés le 2026-12-11)

Rapport : `docs/audits/2026-12-11-accessibility.md` (5 constats 🟠, WCAG 2.2 AA).

- **A11Y-001** (2.4.3, 2.1.1) : la confirmation et la pop-up « C'est ton tour » piègent le focus
  (Tab / Maj+Tab tournent entre leurs boutons et y ramènent un focus sorti), Échap ferme la
  confirmation où que soit le focus (`src/ui/composants/usePiegeDuFocus.ts`, utilisé par
  `Confirmation.tsx` et `AnnonceJoueur.tsx`) ; l'Échap de l'écran « désigné » s'efface devant
  une confirmation ouverte (`src/ui/ecrans/Designation.tsx`).
- **A11Y-002** (2.4.3, 2.4.2) : quand l'élément focalisé disparaît (changement d'écran ou de vue,
  « Retirer », « Renommer »…) et que rien d'autre ne prend le focus, il va au `<h1>` de l'écran
  visible ; le titre du document suit ce `<h1>` (« Règles du jeu - Undercover », marque seule sur
  l'accueil, clé `app.titreDocument` FR / EN) (`src/ui/FocusEtTitre.tsx`, monté par `App.tsx`) ;
  une confirmation fermée rend le focus à son déclencheur (`Confirmation.tsx`).
- **A11Y-003** (2.4.11) : un focus clavier hors de la barre d'actions fixe est amené au-dessus
  d'elle à l'image suivante (`src/ui/useFocusAuDessusDeLaBarre.ts`, via `amenerAuDessusDe`).
- **A11Y-004** (4.1.3) : à l'élimination, le focus va sur la carte d'annonce (`tabIndex=-1`),
  nommée par « Bob quitte la partie. » et décrite par son rôle, son lien et ses rôles spéciaux
  (`src/ui/ecrans/Elimination.tsx`).
- **A11Y-005** (1.3.1) : les cartes du classement et du podium gardent le nom « Fiche d'Alice » et
  ont rang, points et détail en description (`aria-describedby`, `src/ui/ecrans/Classement.tsx`).
- Tests de non-régression (`bug:A11Y-001` à `bug:A11Y-005`) : `src/ui/Accessibilite.test.tsx`
  (15 tests, chacun vu rouge avant son correctif ou au canary) ; e2e `e2e/accessibilite.spec.ts`
  (préparation à 12 joueurs, 320 × 568 : aucun arrêt de tabulation sous la barre, Chromium et
  WebKit).
- Limites : annonces non vérifiées avec un vrai lecteur d'écran (VoiceOver iOS, TalkBack) ;
  « Retirer » et les vues qui disparaissent focalisent le titre de l'écran, pas le contrôle
  logique suivant.

## A11Y-010 à A11Y-013 - Constats moyens de l'audit d'accessibilité du 2026-12-11 (corrigés le 2026-12-11)

Rapport : `docs/audits/2026-12-11-accessibility.md` (constats 🟡, WCAG 2.2 AA).

- **A11Y-010** (2.5.3) : les boutons FR / EN de la topbar ont un nom qui commence par leur texte
  visible : « FR - Français » / « EN - Anglais » en français, « FR - French » / « EN - English » en
  anglais (clés `topbar.langue.frNom` / `enNom`, FR et EN).
- **A11Y-011** (4.1.3) : la section « Répartition » de la préparation porte une région
  `role="status"` / `aria-live="polite"` masquée visuellement (`.visuellement-masque`), présente
  dès le rendu et vide ; chaque −/+ y écrit la nouvelle répartition (« Civils : 2, Undercover : 2,
  Mr. White : 1 », clés `preparation.repartition.annonce` et `.annonce.role`, FR et EN)
  (`src/ui/ecrans/Preparation.tsx`).
- **A11Y-012** (3.3.1, 4.1.2) : « Mes paires » : les deux champs sont `aria-required` dès
  l'affichage ; un refus marque `aria-invalid` le ou les champs en cause (vide ou trop long : le
  champ concerné ; identiques ou déjà présente : les deux) et y met le focus, premier fautif
  d'abord (`champsEnFaute`, `src/mots/domain/pairesPerso.ts` ; `src/ui/ecrans/MesPaires.tsx`).
- **A11Y-013** (1.4.11) : bloc `@media (forced-colors: active)` (`src/styles/app.css`) : langue
  choisie, bouton de thème et cartes choisies (`aria-pressed`) en `Highlight` / `HighlightText`,
  onglet sélectionné souligné en `Highlight`, interrupteur coché en `Highlight` et curseur en
  `CanvasText`, radio cochée cernée en `Highlight`. Le test lit la feuille en `?raw`
  (`test.css.include` dans `vite.config.ts`).
- Tests de non-régression (`bug:A11Y-010` à `bug:A11Y-013`) : `src/ui/AccessibiliteMoyens.test.tsx`
  (11 tests, vus rouges avant leur correctif) ; e2e `e2e/accessibilite.spec.ts` (couleurs forcées
  émulées : langue choisie et thème sombre distincts) écrit, non exécuté à la livraison.
- Tests existants adaptés : les boutons de langue se cherchent par « FR - Français » /
  « EN - Anglais » (12 fichiers de tests unitaires) ; le gabarit d'annonce rejoint les textes neutres de
  `src/i18n/I18nProvider.test.tsx` ; les e2e (nom en sous-chaîne) sont inchangés.
- Limites : annonces non vérifiées avec un vrai lecteur d'écran ; rendu en couleurs forcées non
  vérifié sur un vrai mode Contraste élevé (Windows) ; l'annonce de la répartition est relue si la
  langue change après un −/+.
## A11Y-006 à A11Y-009 - Constats moyens de l'audit d'accessibilité du 2026-12-11 (corrigés le 2026-12-11)

Rapport : `docs/audits/2026-12-11-accessibility.md` (constats 🟡, WCAG 2.2 AA).

- **A11Y-006** (1.3.1) : sur l'écran de fin et le détail de l'historique, la carte d'un joueur
  éliminé par le vote dit « Éliminé » (clé `fin.elimine` FR / EN, texte visible, style
  `carte-fin__detail`) ; « Éliminé par le Vengeur » / « par le destin » restent seuls quand ils
  s'appliquent (`src/ui/composants/DetailResultat.tsx`).
- **A11Y-007** (2.1.1, motif ARIA « tabs ») : onglets « Ce soir » / « Depuis toujours » à
  tabindex itinérant (seul l'onglet actif dans l'ordre de tabulation) ; flèches gauche / droite
  (en boucle), Origine et Fin focalisent et activent l'onglet voisin
  (`src/ui/ecrans/Classement.tsx`, `ongletVoisin`).
- **A11Y-008** (1.3.1) : la tuile du tour de parole garde son nom « 1. Alice » et reçoit le rôle
  spécial révélé (Justicier qui a tranché) en description (`aria-describedby`,
  `src/ui/composants/TuilesJoueurs.tsx`).
- **A11Y-009** (1.3.1, 2.4.6) : « Révéler son rôle » est décrit par la carte « Alice est
  désigné·e » (`aria-describedby`, `src/ui/ecrans/Designation.tsx`).
- Tests de non-régression (`bug:A11Y-006` à `bug:A11Y-009`) : `src/ui/Accessibilite.test.tsx`
  (5 tests, chacun vu rouge avant son correctif) ; attentes des cartes de fin mises à jour
  (« · Éliminé ») dans `src/ui/ecrans/Fin.test.tsx` et `src/ui/ecrans/TourDeVote.test.tsx` ;
  test ajouté pour le repli sans `:focus-visible` de A11Y-003 (`useFocusAuDessusDeLaBarre.ts`,
  branche non couverte qui abaissait la couverture globale sous 100 %).
- Limites : annonces non vérifiées avec un vrai lecteur d'écran (VoiceOver iOS, TalkBack) ;
  pas d'e2e ajouté (comportements couverts au niveau composant).

## CI-LINUX-POLICES - E2E rouges sous Ubuntu, polices plus larges (corrigé le 2026-12-11)

- Topbar qui débordait de 10 px à 320 px en « Très grande » avec une police plus large que Segoe
  UI (actions passées à la ligne, `src/styles/app.css` ; e2e police large dans
  `e2e/reglages.spec.ts`) ; focus clavier amené au-dessus de la barre fixe sans animation et
  revérifié une fois à l'image suivante (`src/ui/defilement.ts`,
  `src/ui/useFocusAuDessusDeLaBarre.ts`).
## F-025 - Version de l'application et journal des versions (livré le 2026-12-11)

- Spec : `docs/specs/details/METIER/F-025-version-et-changelog.spec.md` (choix de l'agent et plan
  de versions dans ses Notes).
- Version figée au build : `vite.config.ts` injecte `__APP_VERSION__` (`version` de
  `package.json`) et `__APP_COMMIT__` (`git rev-parse --short=7 HEAD`, vide hors git ; `231c45f`
  fixe en test) ; `src/partage/version.ts` (`formaterVersion`, `VERSION_APP`) : commit absent ou
  invalide → numéro seul, commit long raccourci à 7 caractères.
- Réglages : section « À propos » (`h2`) en bas, version et lien « Journal des versions » vers
  `CHANGELOG.md` sur GitHub (nouvel onglet, `noopener noreferrer`, nom accessible signalant
  l'onglet) ; accueil : mention discrète en dernier, non interactive. Textes FR / EN : 4 clés par
  catalogue.
- `CHANGELOG.md` à la racine (Keep a Changelog 1.1.0, semver, en français) : `[Non publié]` puis
  1.0.0 à 1.6.0 reconstituées ; `package.json` passé de 0.0.0 à 1.6.0.
- Tests : `src/partage/version.test.ts`, `src/ui/Version.test.tsx`,
  `src/test/journalDesVersions.test.ts` (structure du journal et cohérence avec `package.json`,
  cas refusés sur journaux fabriqués, chaque règle vue rouge sur un mutant) ; e2e
  `e2e/version.spec.ts` (Chromium, WebKit).
- Limites : aucun tag `vX.Y.Z` ni GitHub Release (à décider par l'utilisateur) ; la prochaine
  livraison sur `main` publie `[Non publié]` en 1.7.0 (skill `changelog`).
