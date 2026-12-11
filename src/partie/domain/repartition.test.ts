import { describe, expect, it } from 'vitest'
import {
  nombreDeCivils,
  peutAjouterInfiltre,
  repartitionDesequilibree,
  repartitionParDefaut,
  validerConfiguration,
} from './repartition'

describe('répartition des rôles', () => {
  // req: F-001.Req-2
  it.each([
    [3, 1, 0],
    [4, 1, 0],
    [5, 1, 1],
    [6, 1, 1],
    [7, 2, 1],
    [10, 2, 1],
    [11, 3, 1],
    [15, 3, 1],
    [16, 4, 2],
    [20, 4, 2],
  ])(
    'propose par défaut pour %i joueurs : %i Undercover et %i Mr. White',
    (n, undercover, mrWhite) => {
      expect(repartitionParDefaut(n)).toEqual({ undercover, mrWhite })
    },
  )

  // req: F-001.Req-2
  it('déduit les Civils : 5 joueurs avec la proposition par défaut → 3 Civils, 1 Undercover, 1 Mr. White', () => {
    const configuration = repartitionParDefaut(5)

    expect(configuration).toEqual({ undercover: 1, mrWhite: 1 })
    expect(nombreDeCivils(5, configuration)).toBe(3)
  })

  // req: F-001.Req-2
  it.each([2, 21, 0])('n’a pas de proposition hors de 3 à 20 joueurs (%i)', (n) => {
    expect(() => repartitionParDefaut(n)).toThrow(RangeError)
  })

  // req: F-001.Req-2
  it('accepte la proposition par défaut pour chaque nombre de joueurs de 3 à 20', () => {
    for (let n = 3; n <= 20; n++) {
      expect(validerConfiguration(n, repartitionParDefaut(n))).toBeNull()
    }
  })

  // req: F-001.Req-2
  it('refuse 0 Undercover et 0 Mr. White : au moins 1 infiltré', () => {
    expect(validerConfiguration(6, { undercover: 0, mrWhite: 0 })).toBe('auMoinsUnInfiltre')
  })

  // req: F-001.Req-2
  it('accepte un seul infiltré, Undercover ou Mr. White', () => {
    expect(validerConfiguration(6, { undercover: 0, mrWhite: 1 })).toBeNull()
    expect(validerConfiguration(6, { undercover: 1, mrWhite: 0 })).toBeNull()
  })

  // req: F-008
  it('refuse moins de 2 Civils : 3 joueurs avec 1 Undercover et 1 Mr. White (1 Civil)', () => {
    expect(validerConfiguration(3, { undercover: 1, mrWhite: 1 })).toBe('auMoinsDeuxCivils')
    expect(validerConfiguration(5, { undercover: 3, mrWhite: 1 })).toBe('auMoinsDeuxCivils')
  })

  // req: F-008
  it('accepte autant ou plus d’infiltrés que de Civils, dès 2 Civils', () => {
    expect(validerConfiguration(6, { undercover: 2, mrWhite: 1 })).toBeNull()
    expect(validerConfiguration(5, { undercover: 2, mrWhite: 1 })).toBeNull()
    expect(validerConfiguration(20, { undercover: 14, mrWhite: 4 })).toBeNull()
  })
})

describe('repartitionDesequilibree (F-008 : conseil, non bloquant)', () => {
  // req: F-008
  it('vraie quand les Civils ne sont pas strictement plus nombreux que les infiltrés', () => {
    expect(repartitionDesequilibree(6, { undercover: 2, mrWhite: 1 })).toBe(true)
    expect(repartitionDesequilibree(5, { undercover: 2, mrWhite: 1 })).toBe(true)
    expect(repartitionDesequilibree(20, { undercover: 6, mrWhite: 4 })).toBe(true)
  })

  // req: F-008
  it('fausse quand les Civils sont plus nombreux', () => {
    expect(repartitionDesequilibree(4, { undercover: 1, mrWhite: 0 })).toBe(false)
    expect(repartitionDesequilibree(20, { undercover: 5, mrWhite: 4 })).toBe(false)
  })
})

describe('peutAjouterInfiltre (F-008 : « + » plafonné à 2 Civils)', () => {
  // req: F-008
  it('vrai tant qu’un infiltré de plus laisse au moins 2 Civils', () => {
    expect(peutAjouterInfiltre(5, { undercover: 1, mrWhite: 1 })).toBe(true)
    expect(peutAjouterInfiltre(5, { undercover: 2, mrWhite: 1 })).toBe(false)
    expect(peutAjouterInfiltre(3, { undercover: 1, mrWhite: 0 })).toBe(false)
  })
})
