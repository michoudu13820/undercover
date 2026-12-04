import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { creerPaire } from '../../mots/domain/paireDeMots'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'
import { unResultat } from '../../test/resultats'

const fichierJson = (contenu: string, nom = 'sauvegarde.json') =>
  new File([contenu], nom, { type: 'application/json' })

async function ouvrirSauvegarde() {
  await userEvent.click(screen.getByRole('button', { name: 'Sauvegarde' }))
}

describe('écran sauvegarde', () => {
  // req: NF-005.Req-1
  it('« Exporter mes données » télécharge le fichier daté ; « Retour » ramène à l’accueil', async () => {
    const telecharger = vi.fn()
    dependancesDeTest().dependancesPartie.historique.enregistrer([unResultat()])
    demarrerApp({ telecharger })
    await ouvrirSauvegarde()

    expect(screen.getByRole('heading', { level: 1, name: 'Sauvegarde' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Exporter mes données' }))

    expect(telecharger).toHaveBeenCalledWith(
      'undercover-sauvegarde-2026-12-02.json',
      expect.stringContaining('"format": "undercover-sauvegarde"'),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: NF-005.Req-2
  it('importe un fichier exporté : données fusionnées, message de succès', async () => {
    let contenu = ''
    dependancesDeTest().dependancesPartie.historique.enregistrer([unResultat({ id: 'x' })])
    dependancesDeTest().depotPairesPerso.enregistrer([creerPaire('pizza', 'quiche')])
    const premier = demarrerApp({ telecharger: (_nom, texte) => (contenu = texte) })
    await ouvrirSauvegarde()
    await userEvent.click(screen.getByRole('button', { name: 'Exporter mes données' }))
    premier.unmount()
    localStorage.clear()

    const { dependancesPartie, depotPairesPerso } = demarrerApp()
    await ouvrirSauvegarde()
    await userEvent.upload(screen.getByLabelText('Importer une sauvegarde'), fichierJson(contenu))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Import terminé : 1 partie et 1 paire ajoutée(s).',
    )
    expect(dependancesPartie.historique.lire().map((r) => r.id)).toEqual(['x'])
    expect(depotPairesPerso.lire()).toEqual([creerPaire('pizza', 'quiche')])
  })

  // req: NF-005.Req-2
  it.each([
    ['JSON invalide', fichierJson('{pas du json')],
    ['plus de 1 Mo', fichierJson(`"${'x'.repeat(1_000_001)}"`)],
  ])('refuse un fichier (%s) sans rien modifier', async (_cas, fichier) => {
    const { dependancesPartie } = demarrerApp()
    await ouvrirSauvegarde()

    await userEvent.upload(screen.getByLabelText('Importer une sauvegarde'), fichier)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce fichier n’est pas une sauvegarde Undercover valide.',
    )
    expect(dependancesPartie.historique.lire()).toEqual([])
  })
})
