import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { PaireDeMots } from '../../mots'
import { creerPaire } from '../../mots/domain/paireDeMots'
import { demarrerApp, dependancesDeTest, type OptionsDemarrage } from '../../test/demarrerApp'

// Aléatoire par défaut (demarrerApp) : rôles non mélangés et mot des Civils = « zèbre ».
// 5 joueurs, répartition proposée : Alice, Bruno, Chloé Civils ; David Undercover ; Emma Mr. White.
const NOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const MOT_CIVILS = 'zèbre'
const MOT_UNDERCOVER = 'girafe'
const CLE_PARTIE = 'undercover:partieEnCours'

const partieStockee = () => {
  const brut = localStorage.getItem(CLE_PARTIE)
  return brut === null ? null : JSON.parse(brut).donnee
}
const motsDansLeDom = () =>
  [MOT_CIVILS, MOT_UNDERCOVER].filter((mot) => document.body.innerHTML.includes(mot))

/** Ouvre l'app avec une liste mémorisée et lance la partie. */
async function lancer(noms = NOMS, options: OptionsDemarrage = {}) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  const app = demarrerApp(options)
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  return app
}

const cartes = () => within(screen.getByRole('list', { name: 'Joueurs' })).getAllByRole('button')
const carte = (nom: string) =>
  within(screen.getByRole('list', { name: 'Joueurs' })).getByRole('button', { name: nom })
const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const non = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Non' })
const masquer = () => screen.getByRole('button', { name: 'J’ai mémorisé, masquer' })

async function reveler(nom: string) {
  await userEvent.click(carte(nom))
  await userEvent.click(oui())
}

async function distribuerJusqua(nom: string) {
  for (const joueur of NOMS) {
    if (joueur === nom) return
    await reveler(joueur)
    await userEvent.click(masquer())
  }
}

function passerEnArrierePlanPuisRevenir() {
  const changer = (etat: DocumentVisibilityState) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: etat })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }
  changer('hidden')
  changer('visible')
}

describe('lancement et distribution des mots', () => {
  // req: F-001.Req-2
  // req: F-001.Req-4
  // req: F-001.Req-11
  it('lance la partie : cartes dans l’ordre de la liste, seule celle du premier joueur active, partie enregistrée', async () => {
    await lancer()

    expect(cartes().map((bouton) => bouton.textContent)).toEqual(NOMS)
    expect(carte('Alice')).toBeEnabled()
    for (const nom of NOMS.slice(1)) expect(carte(nom)).toBeDisabled()
    expect(
      screen.getByText('Passe le téléphone à Alice, puis touche sa carte.'),
    ).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
    expect(partieStockee()).toMatchObject({
      etat: { nom: 'distribution', joueur: 0, revele: false },
      paire: { motCivils: MOT_CIVILS, motUndercover: MOT_UNDERCOVER },
    })
  })

  // req: F-001.Req-3
  it('compte la paire comme jouée dès le lancement', async () => {
    await lancer()

    expect(dependancesDeTest().dependancesPartie.pairesRecentes.lire()).toEqual(['girafe|zebre'])
  })

  // req: F-001.Req-3
  it('refuse le lancement sans paire disponible : message, préparation conservée, erreur journalisée', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(NOMS)
    const { journal } = demarrerApp({ candidates: [] })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de lancer : aucune paire de mots disponible.',
    )
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'mots.tirerPaire', correlation: 'app' }),
    )
  })

  // req: F-001.Req-3
  // source: revue docs/audits/2026-12-03-review.md (🟠 échec du lancement non traité) ; AGENTS.md « Diagnostic des erreurs »
  it('signale un échec du chargement des paires (chunk absent après redéploiement) et le journalise', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(NOMS)
    const panne = new TypeError('Failed to fetch dynamically imported module')
    const { journal } = demarrerApp({ chargerCandidates: () => Promise.reject(panne) })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de lancer la partie. Recharge l’application puis réessaie.',
    )
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'partie.lancer',
      objet: 'partie',
      cause: panne,
      correlation: 'app',
    })
  })

  // req: F-001.Req-1
  // req: F-001.Req-11
  // source: revue docs/audits/2026-12-03-review.md (🟡 « Retour » pendant le lancement)
  it('n’enregistre aucune partie quand on quitte la préparation pendant le lancement', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(['Alice', 'Bruno', 'Chloé'])
    let terminerChargement: (paires: readonly PaireDeMots[]) => void = () => {}
    demarrerApp({
      chargerCandidates: () =>
        new Promise((resoudre) => {
          terminerChargement = resoudre
        }),
    })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))

    await act(async () => terminerChargement([creerPaire('girafe', 'zèbre')]))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
  })

  // req: F-001.Req-4
  it('révèle le mot après la confirmation « Je confirme, je suis bien Alice »', async () => {
    await lancer()

    await userEvent.click(carte('Alice'))

    const fenetre = screen.getByRole('alertdialog', { name: 'Je confirme, je suis bien Alice' })
    expect(within(fenetre).getByRole('button', { name: 'Oui' })).toBeInTheDocument()
    expect(within(fenetre).getByRole('button', { name: 'Non' })).toHaveFocus()
    expect(motsDansLeDom()).toEqual([])

    await userEvent.click(oui())

    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(masquer()).toHaveFocus()
    expect(partieStockee().etat).toEqual({ nom: 'distribution', joueur: 0, revele: true })
  })

  // req: F-001.Req-4
  it.each([
    ['NON', () => userEvent.click(non())],
    ['Échap', () => userEvent.keyboard('{Escape}')],
  ])('ne révèle rien sur %s : c’est toujours le tour d’Alice', async (_cas, refuser) => {
    await lancer()
    await userEvent.click(carte('Alice'))

    await refuser()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
    expect(carte('Alice')).toBeEnabled()
    expect(partieStockee().etat).toEqual({ nom: 'distribution', joueur: 0, revele: false })
  })

  // req: F-001.Req-4
  it('affiche « Tu es Mr. White » sans aucun mot à Mr. White, et le mot des Undercover à l’Undercover', async () => {
    await lancer()
    await distribuerJusqua('David')

    await reveler('David')
    expect(screen.getByText(MOT_UNDERCOVER)).toBeInTheDocument()
    await userEvent.click(masquer())

    await reveler('Emma')
    expect(screen.getByText('Tu es Mr. White')).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
  })

  // req: F-001.Req-4
  it('masque le mot (absent du DOM) et passe au joueur suivant', async () => {
    await lancer()
    await reveler('Alice')

    await userEvent.click(masquer())

    expect(motsDansLeDom()).toEqual([])
    expect(carte('Bruno')).toBeEnabled()
    expect(carte('Bruno')).toHaveFocus()
    expect(carte('Alice')).toBeDisabled()
    expect(partieStockee().etat).toEqual({ nom: 'distribution', joueur: 1, revele: false })
  })

  // req: F-001.Req-4
  it('masque automatiquement la carte quand l’app passe en arrière-plan ; il faut reconfirmer', async () => {
    await lancer()
    await reveler('Alice')

    passerEnArrierePlanPuisRevenir()

    expect(motsDansLeDom()).toEqual([])
    expect(carte('Alice')).toBeEnabled()
    expect(partieStockee().etat).toEqual({ nom: 'distribution', joueur: 0, revele: false })
    await userEvent.click(carte('Alice'))
    expect(
      screen.getByRole('alertdialog', { name: 'Je confirme, je suis bien Alice' }),
    ).toBeInTheDocument()
  })

  // req: F-001.Req-4
  // req: F-001.Req-11
  it('au rechargement pendant une révélation, la carte d’Alice est masquée et le mot absent du DOM', async () => {
    const app = await lancer()
    await reveler('Alice')

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('heading', { name: 'Distribution des mots' })).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
    expect(carte('Alice')).toBeEnabled()
    expect(partieStockee().etat).toEqual({ nom: 'distribution', joueur: 0, revele: false })
  })

  // req: F-001.Req-4
  it('un double tap sur OUI révèle une seule fois, sans sauter de joueur', async () => {
    await lancer()
    await userEvent.click(carte('Alice'))

    await userEvent.dblClick(oui())

    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(partieStockee().etat).toEqual({ nom: 'distribution', joueur: 0, revele: true })
    await userEvent.click(masquer())
    expect(carte('Bruno')).toBeEnabled()
  })

  // req: F-001.Req-4
  it('passe au tour de parole quand le dernier joueur masque son mot', async () => {
    await lancer()
    await distribuerJusqua('Emma')
    await reveler('Emma')

    await userEvent.click(masquer())

    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
    expect(partieStockee().etat).toEqual({ nom: 'discussion' })
  })

  // req: F-001.Req-11
  it('reprend une partie en cours de distribution à l’ouverture, au joueur dont c’est le tour', async () => {
    const app = await lancer()
    await distribuerJusqua('Chloé')

    app.unmount()
    demarrerApp()

    expect(carte('Chloé')).toBeEnabled()
    expect(carte('Alice')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Nouvelle partie' })).not.toBeInTheDocument()
  })
})

