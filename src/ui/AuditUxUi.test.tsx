import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Constats de docs/audits/2026-12-04-ux-ui.md traités dans l'interface (hors CSS pur).
const TROIS = ['Alice', 'Bruno', 'Chloé']
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']

const titre = (nom: string) => screen.getByRole('heading', { name: nom })
const accueil = () => screen.getByRole('heading', { name: /^Qui est l.intrus/ })
const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const valeurDuRole = (role: string) =>
  within(screen.getByRole('group', { name: role })).getByTestId('valeur').textContent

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

async function lancerAvec(noms: string[]) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  const app = demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  return app
}

describe('constat 9 : bouton retour du système', () => {
  it('hors partie, il ramène à l’accueil au lieu de fermer l’application', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Historique' }))
    expect(titre('Historique')).toBeInTheDocument()

    await retourSysteme()

    expect(accueil()).toBeInTheDocument()
  })

  it('après un « Retour » de l’app, l’entrée est consommée : le retour suivant revient encore à l’accueil', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Historique' }))
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    await waitFor(() => expect(accueil()).toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))

    await retourSysteme()

    expect(accueil()).toBeInTheDocument()
  })

  it('en partie, il est sans effet : la partie continue', async () => {
    await lancerAvec(TROIS)

    await retourSysteme()
    expect(titre('Distribution des mots')).toBeInTheDocument()
    await retourSysteme()
    expect(titre('Distribution des mots')).toBeInTheDocument()
  })

  it('préparation modifiée : il demande confirmation, comme « Retour »', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nom du joueur' }), 'David')
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))

    await retourSysteme()

    expect(screen.getByRole('alertdialog')).toHaveTextContent('Quitter sans lancer ?')
    await userEvent.click(oui())
    expect(accueil()).toBeInTheDocument()
  })
})

describe('constat 12 : préparation vide', () => {
  it('la consigne ne s’affiche qu’une fois, et décrit « Lancer »', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    expect(screen.queryByText('3 joueurs minimum')).toBeNull()
    expect(screen.getByRole('button', { name: 'Lancer' })).toHaveAccessibleDescription(
      'Ajoute au moins 3 joueurs pour lancer une partie.',
    )
  })
})

describe('constats 19 et 20 : historique et classement', () => {
  it('états vides : une invitation à agir, un texte propre au classement', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Historique' }))
    expect(
      screen.getByText(
        'Aucune partie jouée pour l’instant. Lance une partie depuis l’accueil : elle apparaîtra ici.',
      ),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))
    expect(
      screen.getByText('Le classement apparaîtra après la première partie enregistrée.'),
    ).toBeInTheDocument()
  })
})

describe('constat 21 : actions destructrices signalées', () => {
  it('« Abandonner » a le style danger', async () => {
    await lancerAvec(TROIS)
    expect(screen.getByRole('button', { name: 'Abandonner' })).toHaveClass('bouton--danger')
  })
})

describe('constat 23 : action principale en principal', () => {
  it('Mes paires : « Ajouter la paire » principal, « Retour » secondaire', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Mes paires' }))
    expect(screen.getByRole('button', { name: 'Ajouter la paire' })).toHaveClass('bouton--primaire')
    expect(screen.getByRole('button', { name: 'Retour' })).not.toHaveClass('bouton--primaire')
  })

  it('Sauvegarde : « Exporter mes données » principal, « Retour » secondaire', async () => {
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Sauvegarde' }))
    expect(screen.getByRole('button', { name: 'Exporter mes données' })).toHaveClass(
      'bouton--primaire',
    )
    expect(screen.getByRole('button', { name: 'Retour' })).not.toHaveClass('bouton--primaire')
  })
})

