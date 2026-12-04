import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'
import { unResultat } from '../../test/resultats'

describe('écran classement', () => {
  // req: F-004.Req-1
  it('s’ouvre depuis l’accueil : rang, nom, points, parties et victoires ; « Retour » ramène à l’accueil', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([
      unResultat({ id: 'p1', campGagnant: 'civils' }),
      unResultat({
        id: 'p2',
        campGagnant: 'infiltres',
        joueurs: [
          ['Alice', 'civil', null],
          ['Bruno', 'civil', 1],
          ['Chloé', 'undercover', null],
        ],
      }),
    ])
    demarrerApp()

    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Classement' })).toBeInTheDocument()
    const lignes = within(
      screen.getByRole('list', { name: 'Classement des joueurs' }),
    ).getAllByRole('listitem')
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([
      '1Chloé10 pts2 parties · 1 victoire',
      '2Alice2 pts2 parties · 1 victoire',
      '2Bruno2 pts2 parties · 1 victoire',
    ])

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-004.Req-1
  it('historique vide : message d’état vide', async () => {
    demarrerApp()

    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))

    expect(
      screen.getByText('Le classement apparaîtra après la première partie enregistrée.'),
    ).toBeInTheDocument()
  })
})
