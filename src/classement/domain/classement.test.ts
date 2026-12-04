import { describe, expect, it } from 'vitest'
import { unResultat } from '../../test/resultats'
import { calculerClassement } from './classement'

describe('calculerClassement', () => {
  // req: F-004.Req-1
  it('historique vide : aucun joueur', () => {
    expect(calculerClassement([])).toEqual([])
  })

  // req: F-004.Req-1
  it('cumule les points d’un même joueur sans tenir compte de la casse ni des accents ; garde l’orthographe la plus récente', () => {
    const historique = [
      unResultat({
        id: 'p1',
        campGagnant: 'civils',
        joueurs: [
          ['Chloé', 'civil', null],
          ['Bruno', 'civil', null],
          ['Alice', 'undercover', 1],
        ],
      }),
      unResultat({
        id: 'p2',
        campGagnant: 'infiltres',
        joueurs: [
          ['chloe', 'undercover', null],
          ['Bruno', 'civil', 1],
          ['Alice', 'civil', null],
        ],
      }),
    ]

    expect(calculerClassement(historique)).toEqual([
      { rang: 1, nom: 'chloe', points: 12, parties: 2, victoires: 2 },
      { rang: 2, nom: 'Bruno', points: 2, parties: 2, victoires: 1 },
      { rang: 3, nom: 'Alice', points: 0, parties: 2, victoires: 0 },
    ])
  })

  // req: F-004.Req-1
  it('à points égaux, plus de victoires d’abord, puis le nom ; ex aequo complets au même rang', () => {
    const historique = [
      unResultat({
        id: 'p1',
        campGagnant: 'civils',
        joueurs: [
          ['Zoé', 'civil', null],
          ['Yann', 'civil', null],
          ['Xavier', 'undercover', 1],
          ['Wanda', 'civil', null],
        ],
      }),
      unResultat({
        id: 'p2',
        campGagnant: 'mrWhite',
        joueurs: [
          ['Xavier', 'mrWhite', 1],
          ['Victor', 'civil', null],
          ['Ulysse', 'civil', null],
        ],
        gagnantMrWhite: 'Xavier',
      }),
    ]

    expect(
      calculerClassement(historique).map(({ rang, nom, points }) => [rang, nom, points]),
    ).toEqual([
      [1, 'Xavier', 6],
      [2, 'Wanda', 2],
      [2, 'Yann', 2],
      [2, 'Zoé', 2],
      [5, 'Ulysse', 0],
      [5, 'Victor', 0],
    ])
  })
})
