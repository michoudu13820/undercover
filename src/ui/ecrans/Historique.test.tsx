import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ResultatDePartie } from '../../historique'
import { demarrerApp, dependancesDeTest, HORODATAGE } from '../../test/demarrerApp'
import { unResultat } from '../../test/resultats'

const ANCIENNE = unResultat({
  id: 'p1',
  date: '2026-12-01T10:00:00.000Z',
  campGagnant: 'civils',
  paire: { motCivils: 'chat', motUndercover: 'tigre' },
})
const RECENTE = unResultat({
  id: 'p2',
  date: '2026-12-03T10:00:00.000Z',
  campGagnant: 'infiltres',
  joueurs: [
    ['Alice', 'civil', null],
    ['Bruno', 'civil', 1],
    ['Chloé', 'undercover', null],
    ['Dina', 'civil', 2],
  ],
  paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
})

function demarrerAvec(historique: readonly ResultatDePartie[]) {
  dependancesDeTest().dependancesPartie.historique.enregistrer(historique)
  return demarrerApp()
}

async function ouvrirHistorique() {
  await userEvent.click(screen.getByRole('button', { name: 'Historique' }))
}

describe('historique des parties', () => {
  // req: F-003.Req-1
  it('liste les parties de la plus récente à la plus ancienne : date, camp gagnant, mots, nombre de joueurs', async () => {
    demarrerAvec([ANCIENNE, RECENTE])

    await ouvrirHistorique()

    expect(screen.getByRole('heading', { level: 1, name: 'Historique' })).toBeInTheDocument()
    const parties = within(screen.getByRole('list', { name: 'Parties jouées' })).getAllByRole(
      'button',
    )
    expect(parties).toHaveLength(2)
    expect(parties[0]).toHaveTextContent('3 déc. 2026')
    expect(parties[0]).toHaveTextContent('Victoire des Infiltrés')
    expect(parties[0]).toHaveTextContent('zèbre / girafe')
    expect(parties[0]).toHaveTextContent('4 joueurs')
    expect(parties[1]).toHaveTextContent('1 déc. 2026')
    expect(parties[1]).toHaveTextContent('Victoire des Civils')
  })

  // req: F-003.Req-2
  it('ouvre le détail d’une partie (mots, rôles, points, gagnants en tête) ; « Retour » ramène à la liste puis à l’accueil', async () => {
    demarrerAvec([ANCIENNE, RECENTE])
    await ouvrirHistorique()

    await userEvent.click(screen.getAllByRole('button', { name: /Victoire des Infiltrés/ })[0])

    expect(
      screen.getByRole('heading', { level: 1, name: 'Victoire des Infiltrés' }),
    ).toBeInTheDocument()
    // Audit 2026-12-04, constat 19 : le détail rappelle la date de la partie.
    expect(screen.getByText(/3 déc\. 2026/)).toBeInTheDocument()
    expect(screen.getByText('Mot des Civils : zèbre')).toBeInTheDocument()
    expect(screen.getByText('Mot des Undercover : girafe')).toBeInTheDocument()
    const cartes = within(screen.getByRole('list', { name: 'Joueurs et rôles' })).getAllByRole(
      'listitem',
    )
    expect(cartes[0]).toHaveTextContent('Chloé')
    expect(cartes[0]).toHaveTextContent('10 pts')
    expect(cartes[0]).toHaveTextContent('Undercover')

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('list', { name: 'Parties jouées' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-003.Req-1
  it('historique vide : message d’état vide, pas de bouton d’effacement', async () => {
    demarrerApp()

    await ouvrirHistorique()

    expect(
      screen.getByText(
        'Aucune partie jouée pour l’instant. Lance une partie depuis l’accueil : elle apparaîtra ici.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Effacer l’historique' })).not.toBeInTheDocument()
  })
})

describe('effacement de l’historique', () => {
  // req: F-003.Req-3
  it('demande confirmation ; NON ne change rien, OUI vide l’historique', async () => {
    const { dependancesPartie } = demarrerAvec([ANCIENNE])
    await ouvrirHistorique()

    await userEvent.click(screen.getByRole('button', { name: 'Effacer l’historique' }))
    const dialogue = screen.getByRole('alertdialog', { name: 'Effacer tout l’historique ?' })
    expect(dialogue).toHaveAccessibleDescription('Les parties et le classement seront perdus.')
    await userEvent.click(within(dialogue).getByRole('button', { name: 'Non' }))
    expect(dependancesPartie.historique.lire()).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'Effacer l’historique' }))
    await userEvent.click(screen.getByRole('button', { name: 'Oui' }))

    expect(dependancesPartie.historique.lire()).toEqual([])
    expect(
      screen.getByText(
        'Aucune partie jouée pour l’instant. Lance une partie depuis l’accueil : elle apparaîtra ici.',
      ),
    ).toBeInTheDocument()
  })

  // req: F-003.Req-3
  it('écriture refusée : message d’erreur, historique conservé', async () => {
    const { dependancesPartie } = demarrerAvec([ANCIENNE])
    await ouvrirHistorique()
    const ecrire = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new Error('stockage indisponible')
    }
    try {
      await userEvent.click(screen.getByRole('button', { name: 'Effacer l’historique' }))
      await userEvent.click(screen.getByRole('button', { name: 'Oui' }))
    } finally {
      Storage.prototype.setItem = ecrire
    }

    expect(screen.getByRole('alert')).toHaveTextContent(
      'L’historique n’a pas pu être effacé : le stockage du navigateur est indisponible.',
    )
    expect(dependancesPartie.historique.lire()).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: /Victoire des Civils/ })).toHaveLength(1)
  })
})

