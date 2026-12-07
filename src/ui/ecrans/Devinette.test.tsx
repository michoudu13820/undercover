import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'

// Aléatoire par défaut (0.99) : 5 joueurs, cartes non mélangées - Alice, Bruno, Chloé Civils,
// David Undercover, Emma Mr. White ; mot des Civils « zèbre ».
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const partieStockee = () =>
  JSON.parse(localStorage.getItem('undercover:partieEnCours') ?? 'null')?.donnee

/** Lance, distribue, vote contre Emma (Mr. White), confirme, puis « Continuer ». */
async function jusquALaDevinette() {
  dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
  const app = demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  for (const [i] of CINQ.entries()) {
    await userEvent.click(screen.getByRole('button', { name: 'C’est moi' }))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Cartes' })).getByRole('button', {
        name: `Carte ${i + 1}`,
      }),
    )
    await userEvent.click(screen.getByText('Touche la carte pour la recacher'))
  }
  await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
  await userEvent.click(
    within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
      name: 'Emma',
    }),
  )
  await userEvent.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
  )
  expect(screen.getByText('Son rôle : Mr. White')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
  return app
}

const champ = () => screen.getByRole('textbox', { name: 'Ta réponse' })
async function deviner(reponse: string) {
  await userEvent.clear(champ())
  if (reponse) await userEvent.type(champ(), reponse)
  await userEvent.click(screen.getByRole('button', { name: 'Valider' }))
}

describe('devinette de Mr. White', () => {
  // req: F-001.Req-6
  // req: F-001.Req-7
  it('après l’annonce de son rôle, le Mr. White éliminé est invité à deviner le mot des Civils', async () => {
    await jusquALaDevinette()

    expect(screen.getByRole('heading', { name: 'Devinette de Mr. White' })).toBeInTheDocument()
    expect(screen.getByText('Emma, devine le mot des Civils.')).toBeInTheDocument()
    expect(champ().closest('form')).toHaveAttribute('novalidate')
    // Audit 2026-12-04, constat 22 : le clavier ne corrige pas le mot tapé.
    expect(champ()).toHaveAttribute('autocorrect', 'off')
    expect(champ()).toHaveAttribute('spellcheck', 'false')
    expect(partieStockee().etat).toEqual({ nom: 'devinette', joueurId: 'j5' })
  })

  // req: F-001.Req-7
  it('réponse juste (casse, accents et espaces ignorés) : Mr. White gagne seul', async () => {
    await jusquALaDevinette()

    await deviner('  ZEBRE ')

    expect(screen.getByRole('heading', { name: 'Victoire de Mr. White' })).toBeInTheDocument()
    expect(screen.getByText('Emma a deviné le mot des Civils et gagne seul.')).toBeInTheDocument()
    expect(partieStockee()).toBeUndefined()
    expect(screen.queryByRole('button', { name: 'Abandonner' })).not.toBeInTheDocument()
  })

  // req: F-001.Req-7
  // req: F-001.Req-8
  it('réponse fausse : le mot des Civils n’est pas révélé et la partie continue (tour 2)', async () => {
    await jusquALaDevinette()

    await deviner('zèbres')

    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
    expect(screen.getByText('Tour 2')).toBeInTheDocument()
    expect(document.body.innerHTML).not.toContain('zèbre')
  })

  // req: F-001.Req-7
  it.each([
    ['vide', '', 'La réponse ne peut pas être vide'],
    ['de plus de 30 caractères', 'a'.repeat(31), '30 caractères maximum'],
  ])(
    'refuse une saisie %s avec un message ; une nouvelle saisie reste possible',
    async (_cas, saisie, message) => {
      await jusquALaDevinette()

      await deviner(saisie)

      expect(screen.getByRole('alert')).toHaveTextContent(message)
      expect(champ()).toHaveAttribute('aria-invalid', 'true')
      expect(partieStockee().etat).toEqual({ nom: 'devinette', joueurId: 'j5' })
      await deviner('zèbre')
      expect(screen.getByRole('heading', { name: 'Victoire de Mr. White' })).toBeInTheDocument()
    },
  )

  // req: F-001.Req-12
  it('abandonne depuis la devinette après confirmation ; NON laisse la devinette à l’identique', async () => {
    await jusquALaDevinette()

    await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Non' }),
    )
    expect(screen.getByRole('heading', { name: 'Devinette de Mr. White' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
    )

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeUndefined()
  })

  // req: F-001.Req-11
  it('reprend la devinette à l’ouverture', async () => {
    const app = await jusquALaDevinette()

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('heading', { name: 'Devinette de Mr. White' })).toBeInTheDocument()
  })
})
