import { describe, expect, it } from 'vitest'
import type { ResultatDePartie } from '../../historique'
import { unResultat, type JoueurDeTest } from '../../test/resultats'
import { statistiquesDe, titres } from './statistiques'

let compteur = 0
const partie = (
  campGagnant: ResultatDePartie['campGagnant'],
  joueurs: JoueurDeTest[],
  gagnantMrWhite?: string,
) => unResultat({ id: `p${++compteur}`, campGagnant, joueurs, gagnantMrWhite })

/** Ajoute des rôles spéciaux au joueur nommé (champ absent sinon, comme avant F-007). */
const avecRoles = (
  resultat: ResultatDePartie,
  nom: string,
  roleSpecial: 'fantome' | 'vengeur' | 'justicier' | 'cupidon',
  autres?: ('fantome' | 'vengeur' | 'justicier' | 'cupidon')[],
): ResultatDePartie => ({
  ...resultat,
  joueurs: resultat.joueurs.map((joueur) =>
    joueur.nom === nom
      ? { ...joueur, roleSpecial, ...(autres ? { autresRolesSpeciaux: autres } : {}) }
      : joueur,
  ),
})

describe('statistiquesDe', () => {
  // req: F-021.Req-1
  it('scénario de la spec : parties, points, victoires et taux, victoires par camp, rôles, 1er tour, en vie', () => {
    const historique = [
      partie('infiltres', [
        ['Alice', 'undercover', null],
        ['Bruno', 'civil', 1],
        ['Chloé', 'civil', 2],
      ]),
      partie('infiltres', [
        ['Alice', 'civil', 1],
        ['Bruno', 'undercover', null],
        ['Chloé', 'civil', 2],
      ]),
      partie('civils', [
        ['Alice', 'civil', 2],
        ['Bruno', 'undercover', 1],
        ['Chloé', 'civil', null],
      ]),
    ]

    expect(statistiquesDe(historique, 'alice')).toEqual({
      parties: 3,
      points: 12,
      victoires: 2,
      tauxDeVictoire: 67,
      victoiresCivil: 1,
      victoiresInfiltre: 1,
      roles: { civil: 2, undercover: 1, mrWhite: 0 },
      eliminationsPremierTour: 1,
      finiesEnVie: 1,
      devinettes: 0,
      rolesSpeciaux: [],
    })
  })

  // req: F-021.Req-1
  it('compte les devinettes réussies et les victoires de Mr. White en infiltré', () => {
    const historique = [
      partie(
        'mrWhite',
        [
          ['Alice', 'mrWhite', 1],
          ['Bruno', 'civil', null],
          ['Chloé', 'civil', null],
        ],
        'Alice',
      ),
    ]

    expect(statistiquesDe(historique, 'alice')).toMatchObject({
      victoires: 1,
      victoiresInfiltre: 1,
      devinettes: 1,
      roles: { civil: 0, undercover: 0, mrWhite: 1 },
    })
  })

  // req: F-021.Req-1
  it('arrondit le taux de victoire au plus proche : 1 sur 3 = 33 %', () => {
    const historique = [
      partie('civils', [['Alice', 'civil', null]]),
      partie('infiltres', [['Alice', 'civil', null]]),
      partie('infiltres', [['Alice', 'civil', null]]),
    ]

    expect(statistiquesDe(historique, 'alice').tauxDeVictoire).toBe(33)
  })

  // req: F-021.Req-1
  it('joueur d’une seule partie perdue : 1 partie, 0 point, 0 victoire, 0 %', () => {
    const historique = [partie('infiltres', [['Alice', 'civil', 1]])]

    expect(statistiquesDe(historique, 'alice')).toMatchObject({
      parties: 1,
      points: 0,
      victoires: 0,
      tauxDeVictoire: 0,
    })
  })

  // req: F-021.Req-1
  it('joueur absent de l’historique : tout à 0, taux 0 %', () => {
    expect(statistiquesDe([], 'alice')).toMatchObject({ parties: 0, tauxDeVictoire: 0 })
  })

  // req: F-021.Req-1
  it('rôles spéciaux tenus, cumul compris, dans un ordre fixe et seulement ceux tenus', () => {
    const base = (): ResultatDePartie =>
      partie('civils', [
        ['Bob', 'civil', null],
        ['Zoé', 'undercover', 1],
      ])
    const historique = [
      avecRoles(base(), 'Bob', 'vengeur'),
      avecRoles(base(), 'Bob', 'vengeur', ['fantome']),
      base(),
    ]

    expect(statistiquesDe(historique, 'bob').rolesSpeciaux).toEqual([
      { role: 'fantome', nombre: 1 },
      { role: 'vengeur', nombre: 2 },
    ])
  })

  // req: F-021.Req-1
  it('parties d’avant les rôles spéciaux : comptées, aucun rôle spécial', () => {
    const historique = [
      partie('civils', [['Chloé', 'civil', null]]),
      partie('civils', [['Chloé', 'civil', 1]]),
    ]

    expect(statistiquesDe(historique, 'chloe')).toMatchObject({ parties: 2, rolesSpeciaux: [] })
  })

  // req: F-021.Req-1
  it('regroupe les noms sans casse ni accents : « Zoé » et « zoe » sont le même joueur', () => {
    const historique = [
      partie('civils', [['Zoé', 'civil', null]]),
      partie('civils', [['zoe', 'civil', null]]),
      partie('civils', [['ZOE', 'civil', null]]),
    ]

    expect(statistiquesDe(historique, 'zoe').parties).toBe(3)
  })

  // req: F-021.Req-1
  it('joueur présent dans les 200 parties : statistiques sur 200', () => {
    const historique = Array.from({ length: 200 }, () =>
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bruno', 'undercover', 1],
      ]),
    )

    expect(statistiquesDe(historique, 'alice')).toMatchObject({
      parties: 200,
      victoires: 200,
      tauxDeVictoire: 100,
    })
  })
})

