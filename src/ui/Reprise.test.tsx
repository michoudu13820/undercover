import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { demarrerApp, dependancesDeTest, HORODATAGE } from '../test/demarrerApp'

// Aléatoire par défaut (0.99) : cartes non mélangées - 5 joueurs : Alice, Bruno, Chloé Civils,
// David Undercover, Emma Mr. White ; premier à parler au tour 1 : David.
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const CLE_PARTIE = 'undercover:partieEnCours'

afterEach(() => {
  vi.restoreAllMocks()
})

async function lancerEtDistribuer() {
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
  return app
}

async function eliminer(nom: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
  await userEvent.click(
    within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
      name: nom,
    }),
  )
  await userEvent.click(
    within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
  )
}

/** Ferme puis rouvre l'application : la partie doit reprendre à l'identique. */
function rouvrir(app: { unmount: () => void }) {
  const avant = localStorage.getItem(CLE_PARTIE)
  app.unmount()
  const rouverte = demarrerApp()
  return { rouverte, avant }
}

describe('reprise d’une partie à chaque état', () => {
  // req: F-001.Req-11
  it('tour de parole : même tour, même ordre de parole', async () => {
    const app = await lancerEtDistribuer()

    const { avant } = rouvrir(app)

    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
    expect(screen.getByText('Tour 1')).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Ordre de parole' }))
        .getAllByRole('button')
        .map((carte) => carte.getAttribute('aria-label')),
    ).toEqual(['1. David', '2. Emma', '3. Alice', '4. Bruno', '5. Chloé'])
    expect(localStorage.getItem(CLE_PARTIE)).toBe(avant)
  })

  // req: F-001.Req-11
  it('élimination : l’annonce du joueur éliminé et de son rôle', async () => {
    const app = await lancerEtDistribuer()
    await eliminer('Alice')

    rouvrir(app)

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
    expect(screen.getByText('Alice quitte la partie.')).toBeInTheDocument()
    expect(screen.getByText('Son rôle : Civil')).toBeInTheDocument()
  })

  // req: F-001.Req-11
  it('vote du tour 2 : l’éliminé du tour 1 n’est plus désignable', async () => {
    const app = await lancerEtDistribuer()
    await eliminer('David')
    // David (Undercover) éliminé : Emma (Mr. White) reste en vie, la partie continue.
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))

    rouvrir(app)

    expect(screen.getByRole('heading', { name: 'Vote' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Désigner l’éliminé' }))
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bruno', 'Chloé', 'Emma'])
    expect(JSON.parse(localStorage.getItem(CLE_PARTIE)!).donnee).toMatchObject({
      tour: 2,
      eliminations: [{ tour: 1, joueurId: 'j4' }],
    })
  })

  // req: F-001.Req-10
  // req: F-001.Req-11
  it('fin non enregistrée (quota toujours dépassé) : écran de fin et « Réessayer » restitués', async () => {
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      cle: string,
      valeur: string,
    ) {
      if (cle === 'undercover:historique') throw new DOMException('plein', 'QuotaExceededError')
      original.call(this, cle, valeur)
    })
    const app = await lancerEtDistribuer()
    await eliminer('David')
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    await eliminer('Emma')
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Ta réponse' }), 'lion')
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }))
    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()

    rouvrir(app)

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('la mémoire de l’application est pleine')
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
    expect(localStorage.getItem(CLE_PARTIE)).not.toBeNull()
  })
})

describe('partie en cours corrompue', () => {
  // req: F-001.Req-11
  it('accueil sans partie, valeur mise de côté, erreur journalisée (opération, clé, cause, app)', () => {
    localStorage.setItem(CLE_PARTIE, '{corrompu')

    const { journal } = demarrerApp()

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(localStorage.getItem(CLE_PARTIE)).toBeNull()
    expect(localStorage.getItem(`undercover:corrompu:partieEnCours:${HORODATAGE}`)).toBe(
      '{corrompu',
    )
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'stockage.lire',
      objet: 'partieEnCours',
      cause: expect.any(SyntaxError),
      correlation: 'app',
    })
  })
})
