import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { creerPaire } from '../../mots/domain/paireDeMots'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'

async function ouvrirMesPaires() {
  await userEvent.click(screen.getByRole('button', { name: 'Mes paires' }))
}

async function ajouter(motA: string, motB: string) {
  await userEvent.type(screen.getByRole('textbox', { name: 'Premier mot' }), motA)
  await userEvent.type(screen.getByRole('textbox', { name: 'Second mot' }), motB)
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter la paire' }))
}

const pairesAffichees = () =>
  within(screen.getByRole('list', { name: 'Mes paires de mots' }))
    .getAllByRole('listitem')
    .map((paire) => paire.querySelector('.paire-perso__mots')?.textContent)

describe('mes paires', () => {
  // req: F-002.Req-1
  // req: F-002.Req-2
  it('ajoute une paire en tête, vide les champs et remet le focus ; la retire ; état vide ; « Retour »', async () => {
    const { depotPairesPerso } = demarrerApp()
    await ouvrirMesPaires()

    expect(screen.getByRole('heading', { level: 1, name: 'Mes paires' })).toBeInTheDocument()
    expect(
      screen.getByText('Aucune paire perso. Les parties utilisent la banque intégrée.'),
    ).toBeInTheDocument()

    await ajouter('pizza', 'quiche')
    await ajouter(' Crème  brûlée ', 'flan')

    expect(pairesAffichees()).toEqual(['Crème brûlée / flan', 'pizza / quiche'])
    expect(screen.getByRole('textbox', { name: 'Premier mot' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Second mot' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Premier mot' })).toHaveFocus()
    expect(depotPairesPerso.lire()).toHaveLength(2)

    await userEvent.click(screen.getByRole('button', { name: 'Retirer pizza / quiche' }))
    expect(pairesAffichees()).toEqual(['Crème brûlée / flan'])
    expect(depotPairesPerso.lire()).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-002.Req-2
  // Audit UX/UI du 2026-12-10, constat 11 : retrait immédiat, mais annulable.
  it('retrait : « Paire retirée » avec « Annuler », qui la remet à sa place et l’enregistre', async () => {
    const { depotPairesPerso } = demarrerApp()
    await ouvrirMesPaires()
    await ajouter('pizza', 'quiche')
    await ajouter('crêpe', 'gaufre')

    await userEvent.click(screen.getByRole('button', { name: 'Retirer pizza / quiche' }))

    expect(pairesAffichees()).toEqual(['crêpe / gaufre'])
    expect(screen.getByRole('status')).toHaveTextContent('Paire « pizza / quiche » retirée.')
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(pairesAffichees()).toEqual(['crêpe / gaufre', 'pizza / quiche'])
    expect(depotPairesPerso.lire().map(({ mots }) => mots.join(' / '))).toEqual([
      'crêpe / gaufre',
      'pizza / quiche',
    ])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  // req: F-002.Req-2
  it('l’annulation du retrait disparaît dès l’action suivante (ajout)', async () => {
    demarrerApp()
    await ouvrirMesPaires()
    await ajouter('pizza', 'quiche')
    await userEvent.click(screen.getByRole('button', { name: 'Retirer pizza / quiche' }))

    await ajouter('crêpe', 'gaufre')

    expect(screen.queryByRole('button', { name: 'Annuler' })).not.toBeInTheDocument()
    expect(pairesAffichees()).toEqual(['crêpe / gaufre'])
  })

  // req: F-002.Req-1
  it.each([
    ['', 'flan', 'Les deux mots sont obligatoires'],
    ['a'.repeat(31), 'flan', '30 caractères maximum par mot'],
    ['Été', 'ete', 'Les deux mots doivent être différents'],
    ['Quiche', 'PIZZA', 'Cette paire est déjà dans tes paires'],
  ])('refuse « %s » / « %s » : %s', async (motA, motB, message) => {
    dependancesDeTest().depotPairesPerso.enregistrer([creerPaire('pizza', 'quiche')])
    demarrerApp()
    await ouvrirMesPaires()

    if (motA) await userEvent.type(screen.getByRole('textbox', { name: 'Premier mot' }), motA)
    await userEvent.type(screen.getByRole('textbox', { name: 'Second mot' }), motB)
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter la paire' }))

    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(pairesAffichees()).toEqual(['pizza / quiche'])
  })

  // req: F-002.Req-1
  it('écriture refusée : message d’erreur actionnable, liste inchangée', async () => {
    const { depotPairesPerso } = demarrerApp()
    await ouvrirMesPaires()
    const ecrire = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new Error('stockage indisponible')
    }
    try {
      await ajouter('pizza', 'quiche')
    } finally {
      Storage.prototype.setItem = ecrire
    }

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La paire n’a pas pu être enregistrée : le stockage du navigateur est indisponible.',
    )
    expect(depotPairesPerso.lire()).toEqual([])
    expect(screen.queryByRole('list', { name: 'Mes paires de mots' })).not.toBeInTheDocument()
  })

  // req: F-002.Req-3
  it('banque vide : la partie se lance avec une paire perso', async () => {
    demarrerApp({ candidates: [] })
    await ouvrirMesPaires()
    await ajouter('pizza', 'quiche')
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))

    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    for (const nom of ['Alice', 'Bruno', 'Chloé']) {
      await userEvent.type(screen.getByRole('textbox', { name: 'Nom du joueur' }), nom)
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    }
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await userEvent.click(await screen.findByRole('button', { name: 'C’est moi' }))
    await userEvent.click(screen.getByRole('button', { name: 'Carte 1' }))

    expect(['pizza', 'quiche']).toContain(screen.getByTestId('mot-revele').textContent)
  })
})