describe('titres', () => {
  // req: F-021.Req-2
  it('décerne le titre au seul meilleur : Alice 4 victoires en infiltré, Bob 3', () => {
    const victoireInfiltre = (nom: string) =>
      partie('infiltres', [
        [nom, 'undercover', null],
        ['Témoin', 'civil', 1],
      ])
    const historique = [
      ...Array.from({ length: 4 }, () => victoireInfiltre('Alice')),
      ...Array.from({ length: 3 }, () => victoireInfiltre('Bob')),
    ]

    expect(titres(historique)).toContainEqual({
      titre: 'maitreInfiltration',
      cles: ['alice'],
      nombre: 4,
    })
  })

  // req: F-021.Req-2
  it('ex aequo à la meilleure valeur : tous détiennent le titre', () => {
    const premierTour = () =>
      partie('civils', [
        ['Alice', 'civil', 1],
        ['Bob', 'civil', 1],
        ['Chloé', 'undercover', 2],
      ])
    const historique = [premierTour(), premierTour(), premierTour()]

    expect(titres(historique)).toContainEqual({
      titre: 'toujoursSuspecte',
      cles: ['alice', 'bob'],
      nombre: 3,
    })
  })

  // req: F-021.Req-2
  it('minimum non atteint : personne ne détient le titre', () => {
    const historique = [
      partie('infiltres', [
        ['Alice', 'undercover', null],
        ['Bob', 'civil', 1],
      ]),
    ]

    expect(titres(historique).map(({ titre }) => titre)).not.toContain('maitreInfiltration')
  })

  // req: F-021.Req-2
  it('historique d’une seule partie : seuls les titres au minimum atteint, ici « Devin »', () => {
    const historique = [
      partie(
        'mrWhite',
        [
          ['Chloé', 'mrWhite', 1],
          ['Bob', 'civil', null],
          ['Alice', 'civil', null],
        ],
        'Chloé',
      ),
    ]

    expect(titres(historique)).toEqual([{ titre: 'devin', cles: ['chloe'], nombre: 1 }])
  })

  // req: F-021.Req-2
  it('cumul : un joueur détient plusieurs titres, dans l’ordre fixe des titres', () => {
    const devinette = () =>
      partie(
        'mrWhite',
        [
          ['Chloé', 'mrWhite', 2],
          ['Bob', 'civil', 2],
        ],
        'Chloé',
      )
    const enVie = () =>
      partie('civils', [
        ['Chloé', 'civil', null],
        ['Bob', 'undercover', 2],
      ])
    const historique = [devinette(), devinette(), enVie(), enVie(), enVie()]

    expect(titres(historique)).toEqual([
      { titre: 'maitreInfiltration', cles: ['chloe'], nombre: 2 },
      { titre: 'devin', cles: ['chloe'], nombre: 2 },
      { titre: 'pilierCivils', cles: ['chloe'], nombre: 3 },
      { titre: 'increvable', cles: ['chloe'], nombre: 3 },
    ])
  })

  // req: F-021.Req-2
  it('tous à 0 ou historique vide : aucun titre', () => {
    const historique = [
      partie('infiltres', [
        ['Alice', 'civil', 2],
        ['Bob', 'civil', 2],
      ]),
    ]

    expect(titres(historique)).toEqual([])
    expect(titres([])).toEqual([])
  })

  // req: F-021.Req-2
  it('20 joueurs ex aequo : tous détiennent le titre', () => {
    const noms = Array.from({ length: 20 }, (_, i) => `Joueur ${i + 1}`)
    const premierTour = () =>
      partie(
        'civils',
        noms.map((nom): JoueurDeTest => [nom, 'civil', 1]),
      )
    const historique = [premierTour(), premierTour()]

    expect(titres(historique).find(({ titre }) => titre === 'toujoursSuspecte')?.cles).toHaveLength(
      20,
    )
  })
})
