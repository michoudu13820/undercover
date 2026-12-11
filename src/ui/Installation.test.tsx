import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { EtatInstallation, Installation } from '../partage/installation'
import { demarrerApp } from '../test/demarrerApp'

const INSTALLER = 'Installer l’app'
const boutonInstaller = () => screen.getByRole('button', { name: INSTALLER })
const feuille = () => screen.getByRole('dialog', { name: 'Installer Undercover' })

/** Faux port `Installation` : état piloté par le test ; `apresInvite` = état après l'invite native. */
function fausseInstallation(initial: EtatInstallation, apresInvite?: EtatInstallation) {
  let etat = initial
  const ecouteurs = new Set<() => void>()
  const changer = (suivant: EtatInstallation) => {
    etat = suivant
    act(() => ecouteurs.forEach((rappel) => rappel()))
  }
  const installation = {
    etat: () => etat,
    ecouter(rappel: () => void) {
      ecouteurs.add(rappel)
      return () => {
        ecouteurs.delete(rappel)
      }
    },
    demanderInstallation: vi.fn(async () => {
      if (apresInvite) changer(apresInvite)
    }),
  } satisfies Installation
  return { installation, changer }
}

/** Geste ou bouton retour du système (Android) : recule d'une entrée d'historique. */
async function retourSysteme() {
  const evenement = new Promise((resoudre) =>
    window.addEventListener('popstate', resoudre, { once: true }),
  )
  await act(async () => {
    history.back()
    await evenement
  })
}

describe('bouton « Installer l’app » (F-024)', () => {
  // req: F-024.Req-1
  it('affiché sur l’accueil quand l’app n’est pas installée, masqué en mode installé', () => {
    const { unmount } = demarrerApp({
      installation: fausseInstallation('consigneGenerique').installation,
    })
    expect(boutonInstaller()).toBeInTheDocument()
    unmount()

    demarrerApp({ installation: fausseInstallation('installee').installation })

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: INSTALLER })).not.toBeInTheDocument()
  })

  // req: F-024.Req-1
  // req: F-024.Req-2
  it('invite native disponible : l’appui l’ouvre ; acceptée, le bouton disparaît sans recharger', async () => {
    const { installation } = fausseInstallation('invite', 'installee')
    demarrerApp({ installation })

    await userEvent.click(boutonInstaller())

    expect(installation.demanderInstallation).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: INSTALLER })).not.toBeInTheDocument()
  })

  // req: F-024.Req-2
  it('invite refusée : le bouton reste et ouvre ensuite la consigne générique', async () => {
    const { installation } = fausseInstallation('invite', 'consigneGenerique')
    demarrerApp({ installation })

    await userEvent.click(boutonInstaller())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(boutonInstaller())

    expect(feuille()).toHaveTextContent(
      'Ouvrez le menu du navigateur et choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil », si votre navigateur le propose.',
    )
    expect(installation.demanderInstallation).toHaveBeenCalledTimes(1)
  })

  // req: F-024.Req-1
  it('appinstalled : le bouton disparaît sans recharger', () => {
    const { installation, changer } = fausseInstallation('consigneGenerique')
    demarrerApp({ installation })

    changer('installee')

    expect(screen.queryByRole('button', { name: INSTALLER })).not.toBeInTheDocument()
  })

  // req: F-024.Req-2
  // req: F-024.Req-6
  it('iOS : feuille illustrée « Partager », « Sur l’écran d’accueil », « Ajouter » ; Échap la ferme, focus rendu', async () => {
    demarrerApp({ installation: fausseInstallation('consigneIos').installation })

    await userEvent.click(boutonInstaller())

    const etapes = within(feuille()).getAllByRole('listitem')
    expect(etapes.map((etape) => etape.textContent)).toEqual([
      'Touchez « Partager » (l’icône carré et flèche).',
      'Choisissez « Sur l’écran d’accueil ».',
      'Touchez « Ajouter ».',
    ])
    // Illustrations décoratives : chaque étape est aussi écrite.
    expect(feuille().querySelectorAll('svg[aria-hidden="true"]').length).toBeGreaterThan(0)
    expect(within(feuille()).getByRole('button', { name: 'Fermer' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(boutonInstaller()).toHaveFocus()
  })

  // req: F-024.Req-2
  it('Firefox Android : feuille « menu ⋮ » puis « Installer » ; « Fermer » la ferme, focus rendu', async () => {
    demarrerApp({ installation: fausseInstallation('consigneFirefox').installation })

    await userEvent.click(boutonInstaller())

    expect(
      within(feuille())
        .getAllByRole('listitem')
        .map((etape) => etape.textContent),
    ).toEqual([
      'Ouvrez le menu « ⋮ » du navigateur.',
      'Choisissez « Installer » (ou « Ajouter à l’écran d’accueil »).',
    ])
    await userEvent.click(within(feuille()).getByRole('button', { name: 'Fermer' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(boutonInstaller()).toHaveFocus()
  })

  // req: F-024.Req-6
  it('feuille au clavier : modale, focus piégé (Tab reste dans la feuille)', async () => {
    demarrerApp()
    await userEvent.click(boutonInstaller())

    expect(feuille()).toHaveAttribute('aria-modal', 'true')
    await userEvent.tab()
    expect(within(feuille()).getByRole('button', { name: 'Fermer' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(within(feuille()).getByRole('button', { name: 'Fermer' })).toHaveFocus()
  })

  // req: F-024.Req-2
  it('le retour du système ferme la feuille sans quitter l’accueil', async () => {
    demarrerApp()
    await userEvent.click(boutonInstaller())

    await retourSysteme()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-024.Req-2
  // req: F-024.Req-4
  it('écran Sauvegarde : le retour du système ferme la feuille et reste sur l’écran ; « Fermer » aussi', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Sauvegarde' }))
    await userEvent.click(boutonInstaller())

    await retourSysteme()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Sauvegarde' })).toBeInTheDocument()
    await userEvent.click(boutonInstaller())
    const entreeConsommee = new Promise((resoudre) =>
      window.addEventListener('popstate', resoudre, { once: true }),
    )
    await userEvent.click(within(feuille()).getByRole('button', { name: 'Fermer' }))
    await act(async () => {
      await entreeConsommee
    })
    expect(screen.getByRole('heading', { level: 1, name: 'Sauvegarde' })).toBeInTheDocument()
    // Le retour suivant quitte l'écran, comme sans feuille.
    await retourSysteme()
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-024.Req-6
  it('changement de langue feuille ouverte : textes traduits, feuille ouverte', async () => {
    demarrerApp()
    await userEvent.click(boutonInstaller())

    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    expect(screen.getByRole('dialog', { name: 'Install Undercover' })).toHaveTextContent(
      'Open the browser menu and choose “Install app” or “Add to Home screen”, if your browser offers it.',
    )
    expect(screen.getByRole('button', { name: 'Install the app' })).toBeInTheDocument()
  })
})
