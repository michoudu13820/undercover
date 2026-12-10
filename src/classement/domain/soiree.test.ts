import { describe, expect, it } from 'vitest'
import type { Historique } from '../../historique'
import { unResultat } from '../../test/resultats'
import { bilanDeSoiree, partiesDeLaSoireeEnCours } from './soiree'

// Instant courant du Background de la spec F-020 : 2026-12-10 à 23:00 (UTC).
const MAINTENANT = '2026-12-10T23:00:00.000Z'
const ids = (historique: Historique) => historique.map((resultat) => resultat.id)
const partie = (id: string, date: string) => unResultat({ id, date })

describe('partiesDeLaSoireeEnCours', () => {
  // req: F-020.Req-1
  it('historique vide : pas de soirée en cours', () => {
    expect(partiesDeLaSoireeEnCours([], MAINTENANT)).toEqual([])
  })

  // req: F-020.Req-1
  it('une pause de plus de 6 heures ouvre une nouvelle soirée : seules les parties du soir comptent', () => {
    const historique = [
      partie('veille', '2026-12-09T22:00:00.000Z'),
      partie('p1', '2026-12-10T20:00:00.000Z'),
      partie('p2', '2026-12-10T22:30:00.000Z'),
    ]

    expect(ids(partiesDeLaSoireeEnCours(historique, MAINTENANT))).toEqual(['p1', 'p2'])
  })

  // req: F-020.Req-1
  it('minuit ne coupe pas une soirée', () => {
    const historique = [
      partie('p1', '2026-12-10T22:00:00.000Z'),
      partie('p2', '2026-12-10T23:40:00.000Z'),
      partie('p3', '2026-12-11T01:10:00.000Z'),
    ]

    expect(ids(partiesDeLaSoireeEnCours(historique, '2026-12-11T01:30:00.000Z'))).toEqual([
      'p1',
      'p2',
      'p3',
    ])
  })

  // req: F-020.Req-1
  it('écart entre deux parties : 6 h pile, même soirée ; 6 h et 1 s, soirées distinctes', () => {
    const maintenant = '2026-12-10T17:00:00.000Z'
    const pile = [partie('p1', '2026-12-10T11:00:00.000Z'), partie('p2', maintenant)]
    const auDela = [partie('p1', '2026-12-10T10:59:59.000Z'), partie('p2', maintenant)]

    expect(ids(partiesDeLaSoireeEnCours(pile, maintenant))).toEqual(['p1', 'p2'])
    expect(ids(partiesDeLaSoireeEnCours(auDela, maintenant))).toEqual(['p2'])
  })

  // req: F-020.Req-1
  it('dernière partie : il y a 6 h pile, soirée en cours d’une partie ; 6 h et 1 s, aucune', () => {
    const historique = [partie('p1', '2026-12-10T17:00:00.000Z')]

    expect(ids(partiesDeLaSoireeEnCours(historique, MAINTENANT))).toEqual(['p1'])
    expect(partiesDeLaSoireeEnCours(historique, '2026-12-10T23:00:01.000Z')).toEqual([])
  })

  // req: F-020.Req-1
  it('trie par date, pas par ordre d’enregistrement : une partie importée rejoint la soirée de sa date', () => {
    const historique = [
      partie('p1', '2026-12-10T20:00:00.000Z'),
      partie('p2', '2026-12-10T22:00:00.000Z'),
      partie('importee', '2026-11-10T21:00:00.000Z'),
      partie('importee-du-soir', '2026-12-10T21:00:00.000Z'),
    ]

    expect(ids(partiesDeLaSoireeEnCours(historique, MAINTENANT))).toEqual([
      'p1',
      'importee-du-soir',
      'p2',
    ])
  })

  // req: F-020.Req-1
  it('deux parties à la même date : même soirée, ordre d’enregistrement conservé', () => {
    const date = '2026-12-10T22:00:00.000Z'
    const historique = [partie('b', date), partie('a', date)]

    expect(ids(partiesDeLaSoireeEnCours(historique, MAINTENANT))).toEqual(['b', 'a'])
  })

  // req: F-020.Req-1
  it('partie datée après l’instant courant : comptée comme jouée maintenant, dans la soirée en cours', () => {
    const historique = [
      partie('p1', '2026-12-10T20:00:00.000Z'),
      partie('futur', '2026-12-12T09:00:00.000Z'),
    ]

    expect(ids(partiesDeLaSoireeEnCours(historique, MAINTENANT))).toEqual(['p1', 'futur'])
  })

  // req: F-020.Req-1
  it('date illisible (non ISO 8601) : partie ignorée par le bilan', () => {
    const historique = [
      partie('p1', '2026-12-10T22:00:00.000Z'),
      partie('illisible', 'hier soir'),
      partie('presque', '10/12/2026 22:30'),
    ]

    expect(ids(partiesDeLaSoireeEnCours(historique, MAINTENANT))).toEqual(['p1'])
  })

  // req: F-020.Req-1
  it('historique plein (200 parties) enchaînées à moins de 6 h : une soirée de 200 parties', () => {
    const debut = Date.parse('2026-12-02T00:00:00.000Z')
    const historique = Array.from({ length: 200 }, (_, i) =>
      partie(`p${i}`, new Date(debut + i * 59 * 60 * 1000).toISOString()),
    )
    const maintenant = new Date(debut + 199 * 59 * 60 * 1000 + 3600 * 1000).toISOString()

    expect(partiesDeLaSoireeEnCours(historique, maintenant)).toHaveLength(200)
  })
})

