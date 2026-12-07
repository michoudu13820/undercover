# F-010 - Ordre de choix des cartes tiré au sort

## Contexte
Demande utilisateur du 2026-12-07 : « le choix des cartes ne se fait pas toujours dans le même
ordre ; actuellement, c'est du premier au dernier joueur renseigné, et le premier choisit toujours
sa carte en premier : rends ça aléatoire ».

Aujourd'hui, la distribution suit l'ordre de la liste de la préparation : l'état `distribution`
commence à `joueur: 0` (`src/partie/domain/partie.ts:101`) et passe au suivant dans la liste
(`src/partie/domain/partie.ts:217`).

## Story
En tant que groupe de joueurs, je veux que l'ordre dans lequel on choisit les cartes soit tiré au
sort à chaque partie, afin que ce ne soit pas toujours le même joueur qui choisisse en premier
parmi toutes les cartes.

## Critères d'acceptation

Given Alice, Bruno, Chloé, David dans cet ordre
When  je lance la partie
Then  l'ordre de choix des cartes est une permutation tirée au sort des 4 joueurs (port
      `Aleatoire`), où chacun passe une seule fois
And   n'importe quel joueur peut choisir en premier (aléatoire simulé sur toutes les valeurs)

Given l'ordre tiré est Chloé, Alice, David, Bruno
Then  la distribution annonce Chloé (pop-up UX-011), puis Alice, puis David, puis Bruno

Given deux parties lancées avec la même liste
Then  l'ordre de choix est retiré au sort à chaque lancement, sans dépendre de la partie précédente

Given la distribution est au 2e joueur de l'ordre tiré
When  l'app est rechargée
Then  la distribution reprend au même joueur, avec le même ordre (ordre persisté)

Given la distribution est finie
Then  l'ordre de parole ne change pas : il suit toujours la liste de la préparation, et le
      premier à parler est désigné selon RG-4 / F-009. L'ordre de distribution n'a aucun effet
      sur la parole

Given une partie en cours enregistrée avant cette version (sans ordre de distribution)
When  l'app est relancée
Then  la partie reprend dans l'ordre de la liste, sans erreur (repli compatible)

## Notes d'architecture
- Tirer l'ordre au lancement, avec le même port `Aleatoire` et le même mélange de Fisher-Yates que
  `melangerCartes` (`src/partie/domain/attribution.ts:36`).
- Stocker la permutation dans la partie, par exemple `ordreDistribution: number[]`. L'état
  `distribution` garde l'index dans cette permutation.
- Le dépôt `depotPartieEnCours` valide la permutation (indices distincts, tous présents) et se
  replie sur l'ordre de la liste si elle est absente.

## Fichiers probablement concernés
- `src/partie/domain/partie.ts`, `src/partie/domain/attribution.ts`
- `src/partie/infrastructure/depotPartieEnCours.ts`
- `src/ui/ecrans/Distribution.tsx`
- spec F-001 (Req-3), `docs/CONTEXT.md` si une règle est ajoutée

## Exigences de test
- Unitaire : permutation complète et sans doublon ; premier joueur variable selon l'aléatoire ;
  persistance ; repli sur une partie ancienne ; ordre de parole inchangé.
- e2e : distribution complète avec un aléatoire maîtrisé.

## Definition of Done
- [x] Code implémenté et testé (test vu échouer avant le code)
- [x] Tests passent, e2e verts (Chromium, WebKit)
- [x] Documentation mise à jour (F-001 Req-3)
- [x] Backlog : F-010 retiré et consigné dans `docs/done.md`

## Statut
✅ Done (2026-12-07) - branche `feat/f-008-f-011-regles-et-distribution`. Revue (`/review`) non passée.
Écart : aucun.
