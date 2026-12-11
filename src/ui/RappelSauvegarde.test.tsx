import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ResultatDePartie } from '../historique'
import { demarrerApp, dependancesDeTest, HORODATAGE } from '../test/demarrerApp'
import { unResultat } from '../test/resultats'

const TROIS = ['Alice', 'Bruno', 'Chloé']
const protection = () =>
  JSON.parse(localStorage.getItem('undercover:protection') ?? 'null')?.donnee as unknown
const bandeau = () => screen.queryByText(/^Pensez à sauvegarder/)

/** `n` parties datées du jour donné (avant l'horloge de test, le 2026-12-02, par défaut). */
const parties = (n: number, jour = '2026-11-20', prefixe = 'p'): ResultatDePartie[] =>
  Array.from({ length: n }, (_, i) =>
    unResultat({ id: `${prefixe}${i}`, date: `${jour}T${String(i).padStart(2, '0')}:00:00.000Z` }),
  )

function demarrerAvec(historique: ResultatDePartie[], options = {}) {
  dependancesDeTest().dependancesPartie.historique.enregistrer(historique)
  return demarrerApp(options)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('rappel de sauvegarde sur l’accueil (F-024)', () => {
  // req: F-024.Req-3
  it('10 parties sans export : bandeau annoncé ; « Exporter » télécharge, mémorise la date et masque le bandeau', async () => {
    const telecharger = vi.fn()
    demarrerAvec(parties(10), { telecharger })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Pensez à sauvegarder : 10 parties jouées depuis votre dernière sauvegarde.',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Exporter' }))

    expect(telecharger).toHaveBeenCalledWith(
      'undercover-sauvegarde-2026-12-02.json',
      expect.stringContaining('"format": "undercover-sauvegarde"'),
    )
    expect(bandeau()).not.toBeInTheDocument()
    expect(protection()).toEqual({ dernierExport: HORODATAGE })
  })

  // req: F-024.Req-3
  it('9 parties sans export : pas de bandeau', () => {
    demarrerAvec(parties(9))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(bandeau()).not.toBeInTheDocument()
  })

  // req: F-024.Req-3
  it('« Plus tard » : bandeau masqué, revenu seulement après 10 nouvelles parties', async () => {
    const { unmount } = demarrerAvec(parties(12))

    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }))

    expect(bandeau()).not.toBeInTheDocument()
    expect(protection()).toEqual({ rappelReporteLe: HORODATAGE })
    unmount()
    const neufDePlus = parties(9, '2026-12-03', 'n')
    const { unmount: fermer } = demarrerAvec([...parties(12), ...neufDePlus])
    expect(bandeau()).not.toBeInTheDocument()
    fermer()
    demarrerAvec([...parties(12), ...neufDePlus, ...parties(1, '2026-12-04', 'd')])
    expect(bandeau()).toHaveTextContent(
      'Pensez à sauvegarder : 22 parties jouées depuis votre dernière sauvegarde.',
    )
  })

  // req: F-024.Req-3
  it('parties importées plus anciennes que le dernier export : pas de bandeau', () => {
    localStorage.setItem(
      'undercover:protection',
      JSON.stringify({ schemaVersion: 1, donnee: { dernierExport: '2026-12-01T20:00:00.000Z' } }),
    )

    demarrerAvec(parties(15, '2026-11-01'))

    expect(bandeau()).not.toBeInTheDocument()
  })

  // req: F-024.Req-3
  it('pas de bandeau à la fin de partie ; il apparaît au retour à l’accueil', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    demarrerAvec(parties(10))
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    for (const [i] of TROIS.entries()) {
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
        name: 'Chloé',
      }),
    )
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()

    expect(bandeau()).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Accueil' }))
    expect(bandeau()).toHaveTextContent('11 parties jouées')
  })

  // req: F-024.Req-3
  it('date d’export non écrite (quota) : le fichier est téléchargé, « protection.memoriser » journalisé sans prénom', async () => {
    const telecharger = vi.fn()
    const app = demarrerAvec(
      parties(10).map((r) => ({ ...r, joueurs: r.joueurs.map((j) => ({ ...j, nom: 'Zoé' })) })),
      { telecharger },
    )
    const ecrire = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      cle,
      valeur,
    ) {
      if (cle === 'undercover:protection') throw new DOMException('plein', 'QuotaExceededError')
      ecrire.call(this, cle, valeur)
    })

    await userEvent.click(screen.getByRole('button', { name: 'Exporter' }))

    expect(telecharger).toHaveBeenCalledTimes(1)
    expect(app.journal.erreur).toHaveBeenCalledWith({
      operation: 'protection.memoriser',
      objet: 'protection',
      cause: expect.any(DOMException),
      correlation: 'app',
    })
    expect(JSON.stringify(app.journal.erreur.mock.calls)).not.toContain('Zoé')
  })

  // req: F-024.Req-6
  it('en anglais : texte du bandeau traduit', async () => {
    demarrerAvec(parties(10))

    await userEvent.click(screen.getByRole('button', { name: 'Anglais' }))

    expect(screen.getByRole('status')).toHaveTextContent(
      'Remember to back up: 10 games played since your last backup.',
    )
    expect(screen.getByRole('button', { name: 'Later' })).toBeInTheDocument()
  })
})