describe('constat 27 : accueil', () => {
  it('« Nouvelle partie » d’abord, puis « Règles du jeu » en tête des autres', () => {
    demarrerApp()
    const boutons = screen.getAllByRole('button').filter((b) => b.closest('main'))
    expect(boutons.map((b) => b.textContent)).toEqual([
      'Nouvelle partie',
      'Règles du jeu',
      'Historique',
      'Classement',
      'Mes paires',
      'Sauvegarde',
      // F-022 Req-1 : bouton secondaire « Réglages ».
      'Réglages',
      // F-024 Req-1 : sous les autres boutons, tant que l'app n'est pas installée.
      'Installer l’app',
    ])
  })
})

// Audit UX/UI du 2026-12-10, constat 9 : l'icône d'espion, décorative, occupe le vide central.
describe('audit 2026-12-10, constat 9 : accueil', () => {
  it('montre l’icône d’espion, décorative, entre le titre et les boutons', () => {
    demarrerApp()

    const main = screen.getByRole('main')
    const illustration = within(main).getByTestId('accueil-illustration')
    expect(illustration).toHaveAttribute('aria-hidden', 'true')
    expect(illustration.compareDocumentPosition(screen.getByRole('heading', { level: 1 }))).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    )
    expect(
      illustration.compareDocumentPosition(screen.getByRole('button', { name: 'Nouvelle partie' })),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })
})

describe('constat 28 : écran gardé allumé pendant la partie', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  function fauxWakeLock() {
    const release = vi.fn(async () => {})
    const request = vi.fn(async () => ({ release }))
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    return { request, release }
  }

  it('le verrou est demandé en partie, puis relâché à la sortie', async () => {
    const { request, release } = fauxWakeLock()
    await lancerAvec(TROIS)
    expect(request).toHaveBeenCalledWith('screen')

    await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
    await userEvent.click(oui())

    await waitFor(() => expect(release).toHaveBeenCalled())
  })

  it('pas de verrou hors partie, ni d’erreur si le navigateur ne le connaît pas', async () => {
    const { request } = fauxWakeLock()
    demarrerApp().unmount()
    expect(request).not.toHaveBeenCalled()
    Reflect.deleteProperty(navigator, 'wakeLock')
    await lancerAvec(TROIS)
  })

  it('un verrou obtenu après la sortie de la partie est relâché aussitôt', async () => {
    const release = vi.fn(async () => {})
    let accorder: (verrou: { release: typeof release }) => void = () => {}
    const request = vi.fn(
      () => new Promise<{ release: typeof release }>((resoudre) => (accorder = resoudre)),
    )
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    await lancerAvec(TROIS)
    await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
    await userEvent.click(oui())
    expect(release).not.toHaveBeenCalled()

    await act(async () => accorder({ release }))

    expect(release).toHaveBeenCalled()
  })

  it('un refus du navigateur est sans effet sur la partie', async () => {
    const request = vi.fn(async () => {
      throw new Error('refusé')
    })
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    await lancerAvec(TROIS)
    expect(titre('Distribution des mots')).toBeInTheDocument()
  })
})

describe('constat 29 : réglages de la dernière partie reproposés', () => {
  it('répartition et rôles spéciaux de la dernière partie lancée, à la nouvelle partie', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.click(screen.getByRole('button', { name: 'Undercover : un de plus' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mr. White : un de moins' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Fantôme/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
    await userEvent.click(oui())

    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    expect(valeurDuRole('Undercover')).toBe('2')
    expect(valeurDuRole('Mr. White')).toBe('0')
    expect(screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Fantôme/ })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Vengeur/ })).toBeChecked()
  })
})

describe('constat 25 : barre du navigateur dans la couleur du thème', () => {
  it('theme-color suit le thème choisi', async () => {
    demarrerApp()
    const couleur = () =>
      document.querySelector('meta[name="theme-color"]')?.getAttribute('content')
    expect(couleur()).toBe('#0071e3')

    await userEvent.click(screen.getByRole('button', { name: 'Thème sombre' }))
    expect(couleur()).toBe('#1c1c1e')
  })
})
