import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import paquet from '../../package.json'
import en from '../i18n/en.json'
import type { Installation } from '../partage/installation'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'
import { unResultat } from '../test/resultats'

/** Libellé attendu : numéro de package.json, commit fixé par vite.config.ts en mode test. */
const VERSION = `Version ${paquet.version} (231c45f)`
const JOURNAL = 'https://github.com/michoudu13820/undercover/blob/main/CHANGELOG.md'

const installationNonInstallee: Installation = {
  etat: () => 'consigneGenerique',
  ecouter: () => () => {},
  demanderInstallation: async () => {},
}

async function ouvrirReglages() {
  await userEvent.click(screen.getByRole('button', { name: 'Réglages' }))
}

const aPropos = (nom = 'À propos') => screen.getByRole('region', { name: nom })

describe('Réglages : section « À propos » (F-025)', () => {
  // req: F-025.Req-2
  it('titre « À propos », version affichée et lien vers le journal, dans un nouvel onglet', async () => {
    demarrerApp()
    await ouvrirReglages()

    expect(screen.getByRole('heading', { level: 2, name: 'À propos' })).toBeInTheDocument()
    expect(within(aPropos()).getByText(VERSION)).toBeInTheDocument()
    const lien = within(aPropos()).getByRole('link', {
      name: 'Journal des versions (s’ouvre dans un nouvel onglet)',
    })
    expect(lien).toHaveAttribute('href', JOURNAL)
    expect(lien).toHaveAttribute('target', '_blank')
    expect(lien).toHaveAttribute('rel', 'noopener noreferrer')
  })

  // req: F-025.Req-2
  it('placée après les réglages et avant la barre d’actions ; rien de mémorisé', async () => {
    demarrerApp()
    await ouvrirReglages()

    const section = aPropos()
    const vibrations = screen.getByRole('switch', { name: 'Vibrations' })
    const retour = screen.getByRole('button', { name: 'Retour' })
    expect(vibrations.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(section.compareDocumentPosition(retour)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(localStorage.getItem('undercover:preferences')).toBeNull()
  })

  // req: F-025.Req-6
  it('« English » : section et lien traduits aussitôt, numéro et commit inchangés', async () => {
    demarrerApp()
    await ouvrirReglages()

    await userEvent.click(screen.getByRole('radio', { name: 'English' }))

    const section = aPropos(en['apropos.titre'])
    expect(screen.getByRole('heading', { level: 2, name: 'About' })).toBeInTheDocument()
    expect(within(section).getByText(VERSION)).toBeInTheDocument()
    const lien = within(section).getByRole('link', { name: 'Changelog (opens in a new tab)' })
    expect(lien).toHaveTextContent(/^Changelog/)
  })
})

describe('accueil : mention de la version (F-025)', () => {
  // req: F-025.Req-3
  it('en bas de l’accueil, sous les boutons : texte simple, ni lien ni bouton, hors tabulation', () => {
    demarrerApp()

    const mention = screen.getByText(VERSION)
    expect(mention.closest('a, button')).toBeNull()
    expect(mention).not.toHaveAttribute('tabindex')
    const reglages = screen.getByRole('button', { name: 'Réglages' })
    expect(reglages.compareDocumentPosition(mention)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    const main = screen.getByRole('main')
    expect(main.lastElementChild).toBe(mention)
  })

  // req: F-025.Req-3
  it('sous le bouton « Installer l’app » et le rappel de sauvegarde', () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer(
      Array.from({ length: 10 }, (_, i) =>
        unResultat({ id: `p${i}`, date: `2026-11-20T${String(i).padStart(2, '0')}:00:00.000Z` }),
      ),
    )
    demarrerApp({ installation: installationNonInstallee })

    const mention = screen.getByText(VERSION)
    const installer = screen.getByRole('button', { name: 'Installer l’app' })
    const rappel = screen.getByRole('status')
    expect(installer.compareDocumentPosition(mention)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(rappel.compareDocumentPosition(mention)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  // req: F-025.Req-3
  it('pendant une partie : aucune mention', async () => {
    demarrerApp()

    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    expect(screen.queryByText(VERSION)).not.toBeInTheDocument()
  })
})
