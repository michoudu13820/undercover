import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { MiseAJourApp } from '../partage/miseAJour'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Aléatoire par défaut (0.99) : 3 joueurs - Alice, Bruno Civils, Chloé Undercover.
const TROIS = ['Alice', 'Bruno', 'Chloé']

/** Faux service worker : `versionPrete()` simule une nouvelle version en attente. */
function fausseMiseAJour() {
  let rappel: (() => void) | null = null
  const miseAJour: MiseAJourApp = {
    ecouter: (r) => {
      rappel = r
      return () => {
        rappel = null
      }
    },
    appliquer: vi.fn(),
  }
  const versionPrete = () =>
    act(() => {
      rappel?.()
    })
  return { miseAJour, versionPrete, appliquer: miseAJour.appliquer as ReturnType<typeof vi.fn> }
}

async function lancer(miseAJour: MiseAJourApp) {
  dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
  const app = demarrerApp({ miseAJour })
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  return app
}

const abandonner = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
  await userEvent.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
  )
}

describe('mise à jour automatique hors partie', () => {
  // req: NF-002.Req-3
  it('sur l’accueil, une nouvelle version prête est appliquée aussitôt, une seule fois', () => {
    const { miseAJour, versionPrete, appliquer } = fausseMiseAJour()
    demarrerApp({ miseAJour })

    versionPrete()
    versionPrete()

    expect(appliquer).toHaveBeenCalledOnce()
  })

  // req: NF-002.Req-3
  it('pendant une partie, la mise à jour attend ; elle est appliquée au retour à l’accueil', async () => {
    const { miseAJour, versionPrete, appliquer } = fausseMiseAJour()
    await lancer(miseAJour)

    versionPrete()
    expect(appliquer).not.toHaveBeenCalled()

    await abandonner()

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(appliquer).toHaveBeenCalledOnce()
  })

  // req: NF-002.Req-3
  it('sur la préparation, la mise à jour attend (liste en cours de saisie) ; appliquée au retour', async () => {
    const { miseAJour, versionPrete, appliquer } = fausseMiseAJour()
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    demarrerApp({ miseAJour })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    versionPrete()
    expect(appliquer).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(appliquer).toHaveBeenCalledOnce()
  })

  // req: NF-002.Req-3
  it('sur l’écran de fin, la mise à jour attend (points affichés) ; appliquée après « Accueil »', async () => {
    const { miseAJour, versionPrete, appliquer } = fausseMiseAJour()
    await lancer(miseAJour)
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

    versionPrete()
    expect(appliquer).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Accueil' }))
    expect(appliquer).toHaveBeenCalledOnce()
  })

  // req: NF-002.Req-3
  it('cesse d’écouter quand l’application est démontée', () => {
    const { miseAJour, versionPrete, appliquer } = fausseMiseAJour()
    const app = demarrerApp({ miseAJour })

    app.unmount()
    versionPrete()

    expect(appliquer).not.toHaveBeenCalled()
  })
})
