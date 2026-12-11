import { describe, expect, it } from 'vitest'
import { creerPreparation, estModifiee, reduirePreparation } from './preparation'

const initiale = creerPreparation(['Alice', 'Bruno', 'Chloé'])

// req: F-001.Req-1
describe('estModifiee (confirmation de « Retour »)', () => {
  it('est fausse tant que rien n’a changé depuis l’ouverture', () => {
    expect(estModifiee(initiale, initiale)).toBe(false)
    expect(estModifiee(initiale, creerPreparation(['Alice', 'Bruno', 'Chloé']))).toBe(false)
  })

  it('est vraie après un ajout, un retrait ou un déplacement de joueur', () => {
    expect(
      estModifiee(initiale, reduirePreparation(initiale, { type: 'ajouter', nom: 'Zoé' })),
    ).toBe(true)
    expect(estModifiee(initiale, reduirePreparation(initiale, { type: 'retirer', index: 0 }))).toBe(
      true,
    )
    expect(estModifiee(initiale, reduirePreparation(initiale, { type: 'monter', index: 1 }))).toBe(
      true,
    )
  })

  it('est vraie après un réglage de la répartition', () => {
    const reglee = reduirePreparation(initiale, { type: 'reglerMrWhite', valeur: 1 })

    expect(estModifiee(initiale, reglee)).toBe(true)
  })

  it('redevient fausse si l’on revient exactement à l’état initial', () => {
    const allerRetour = reduirePreparation(
      reduirePreparation(initiale, { type: 'monter', index: 1 }),
      { type: 'monter', index: 1 },
    )

    expect(estModifiee(initiale, allerRetour)).toBe(false)
  })
})
