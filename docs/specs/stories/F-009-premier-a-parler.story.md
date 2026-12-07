# F-009 - Premier à parler : tiré au sort au 1er tour, puis voisin de gauche de l'éliminé

## Contexte
Demandes utilisateur du 2026-12-07 :
- « quand une personne est éliminée, c'est son voisin de gauche qui commence, peu importe si c'est
  Mr. White, un Undercover ou autre » ;
- « rends aléatoire la première personne qui commence, sauf Mr. White bien sûr ».

Aujourd'hui (RG-4, F-001 Req-5, `tirerPremier` dans `src/partie/domain/regles.ts:27`), le
premier à parler est tiré au sort **à chaque tour** parmi les vivants, jamais Mr. White.

Le tirage du 1er tour existe donc déjà. Il est conservé tel quel ; seuls les tours suivants
changent.

Arbitrages de l'utilisateur, le 2026-12-07 :
- **Voisin de gauche** : le joueur en vie qui suit l'éliminé dans la liste de la préparation (ordre
  de parole), en bouclant de la fin au début.
- **Mr. White voisin** : il commence quand même. La règle « Mr. White ne parle jamais en premier »
  ne vaut plus que pour le 1er tour.
- **Vengeur** : le voisin se compte depuis le joueur éliminé au vote (le Vengeur), pas depuis sa
  cible, en sautant tous les joueurs éliminés.

## Story
En tant que groupe de joueurs, je veux que la parole reparte du voisin de l'éliminé, afin que
l'ordre suive la table comme dans le jeu en vrai. Seul le 1er tour est tiré au sort.

## Critères d'acceptation

Given Alice, Bruno, Chloé, David, Emma dans cet ordre, Bruno étant Mr. White
When  la distribution se termine (1er tour)
Then  le premier à parler est tiré au sort parmi les joueurs en vie, jamais Bruno
      (aléatoire simulé sur toutes les valeurs)

Given le tour 1, quand Chloé est éliminée et que la partie continue
Then  au tour 2, David parle en premier, puis Emma, Alice, Bruno

Given Emma (dernière de la liste) est éliminée
Then  Alice (première de la liste) parle en premier au tour suivant

Given Alice est éliminée et Bruno, son voisin, est Mr. White
Then  Bruno parle en premier au tour suivant

Given Chloé est éliminée et David, son voisin, est déjà éliminé
Then  Emma parle en premier au tour suivant

Given Chloé, Mr. White, est éliminée, se trompe à la devinette et la partie continue
Then  David parle en premier au tour suivant

Given David, Vengeur, est éliminé au vote et élimine Emma, son voisin
Then  Alice parle en premier au tour suivant (voisin en vie de David, Emma sautée)

Given Chloé, Fantôme, est éliminée
Then  le voisin de Chloé parle en premier : le Fantôme ne compte pas parmi les vivants

Given le tour 2 avec David en premier
When  l'app est rechargée
Then  David reste le premier à parler (état persisté, comme aujourd'hui)

Given les règles du jeu, en FR et en EN
Then  elles disent : « Au 1er tour, le premier à parler est tiré au sort (jamais Mr. White) ;
      ensuite, c'est le voisin de gauche du dernier éliminé qui commence. »

## Notes d'architecture
- `tirerPremier` ne sert plus qu'au 1er tour, en sortie de la distribution
  (`src/partie/domain/partie.ts:218`).
- Nouvelle règle pure, par exemple `voisinDeGauche(table, joueurId)` : premier joueur en vie après
  l'index de l'éliminé, en bouclant. Elle sert à la transition qui ouvre le tour suivant
  (`src/partie/domain/partie.ts:180`), après l'élimination, la devinette ratée ou la vengeance.
- Retenir dans l'état l'éliminé au vote, s'il n'y est pas déjà, pour compter depuis le Vengeur
  après sa vengeance.
- Mettre à jour RG-4 (`docs/CONTEXT.md`), l'ADR 001, F-001 Req-5, et la règle
  `regles.mrWhite.texte` qui affirme aujourd'hui « Mr. White ne parle jamais en premier ».

## Fichiers probablement concernés
- `src/partie/domain/regles.ts`, `src/partie/domain/partie.ts`
- `src/partie/infrastructure/depotPartieEnCours.ts` (si l'état persisté change)
- `src/ui/ecrans/Regles.tsx`, `src/i18n/fr.json`, `src/i18n/en.json`
- `docs/CONTEXT.md`, `docs/adr/001-regles-du-jeu.md`, spec F-001

## Exigences de test
- Cas nominal : 1er tour tiré sans Mr. White ; tour suivant ouvert par le voisin en vie.
- Cas limites : bouclage fin → début ; voisin éliminé sauté ; voisin Mr. White ; devinette
  ratée ; Vengeur ; Fantôme ; rechargement.
- e2e : une partie de 2 tours dont l'ordre de parole du tour 2 commence au voisin de l'éliminé.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour (RG-4, ADR 001, F-001 Req-5, règles dans l'app)
- [x] Backlog : F-009 retiré et consigné dans `docs/done.md`

## Statut
✅ Done (2026-12-07) - branche `feat/f-008-f-011-regles-et-distribution`. Revue (`/review`) non passée.
Écart : aucun ; l’éliminé au vote se retrouve dans `Partie.eliminations` (dernière élimination du tour sans `parVengeur`), sans nouveau champ d’état.