describe('bilanDeSoiree', () => {
  // req: F-020.Req-1
  it('pas de soirée en cours : aucun bilan', () => {
    const historique = [partie('p1', '2026-12-10T16:59:00.000Z')]

    expect(bilanDeSoiree(historique, MAINTENANT)).toBeNull()
  })

  // req: F-020.Req-2
  it('classement général appliqué aux seules parties du soir : ex aequo (1, 1, 3), joueur absent écarté', () => {
    const historique = [
      // Avant ce soir : Chloé a beaucoup de points, Damien n'a joué qu'à ce moment-là.
      unResultat({
        id: 'avant',
        date: '2026-12-01T21:00:00.000Z',
        campGagnant: 'infiltres',
        joueurs: [
          ['Chloé', 'undercover', null],
          ['Damien', 'civil', 1],
          ['Alice', 'civil', 2],
        ],
      }),
      unResultat({
        id: 'p1',
        date: '2026-12-10T21:00:00.000Z',
        campGagnant: 'infiltres',
        joueurs: [
          ['Alice', 'undercover', null],
          ['Bob', 'civil', 1],
          ['Chloé', 'civil', 2],
        ],
      }),
      unResultat({
        id: 'p2',
        date: '2026-12-10T22:00:00.000Z',
        campGagnant: 'infiltres',
        joueurs: [
          ['Alice', 'civil', 1],
          ['Bob', 'undercover', null],
          ['Chloé', 'civil', 2],
        ],
      }),
      unResultat({
        id: 'p3',
        date: '2026-12-10T22:30:00.000Z',
        campGagnant: 'civils',
        joueurs: [
          ['Alice', 'civil', null],
          ['Bob', 'civil', null],
          ['Chloé', 'civil', null],
          ['Eve', 'undercover', 1],
        ],
      }),
    ]

    expect(bilanDeSoiree(historique, MAINTENANT)?.classement).toEqual([
      { rang: 1, nom: 'Alice', points: 12, parties: 3, victoires: 2 },
      { rang: 1, nom: 'Bob', points: 12, parties: 3, victoires: 2 },
      { rang: 3, nom: 'Chloé', points: 2, parties: 3, victoires: 1 },
      { rang: 4, nom: 'Eve', points: 0, parties: 1, victoires: 0 },
    ])
  })

  // req: F-020.Req-2
  it('noms regroupés sans casse ni accents : orthographe de la partie la plus récente du soir, par date', () => {
    const historique = [
      unResultat({
        id: 'p2',
        date: '2026-12-10T22:00:00.000Z',
        campGagnant: 'infiltres',
        joueurs: [
          ['zoe', 'undercover', null],
          ['Bob', 'civil', 1],
          ['Chloé', 'civil', 2],
        ],
      }),
      // Importée après coup, mais jouée plus tôt.
      unResultat({
        id: 'p1',
        date: '2026-12-10T21:00:00.000Z',
        campGagnant: 'civils',
        joueurs: [
          ['Zoé', 'civil', null],
          ['Bob', 'civil', null],
          ['Chloé', 'undercover', 1],
        ],
      }),
    ]

    expect(bilanDeSoiree(historique, MAINTENANT)?.classement[0]).toEqual({
      rang: 1,
      nom: 'zoe',
      points: 12,
      parties: 2,
      victoires: 2,
    })
  })

  // req: F-020.Req-4
  it('porte les faits marquants des parties du soir', () => {
    const historique = [
      unResultat({
        id: 'p1',
        date: '2026-12-10T22:00:00.000Z',
        campGagnant: 'mrWhite',
        joueurs: [
          ['Alice', 'civil', null],
          ['Bob', 'civil', null],
          ['Chloé', 'mrWhite', 1],
        ],
        gagnantMrWhite: 'Chloé',
      }),
    ]

    expect(bilanDeSoiree(historique, MAINTENANT)?.faits).toEqual([
      { type: 'meilleurInfiltre', noms: ['Chloé'], nombre: 1 },
      { type: 'mrWhiteDevin', noms: ['Chloé'], nombre: 1 },
    ])
  })
})
