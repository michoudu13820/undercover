import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Aléatoire par défaut (demarrerApp, 0.99) : cartes non mélangées, ordre de distribution = liste ;
// avec le cumul, chaque rôle va sur la dernière carte possible. 3 joueurs : Alice, Bruno Civils ;
// Chloé Undercover, qui reçoit Vengeur, Fantôme, Justicier et Cupidon ; Bruno, l'autre Cupidon.
const TROIS = ['Alice', 'Bruno', 'Chloé']

const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const interrupteur = () => screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' })
const caseCumul = () => screen.getByRole('checkbox', { name: /^Cumuler les rôles spéciaux/ })
const lancer = () => screen.getByRole('button', { name: 'Lancer' })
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

async function preparer(noms: string[]) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(interrupteur())
}

describe('option « Cumuler les rôles spéciaux » (F-012)', () => {
  // req: F-012
  it('décochée par défaut ; cochée, la limite de cartes ne bloque plus « Lancer »', async () => {
    await preparer(TROIS.concat('David'))

    expect(caseCumul()).not.toBeChecked()
    expect(
      screen.getByText('Un joueur peut recevoir plusieurs rôles spéciaux.'),
    ).toBeInTheDocument()
    expect(lancer()).toBeDisabled()

    await userEvent.click(caseCumul())

    expect(caseCumul()).toBeChecked()
    expect(lancer()).toBeEnabled()
  })

  // req: F-012
  it('rôles spéciaux désactivés : la case n’est pas affichée', async () => {
    await preparer(TROIS)
    await userEvent.click(interrupteur())

    expect(screen.queryByRole('checkbox', { name: /^Cumuler/ })).toBeNull()
  })
})

describe('partie aux rôles cumulés (F-012)', () => {
  // req: F-012
  it('une carte à plusieurs rôles ; vengeance, puis le lié emporté ; « Rejouer » garde le cumul', async () => {
    await preparer(TROIS)
    await userEvent.click(caseCumul())
    await userEvent.click(lancer())
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    await cestMoi()
    for (const numero of [1, 2]) {
      await userEvent.click(carte(numero))
      await recacher()
    }

    await userEvent.click(carte(3))
    for (const role of ['Vengeur', 'Fantôme', 'Justicier', 'Cupidon']) {
      expect(screen.getByText(`Rôle spécial : ${role}`)).toBeInTheDocument()
    }
    expect(
      screen.getByText(
        'Ton destin est lié à Bruno : si l’un de vous est éliminé, l’autre l’est aussi.',
      ),
    ).toBeInTheDocument()
    await recacher()

    await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
        name: 'Chloé',
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Révéler son rôle' }))
    // Audit 2026-12-07, constat 3 : une seule ligne au pluriel à l'élimination.
    expect(
      screen.getByText('Rôles spéciaux : Vengeur, Fantôme, Justicier, Cupidon'),
    ).toBeInTheDocument()

    // Vengeance d'abord (F-012), puis Bruno emporté par le destin.
    await continuer()
    expect(screen.getByText('Chloé, le Vengeur, peut éliminer un joueur.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ne pas se venger' }))
    await userEvent.click(oui())
    expect(screen.getByText('Bruno quitte la partie.')).toBeInTheDocument()
    expect(screen.getByText('Son destin était lié à celui de Chloé.')).toBeInTheDocument()
    await continuer()

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    const chloe = within(screen.getByRole('list', { name: 'Joueurs et rôles' }))
      .getByText('Chloé')
      .closest('li') as HTMLElement
    // Audit 2026-12-07, constat 4 : les rôles spéciaux sur une ligne, distincts du camp.
    expect(within(chloe).getByText('Vengeur, Fantôme, Justicier, Cupidon')).toHaveClass(
      'carte-fin__speciaux',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    await cestMoi()
    for (const numero of [1, 2]) {
      await userEvent.click(carte(numero))
      await recacher()
    }
    await userEvent.click(carte(3))
    expect(screen.getByText('Rôle spécial : Fantôme')).toBeInTheDocument()
    expect(screen.getByText('Rôle spécial : Cupidon')).toBeInTheDocument()
  })
})
