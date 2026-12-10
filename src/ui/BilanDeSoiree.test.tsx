import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PaireDeMots } from '../mots'
import { creerPaire } from '../mots/domain/paireDeMots'
import { demarrerApp, dependancesDeTest, type OptionsDemarrage } from '../test/demarrerApp'
import { unResultat } from '../test/resultats'

// F-020 Req-6 : raccourci « Bilan de la soirée » sur la fin et la préparation, puis retour sans
// perte. Horloge des tests : HORODATAGE (2026-12-02 10:15:30 UTC) ; aléatoire 0.99 : Alice et
// Bruno Civils, Chloé Undercover.
const TROIS = ['Alice', 'Bruno', 'Chloé']
const BILAN = 'Bilan de la soirée'
const lireHistorique = () =>
  JSON.parse(localStorage.getItem('undercover:historique') ?? 'null')?.donnee
const raccourci = () => screen.queryByRole('button', { name: BILAN })
const ouvrirBilan = () => userEvent.click(screen.getByRole('button', { name: BILAN }))
const retourALaPartie = () =>
  userEvent.click(screen.getByRole('button', { name: 'Retour à la partie' }))
const podium = () => screen.getByRole('list', { name: 'Podium du soir' })

afterEach(() => {
  vi.restoreAllMocks()
})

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

/** Joue une partie à 3 jusqu'à la victoire des Civils (Chloé éliminée). */
async function jouerJusquALaFin(options: OptionsDemarrage = {}) {
  dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
  const app = demarrerApp(options)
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
  return app
}

/** Une partie jouée ce soir, enregistrée avant l'ouverture de l'application. */
function soireeEnCours() {
  dependancesDeTest().dependancesPartie.historique.enregistrer([
    unResultat({ id: 'ce-soir', date: '2026-12-02T09:30:00.000Z' }),
  ])
}

async function ouvrirPreparation(options: OptionsDemarrage = {}) {
  const app = demarrerApp(options)
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  return app
}

describe('raccourci depuis l’écran de fin', () => {
  // req: F-020.Req-6
  it('jamais affiché d’office ; ouvre « Ce soir » avec la partie finie ; « Retour à la partie » rend la fin intacte', async () => {
    await jouerJusquALaFin()

    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    await ouvrirBilan()

    expect(screen.getByRole('tab', { name: 'Ce soir' })).toHaveAttribute('aria-selected', 'true')
    expect(within(podium()).getByText('Alice')).toBeInTheDocument()
    expect(within(podium()).getByText('Chloé')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retour' })).not.toBeInTheDocument()

    await retourALaPartie()

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }),
    ).toBeInTheDocument()
    expect(raccourci()).toBeInTheDocument()
    expect(lireHistorique()).toHaveLength(1)
  })

  // req: F-020.Req-6
  it('retour du système depuis le bilan : retour à l’écran de fin', async () => {
    await jouerJusquALaFin()
    await ouvrirBilan()

    await retourSysteme()

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    // Le retour suivant reste sans effet sur la fin (constat 9).
    await retourSysteme()
    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
  })

  // req: F-020.Req-6
  it('enregistrement échoué : pas de raccourci ; il apparaît après un « Réessayer » réussi', async () => {
    const original = Storage.prototype.setItem
    const espion = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      cle: string,
      valeur: string,
    ) {
      if (cle === 'undercover:historique') throw new DOMException('plein', 'QuotaExceededError')
      original.call(this, cle, valeur)
    })
    await jouerJusquALaFin()

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(raccourci()).not.toBeInTheDocument()

    espion.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

    expect(raccourci()).toBeInTheDocument()
  })

  // req: F-020.Req-6
  it('« Rejouer » en cours de chargement : le raccourci est inactif', async () => {
    let chargements = 0
    let terminer: (paires: readonly PaireDeMots[]) => void = () => {}
    await jouerJusquALaFin({
      chargerCandidates: () =>
        chargements++ === 0
          ? Promise.resolve([creerPaire('girafe', 'zèbre')])
          : new Promise((resoudre) => {
              terminer = resoudre
            }),
    })

    await userEvent.click(screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }))

    expect(raccourci()).toBeDisabled()
    await act(async () => terminer([creerPaire('girafe', 'zèbre')]))
    expect(screen.getByRole('heading', { name: 'Distribution des mots' })).toBeInTheDocument()
    expect(raccourci()).not.toBeInTheDocument()
  })
})

describe('raccourci depuis la préparation', () => {
  // req: F-020.Req-6
  it('saisie conservée : joueur ajouté et rôles spéciaux cochés, sans confirmation de perte', async () => {
    soireeEnCours()
    await ouvrirPreparation()
    await userEvent.type(screen.getByRole('textbox', { name: 'Nom du joueur' }), 'Fanny')
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }))

    await ouvrirBilan()
    expect(screen.getByRole('tab', { name: 'Ce soir' })).toHaveAttribute('aria-selected', 'true')
    await retourALaPartie()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(screen.getByText('Fanny')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /^Fantôme/ })).toBeChecked()

    // « Retour » de la préparation garde son comportement : la liste a changé, il confirme.
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Quitter sans lancer ?')
  })

  // req: F-020.Req-6
  it('retour du système depuis le bilan : retour à la préparation, sans confirmation', async () => {
    soireeEnCours()
    await ouvrirPreparation()
    await userEvent.type(screen.getByRole('textbox', { name: 'Nom du joueur' }), 'Fanny')
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
    await ouvrirBilan()

    await retourSysteme()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText('Fanny')).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  // req: F-020.Req-6
  it('lancement refusé : le message reste affiché au retour du bilan', async () => {
    soireeEnCours()
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    await ouvrirPreparation({ candidates: [] })
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await screen.findByRole('alert')

    await ouvrirBilan()
    await retourALaPartie()

    expect(screen.getByRole('alert')).toHaveTextContent('aucune paire de mots disponible')
  })

  // req: F-020.Req-6
  it('« Lancer » en cours de chargement : le raccourci est inactif', async () => {
    soireeEnCours()
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    await ouvrirPreparation({ chargerCandidates: () => new Promise(() => {}) })

    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))

    expect(raccourci()).toBeDisabled()
  })

  // req: F-020.Req-6
  it('pas de soirée en cours (dernière partie il y a plus de 6 h) : pas de raccourci', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([
      unResultat({ id: 'hier', date: '2026-12-02T04:15:29.000Z' }),
    ])
    await ouvrirPreparation()

    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(raccourci()).not.toBeInTheDocument()
  })
})

describe('raccourci absent ailleurs', () => {
  // req: F-020.Req-6
  it('pendant la partie : pas de raccourci, même avec une soirée en cours', async () => {
    soireeEnCours()
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    await ouvrirPreparation()
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })

    expect(raccourci()).not.toBeInTheDocument()
  })
})
