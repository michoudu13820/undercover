import { describe, expect, it } from 'vitest'
import { creerPreparation, estModifiee, reduirePreparation } from './preparation'

const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const CONFIGURATION = { undercover: 1, mrWhite: 0 }

describe('option « Revote entre les ex aequo » à la préparation (F-019)', () => {
  // req: F-019.Req-1
  it('décochée par défaut, elle se coche et se décoche', () => {
    const initiale = creerPreparation(CINQ)
    expect(initiale.revote).toBe(false)

    const cochee = reduirePreparation(initiale, { type: 'basculerRevote' })
    expect(cochee.revote).toBe(true)
    expect(reduirePreparation(cochee, { type: 'basculerRevote' }).revote).toBe(false)
  })

  // req: F-019.Req-1
  it('reste cochée quand la liste des joueurs change', () => {
    const cochee = reduirePreparation(creerPreparation(CINQ), { type: 'basculerRevote' })

    expect(reduirePreparation(cochee, { type: 'ajouter', nom: 'Farid' }).revote).toBe(true)
    expect(reduirePreparation(cochee, { type: 'retirer', index: 0 }).revote).toBe(true)
  })

  // req: F-019.Req-6
  it('reproposée d’après les réglages de la dernière partie ; absente : décochée', () => {
    const reglages = { configuration: CONFIGURATION, rolesSpeciaux: null }

    expect(creerPreparation(CINQ, { ...reglages, revote: true }).revote).toBe(true)
    expect(creerPreparation(CINQ, reglages).revote).toBe(false)
  })

  // req: F-019.Req-1
  it('la cocher compte comme une modification (« Retour » demande confirmation)', () => {
    const initiale = creerPreparation(CINQ)

    expect(estModifiee(initiale, reduirePreparation(initiale, { type: 'basculerRevote' }))).toBe(
      true,
    )
  })
})
