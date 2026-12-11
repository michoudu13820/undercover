import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { EtatInstallation } from '../../partage/installation'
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

  // req: NF-005.Req-1
  // Audit UX/UI du 2026-12-10, constat 10 : le téléchargement est souvent discret (PWA, iOS).
  it('après l’export, un message dit le nom du fichier et où le trouver', async () => {
    demarrerApp({ telecharger: vi.fn() })
    await ouvrirSauvegarde()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Exporter mes données' }))

    expect(screen.getByRole('status')).toHaveTextContent(
      'Fichier undercover-sauvegarde-2026-12-02.json enregistré dans tes téléchargements.',
    )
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

const installation = (etat: EtatInstallation) => ({
  etat: () => etat,
  ecouter: () => () => {},
  demanderInstallation: async () => {},
})
const persistance = (persistant: boolean | null) => ({
  demander: async () => {},
  estPersistant: async () => persistant,
})
const lignes = () =>
  within(screen.getByRole('list', { name: 'État de protection' }))
    .getAllByRole('listitem')
    .map((ligne) => ligne.textContent)

describe('état de protection sur l’écran sauvegarde (F-024)', () => {
  // req: F-024.Req-4
  it('dernier export, app non installée (avec « Installer l’app »), stockage protégé', async () => {
    const date = '2026-12-09T12:15:00.000Z'
    localStorage.setItem(
      'undercover:protection',
      JSON.stringify({ schemaVersion: 1, donnee: { dernierExport: date } }),
    )
    demarrerApp({ installation: installation('consigneIos'), persistance: persistance(true) })
    await ouvrirSauvegarde()

    expect(await screen.findByText('Stockage protégé par le navigateur : oui')).toBeInTheDocument()
    const enClair = new Intl.DateTimeFormat('fr', { dateStyle: 'medium', timeStyle: 'short' })
    expect(lignes()).toEqual([
      `Dernière sauvegarde : ${enClair.format(new Date(date))}`,
      'App installée : nonInstaller l’app',
      'Stockage protégé par le navigateur : oui',
    ])
    expect(lignes()[0]).toMatch(/9 déc\. 2026/)
  })

  // req: F-024.Req-4
  it('aucune sauvegarde, app installée (sans bouton), stockage non protégé', async () => {
    demarrerApp({ installation: installation('installee'), persistance: persistance(false) })
    await ouvrirSauvegarde()

    expect(await screen.findByText('Stockage protégé par le navigateur : non')).toBeInTheDocument()
    expect(lignes()).toEqual([
      'Aucune sauvegarde faite sur cet appareil',
      'App installée : oui',
      'Stockage protégé par le navigateur : non',
    ])
    expect(screen.queryByRole('button', { name: 'Installer l’app' })).not.toBeInTheDocument()
  })

  // req: F-024.Req-4
  it('API de persistance absente : « inconnu »', async () => {
    demarrerApp({ persistance: persistance(null) })
    await ouvrirSauvegarde()

    expect(
      await screen.findByText('Stockage protégé par le navigateur : inconnu'),
    ).toBeInTheDocument()
  })

  // req: F-024.Req-4
  it('export fait depuis l’écran : « Dernière sauvegarde » mise à jour aussitôt', async () => {
    demarrerApp({ telecharger: vi.fn() })
    await ouvrirSauvegarde()
    expect(screen.getByText('Aucune sauvegarde faite sur cet appareil')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Exporter mes données' }))

    expect(screen.queryByText('Aucune sauvegarde faite sur cet appareil')).not.toBeInTheDocument()
    expect(lignes()[0]).toMatch(/^Dernière sauvegarde : 2 déc\. 2026/)
  })
})
