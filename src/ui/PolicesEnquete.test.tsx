import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { I18nProvider } from '../i18n/I18nProvider'
import { FaceCarte } from './composants/FaceCarte'

function afficherCarte(mot: string | null) {
  render(
    <I18nProvider langueInitiale="fr">
      <FaceCarte mot={mot} />
    </I18nProvider>,
  )
  return screen.getByTestId('mot-revele')
}

// source: F-026 Req-5 (mot long réduit au-delà de 12 caractères, 3 lignes au plus à 320 px)
describe('F-026 - mot secret long', () => {
  it('réduit la taille d’un mot de plus de 12 caractères (« Anticonstitutionnellement »)', () => {
    const mot = afficherCarte('Anticonstitutionnellement')

    expect(mot).toHaveClass('carte__mot', 'carte__mot--long')
  })

  it('garde la taille normale jusqu’à 12 caractères', () => {
    const mot = afficherCarte('Bibliothèque')

    expect(mot).toHaveClass('carte__mot')
    expect(mot).not.toHaveClass('carte__mot--long')
  })

  it('garde la taille normale pour « Tu es Mr. White », coupé entre ses mots courts', () => {
    const mot = afficherCarte(null)

    expect(mot).not.toHaveClass('carte__mot--long')
  })
})
