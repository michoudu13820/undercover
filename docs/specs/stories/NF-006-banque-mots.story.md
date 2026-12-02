# NF-006 - Banque intégrée de plus de 200 paires FR et tirage sans répétition récente

## Contexte
F-001 tire une paire de mots au lancement de chaque partie (Req-3) ; l'app est hors ligne et
sans back-end, la banque est donc un fichier JSON embarqué. Le tirage doit éviter de rejouer une
paire des 50 dernières parties tant que d'autres restent disponibles.

## Story
En tant que groupe de joueurs, je veux que l'app dispose de plus de 200 paires de mots françaises
et évite de rejouer une paire récente, afin de varier les parties sans rien préparer.

## Critères d'acceptation

Given deux mots
When  l'identifiant de leur paire est calculé
Then  il vaut les 2 mots normalisés (espaces de début/fin retirés, minuscules, sans accents, espaces
      internes multiples réduits à un), triés, joints par "|" ; ex. ("Tigre", " chat ") → "chat|tigre",
      identique quel que soit l'ordre des mots
[décision utilisateur du 2026-12-02 (identifiant de paire)]

Given le fichier de la banque intégrée FR
When  le test de validité de la banque s'exécute
Then  il contient plus de 200 paires et aucun identifiant de paire n'apparaît deux fois (même paire
      quel que soit l'ordre, casse, accents et espaces ignorés)
[source : backlog NF-006 « > 200 paires, pas de doublon » ; décision utilisateur du 2026-12-02 (définition du doublon)]

Given chaque paire de la banque
When  le test de validité s'exécute
Then  ses 2 mots sont distincts après normalisation et chaque mot fait 1 à 30 caractères
[source : backlog NF-006 « 2 mots distincts » ; décision utilisateur du 2026-12-02 (bornes 1-30, distincts après normalisation)]

Given la paire P a été jouée lors des 50 dernières parties et d'autres paires ne l'ont pas été
When  une paire est tirée (aléatoire injecté)
Then  la paire P n'est pas tirée
[F-001.Req-3 - scénario « Pas de répétition récente »]

Given toutes les paires disponibles figurent parmi les paires jouées récemment
When  une paire est tirée
Then  le tirage se fait parmi toutes les paires
[F-001.Req-3 - cas limite « Toutes les paires jouées récemment »]

Given l'ensemble des paires candidates (banque intégrée + paires perso, ensemble vide tant que F-002 n'est pas livrée)
When  une paire est tirée
Then  elle est choisie parmi cet ensemble via le port `Aleatoire`
[F-001.Req-3 - critère 1]

Given un ensemble de paires candidates vide
When  un tirage est demandé
Then  le tirage échoue sous une forme typée et une erreur est journalisée par le port `Journal` (opération, cause, identifiant de corrélation)
[F-001.Req-3 - cas limite « si elle est vide, le lancement est refusé avec une erreur journalisée » ; le refus du lancement lui-même relève de F-001-2]

Given la liste `undercover:pairesRecentes`
When  une paire est ajoutée comme jouée
Then  la liste conserve au plus les 50 identifiants les plus récents
[F-001 Architecture « Stockage : `pairesRecentes` (≤ 50 ids) » ; F-001.Req-3 critère 3 ; l'appel au lancement de chaque partie, abandonnée ensuite ou non, est fait par F-001-2 (décision utilisateur du 2026-12-02)]

## Notes d'architecture
- Contexte `mots` (ARCHITECTURE.md) : `mots/domain/` = `PaireDeMots`, `BanqueDeMots` (tirage sans
  répétition récente) ; `mots/application/` = `tirerPaire` ; `mots/infrastructure/` = banque intégrée
  (JSON FR, > 200 paires, **chargée en lazy**, donc import dynamique) + dépôt des paires récentes.
- `PaireDeMots` est un type de contrat consommé par `partie` : exposé par `src/mots/index.ts`
  public ; `partie` n'importe jamais `mots/domain/` directement.
- Domaine pur : aléatoire par le port `Aleatoire` (NF-001), aucun `Math.random`.
- Stockage : `pairesRecentes` via le stockage clé-valeur versionné de NF-001 (lecture tolérante).
- Port `BanqueDeMots` cité par la spec F-001 (section API).
- La paire n'est pas ordonnée (glossaire) : quel mot va aux Civils est tiré au lancement (F-001.Req-3, story F-001-2).
- Identifiant de paire = 2 mots normalisés, triés, joints par "|" : même calcul pour la banque et
  les paires perso de F-002 ; la normalisation (NFD + retrait des diacritiques, minuscules, espaces)
  est une fonction pure du domaine `mots`.
- Journalisation par le port `Journal` (NF-001) ; aucune bibliothèque de validation (gardes TS manuelles).

## Fichiers probablement concernés
- `src/mots/infrastructure/banque-fr.json` - > 200 paires FR
- `src/mots/infrastructure/banqueIntegree.ts` - chargement lazy du JSON
- `src/mots/infrastructure/depotPairesRecentes.ts` - `undercover:pairesRecentes` (≤ 50)
- `src/mots/domain/paireDeMots.ts`, `src/mots/domain/banqueDeMots.ts` - type et tirage pur
- `src/mots/application/tirerPaire.ts` - cas d'usage
- `src/mots/index.ts` - contrat public (`PaireDeMots`, `tirerPaire`)
- `src/mots/infrastructure/banque-fr.test.ts` - test de validité de la banque

## Exigences de test
- Cas nominal : tirage exclut les paires récentes (aléatoire simulé déterministe) ; banque valide.
- Cas d'erreur : ensemble vide → échec typé + trace journalisée vérifiée (opération, cause).
- Cas limite : identifiant identique pour ("Éléphant", "souris") et (" SOURIS", "elephant") ;
  toutes les paires récentes → tirage sur l'ensemble ; 51e paire jouée → la plus
  ancienne sort de `pairesRecentes` ; `pairesRecentes` corrompue → liste vide (lecture tolérante NF-001).
- Couverture : 90 % visée sur le domaine pur.

## Definition of Done
- [ ] Code implémenté et testé (cas nominal + erreur)
- [ ] Tests passent (`/test`)
- [ ] Revue passée (`/review`)
- [ ] Documentation mise à jour si applicable (`/docs-update`)

## Lacunes signalées
- Aucune spec NF-006 : les critères propres à la banque (validité) n'ont pas d'identifiant `Req-N` (tracés sur le backlog et les décisions du 2026-12-02) → `/product-spec` NF-006 ou accord pour tracer sur la source citée.

## Statut
🔵 À faire
