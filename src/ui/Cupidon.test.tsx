import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Aléatoire par défaut (demarrerApp, 0.99) : cartes non mélangées, ordre de distribution = liste ;
// chaque rôle spécial va sur la dernière carte libre. 5 joueurs : Alice, Bruno, Chloé Civils ;
// David Undercover ; Emma Mr. White. Cupidon seul : Emma (carte 5) et David (carte 4) liés.
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']

const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const interrupteur = () => screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' })
const caseRole = (nom: string) => screen.getByRole('checkbox', { name: new RegExp(`^${nom}`) })
const carte = (numero: number) =>
  within(screen.getByRole('list', { name: 'Cartes' })).getByRole('button', {
    name: `Carte ${numero}`,
  })
const cestMoi = () => userEvent.click(screen.getByRole('button', { name: 'C’est moi' }))
async function recacher() {
  await userEvent.click(screen.getByText('Touche la carte pour la recacher'))
  if (screen.queryByRole('dialog')) await cestMoi()
}
const continuer = () => userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
const LIE_INCONNU =
  'Ton destin est lié à un joueur qui n’a pas encore choisi sa carte. Revois ta carte au tour de parole pour savoir qui.'

async function preparer(noms: string[]) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(interrupteur())
}

/** Cupidon seul coché, partie lancée, au premier joueur de la distribution. */
async function lancerAvecCupidonSeul() {
  await preparer(CINQ)
  for (const nom of ['Fantôme', 'Vengeur', 'Justicier']) await userEvent.click(caseRole(nom))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  await cestMoi()
}

async function distribuerTout() {
  for (const numero of [1, 2, 3, 4, 5]) {
    await userEvent.click(carte(numero))
    await recacher()
  }
}

describe('Cupidon à la préparation (F-011)', () => {
  // req: F-011
  it('trop de rôles spéciaux pour les joueurs : « Lancer » désactivé, avec la raison', async () => {
    await preparer(CINQ.slice(0, 4))

    expect(screen.getByRole('button', { name: 'Lancer' })).toBeDisabled()
    expect(
      screen.getByText(
        'Trop de rôles spéciaux pour si peu de joueurs : décoche-en un, ou coche « Cumuler les rôles spéciaux » (Cupidon compte pour deux)',
      ),
    ).toBeInTheDocument()

    await userEvent.click(caseRole('Fantôme'))

    expect(screen.getByRole('button', { name: 'Lancer' })).toBeEnabled()
  })
})

describe('Cupidon à la distribution (F-011)', () => {
  // req: F-011
  it('le premier lié à choisir sa carte ne connaît pas encore son lié ; le second, si', async () => {
    await lancerAvecCupidonSeul()
    for (const numero of [1, 2, 3]) {
      await userEvent.click(carte(numero))
      await recacher()
    }

    await userEvent.click(carte(4))
    expect(screen.getByText('Rôle spécial : Cupidon')).toBeInTheDocument()
    expect(screen.getByText(LIE_INCONNU)).toBeInTheDocument()
    await recacher()

    await userEvent.click(carte(5))
    expect(
      screen.getByText(
        'Ton destin est lié à David : si l’un de vous est éliminé, l’autre l’est aussi.',
      ),
    ).toBeInTheDocument()
  })

  // req: F-011
  it('au tour de parole, le lié se revoit sur la tuile', async () => {
    await lancerAvecCupidonSeul()
    await distribuerTout()

    await userEvent.click(screen.getByRole('button', { name: /^\d+\. David$/ }))
    await userEvent.click(oui())

    expect(
      screen.getByText(
        'Ton destin est lié à Emma : si l’un de vous est éliminé, l’autre l’est aussi.',
      ),
    ).toBeInTheDocument()
  })
})

describe('élimination par le destin (F-011)', () => {
  // req: F-011
  it('l’élimination d’un lié emporte l’autre, annoncé ; la fin le montre', async () => {
    await lancerAvecCupidonSeul()
    await distribuerTout()
    await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))

    await userEvent.click(
      within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
        name: 'David',
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Révéler son rôle' }))
    expect(screen.getByText('David quitte la partie.')).toBeInTheDocument()
    expect(screen.getByText('Rôle spécial : Cupidon')).toBeInTheDocument()

    await continuer()

    expect(screen.getByText('Emma quitte la partie.')).toBeInTheDocument()
    const destin = screen.getByText('Son destin était lié à celui de David.')
    // Audit 2026-12-07, constat 2 : le camp prime, la phrase du lien vient dessous, en contexte.
    expect(
      screen.getByText('Son rôle : Mr. White').compareDocumentPosition(destin) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(destin).toHaveClass('elimination__destin')
    expect(destin).not.toHaveClass('elimination__role')
    expect(screen.getByText('Rôle spécial : Cupidon')).toBeInTheDocument()

    // Emma, Mr. White emportée par le destin, devine quand même.
    await continuer()
    await userEvent.type(screen.getByRole('textbox', { name: 'Ta réponse' }), 'faux')
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    const joueurs = screen.getByRole('list', { name: 'Joueurs et rôles' })
    const carteDe = (nom: string) => within(joueurs).getByText(nom).closest('li') as HTMLElement
    expect(carteDe('David')).toHaveTextContent('Cupidon')
    expect(carteDe('Emma')).toHaveTextContent('Cupidon')
    expect(carteDe('Emma')).toHaveTextContent('Éliminé par le destin')
    expect(carteDe('David')).not.toHaveTextContent('Éliminé par le destin')
  })
})
