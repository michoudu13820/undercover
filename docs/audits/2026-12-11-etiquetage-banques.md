# Bilan de l'étiquetage des banques (F-016, ADR 004)

Fichiers : `src/mots/infrastructure/banque-fr.json`, `src/mots/infrastructure/banque-en.json`. Format :
`{"mots": [a, b], "categorie": "...", "niveau": "..."}`, une entrée par ligne. Les paires d'origine
gardent leur ordre et leur texte (entrées 0 à 336 en FR, 0 à 316 en EN), les nouvelles suivent,
regroupées par catégorie.

## Totaux

| Langue | Existantes | Ajoutées | Total | Poids |
|---|---|---|---|---|
| FR | 337 | 117 | 454 | 34,4 Ko |
| EN | 317 | 119 | 436 | 32,2 Ko |

## Comptes par catégorie (facile / normal / subtil)

| Catégorie | FR | EN |
|---|---|---|
| animaux | 60 (16/23/21) | 46 (9/22/15) |
| nourriture | 65 (20/30/15) | 73 (15/37/21) |
| objets | 68 (26/31/11) | 61 (20/31/10) |
| vetements | 30 (7/14/9) | 27 (9/11/7) |
| transports | 26 (7/13/6) | 25 (6/13/6) |
| lieux | 46 (15/21/10) | 39 (12/20/7) |
| personnages | 31 (7/15/9) | 28 (7/15/6) |
| imaginaire | 25 (5/11/9) | 23 (7/11/5) |
| loisirs | 40 (12/20/8) | 44 (11/23/10) |
| nature | 34 (5/19/10) | 37 (7/21/9) |
| divers | 29 (10/13/6) | 33 (14/14/5) |

## Comptes par niveau

| Niveau | FR | EN |
|---|---|---|
| facile | 130 | 117 |
| normal | 210 | 218 |
| subtil | 114 | 101 |

Minimums de la spec (15 par catégorie, 60 par niveau, dans chaque langue) : atteints. Avant
enrichissement, il manquait transports (FR 13, EN 12), imaginaire (FR 11, EN 9), personnages
(EN 13) et subtil (FR 57, EN 55) : les ajouts ciblent d'abord ces trous.

## Règles appliquées

- Paysages (plage, montagne, lac, mer, désert…), pays, villes et monuments : `lieux` (tableau de la
  spec) ; plantes, météo, saisons, astres et matières : `nature`.
- Armes et accessoires d'époque (épée/sabre, arc/arbalète, bouclier/armure) : `objets`.
- Bagages (valise, sac à dos, suitcase) : `objets` ; portefeuille, sac à main : `vetements`.
- Couleurs, émotions, fêtes, argent, parties du corps (EN) : `divers`.

## Étiquettes à relire (les moins sûres)

1. FR `valise/sac à dos`, EN `backpack/suitcase` : objets ou vetements (sacs) ?
2. FR `portefeuille/porte-monnaie`, EN `wallet/purse` : vetements (accessoires) ou objets ?
3. FR `couronne/diadème` : vetements (bijoux) plutôt qu'imaginaire / personnages.
4. FR `épée/sabre`, `arc/arbalète`, `bouclier/armure`, EN `sword/sabre`, `bow/crossbow` : objets ou imaginaire ?
5. FR `médaille/trophée` : divers ou loisirs ?
6. FR `feu de camp/barbecue` : divers ; EN `fire/smoke` : nature.
7. FR `piscine gonflable/jacuzzi` : objets ou lieux ?
8. FR `Père Noël/lutin de Noël` : imaginaire ou divers (fêtes) ?
9. FR `skateboard/rollers`, EN `scooter/skateboard` : transports ou loisirs ?
10. FR `livre/magazine`, `journal/lettre`, EN `book/magazine`, `newspaper/blog` : objets, alors que EN `novel/comic` et FR `dessin animé/bande dessinée` sont en loisirs.
11. EN `umbrella/raincoat`, `tent/caravan`, `glass bottle/plastic bottle` : objets par défaut.
12. EN `robot/drone` : objets (FR `robot/androïde` est en imaginaire).
13. EN `internet/wifi` : divers, niveau subtil.
14. EN `salmon/tuna` : nourriture (comme poissons cuisinés) plutôt qu'animaux.
15. EN `heart/brain`, `hand/foot`… (parties du corps) : divers, facile.
16. FR `orange/mandarine`, EN `orange/tangerine` : normal (subtil possible).
17. FR `rivière/fleuve`, `mer/océan`, EN `sea/ocean` : subtil (presque synonymes pour des enfants).
18. EN `owl/bat` : normal (paire hétérogène, un oiseau et un mammifère).
19. FR `cadeau/surprise`, EN `gift/surprise` : subtil.
20. Ajouts : `Napoléon/Jules César` (personnages, normal), `Petit Chaperon rouge/Boucle d'or` et `Cendrillon/Blanche-Neige` (imaginaire, contes), `Eiffel Tower/Big Ben` (lieux, normal).

## Vérification

Script Node hors dépôt : JSON valide ; chaque entrée a exactement les clés `mots`, `categorie`,
`niveau` ; 2 mots non vides, différents sans casse ni accents, 30 caractères au plus ; catégorie et
niveau connus ; aucun doublon (casse, accents et paire inversée compris) ; minimums atteints ; les
337 (FR) et 317 (EN) premières entrées reprennent exactement les mots des banques d'origine.
Résultat : VERIFICATION OK.