describe('abandon de partie', () => {
  const abandonner = () => userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))

  // req: F-001.Req-12
  // req: F-001.Req-9
  it.each([
    ['carte masquée', async () => {}],
    ['carte révélée', () => reveler('Alice')],
  ])(
    'abandonne la distribution (%s) après confirmation : partie effacée, rien en historique, accueil',
    async (_cas, preparer) => {
      await lancer()
      await preparer()

      await abandonner()
      expect(
        screen.getByRole('alertdialog', { name: 'Abandonner la partie ?' }),
      ).toBeInTheDocument()
      await userEvent.click(oui())

      expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
      expect(motsDansLeDom()).toEqual([])
      expect(partieStockee()).toBeNull()
      expect(localStorage.getItem('undercover:historique')).toBeNull()
      expect(dependancesDeTest().dependancesPartie.pairesRecentes.lire()).toEqual(['girafe|zebre'])
    },
  )

  // req: F-001.Req-12
  it.each([
    ['NON', () => userEvent.click(non())],
    ['Échap', () => userEvent.keyboard('{Escape}')],
  ])('continue la partie à l’identique sur %s', async (_cas, refuser) => {
    await lancer()
    await reveler('Alice')
    const avant = localStorage.getItem(CLE_PARTIE)

    await abandonner()
    await refuser()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(localStorage.getItem(CLE_PARTIE)).toBe(avant)
  })

  // req: F-001.Req-12
  it('abandonne depuis le tour de parole', async () => {
    await lancer(['Alice', 'Bruno', 'Chloé'])
    for (const nom of ['Alice', 'Bruno', 'Chloé']) {
      await reveler(nom)
      await userEvent.click(masquer())
    }

    await abandonner()
    await userEvent.click(oui())

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
  })

  // req: F-001.Req-12
  it('abandonne depuis la préparation : accueil, liste mémorisée inchangée', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(['Alice', 'Bruno', 'Chloé'])
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Alice' }))

    await abandonner()
    await userEvent.click(oui())

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(dependancesDeTest().depotJoueursMemorises.lire()).toEqual(['Alice', 'Bruno', 'Chloé'])
    expect(partieStockee()).toBeNull()
  })
})