describe('exporter avant d’effacer l’historique (F-024)', () => {
  // req: F-024.Req-5
  it('« Exporter d’abord » télécharge la sauvegarde et garde la confirmation ouverte ; NON n’efface rien', async () => {
    const telecharger = vi.fn()
    const trois = [ANCIENNE, RECENTE, unResultat({ id: 'p3', date: '2026-12-02T09:00:00.000Z' })]
    dependancesDeTest().dependancesPartie.historique.enregistrer(trois)
    const { dependancesPartie } = demarrerApp({ telecharger })
    await ouvrirHistorique()
    await userEvent.click(screen.getByRole('button', { name: 'Effacer l’historique' }))
    const dialogue = screen.getByRole('alertdialog', { name: 'Effacer tout l’historique ?' })

    await userEvent.click(within(dialogue).getByRole('button', { name: 'Exporter d’abord' }))

    expect(telecharger).toHaveBeenCalledWith(
      'undercover-sauvegarde-2026-12-02.json',
      expect.stringContaining('"format": "undercover-sauvegarde"'),
    )
    expect(
      screen.getByRole('alertdialog', { name: 'Effacer tout l’historique ?' }),
    ).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('undercover:protection') ?? 'null')?.donnee).toEqual({
      dernierExport: HORODATAGE,
    })
    await userEvent.click(within(dialogue).getByRole('button', { name: 'Non' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(dependancesPartie.historique.lire()).toHaveLength(3)
  })

  // req: F-024.Req-5
  it('après « Exporter d’abord », OUI efface comme avant', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([ANCIENNE])
    const { dependancesPartie } = demarrerApp({ telecharger: vi.fn() })
    await ouvrirHistorique()
    await userEvent.click(screen.getByRole('button', { name: 'Effacer l’historique' }))
    const dialogue = screen.getByRole('alertdialog')

    await userEvent.click(within(dialogue).getByRole('button', { name: 'Exporter d’abord' }))
    await userEvent.click(within(dialogue).getByRole('button', { name: 'Oui' }))

    expect(dependancesPartie.historique.lire()).toEqual([])
    expect(screen.getByText(/Aucune partie jouée/)).toBeInTheDocument()
  })
})
