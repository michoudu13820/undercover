import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp } from '../../test/demarrerApp'

describe('règles du jeu', () => {
  // source: UX-006 (docs/specs/stories/UX-006-regles-du-jeu.story.md)
  it('s’ouvrent depuis l’accueil : rôles, tour de parole, vote, Mr. White et points ; « Retour » ramène à l’accueil', async () => {
    demarrerApp()

    await userEvent.click(screen.getByRole('button', { name: 'Règles du jeu' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Règles du jeu' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((titre) => titre.textContent)).toEqual([
      'Les rôles',
      'Le tour de parole',
      'Le vote',
      'Mr. White',
      'Les points',
      'Rôles spéciaux (en option)',
    ])
    // Audit 2026-12-07, constat 9 : les rôles spéciaux en sous-sections.
    expect(screen.getAllByRole('heading', { level: 3 }).map((titre) => titre.textContent)).toEqual([
      'Le Fantôme',
      'Le Vengeur',
      'Le Justicier',
      'Cupidon',
    ])
    // req: F-011
    expect(
      screen.getByText(/Si l’un des deux est éliminé, l’autre l’est aussitôt/),
    ).toBeInTheDocument()
    // req: F-012
    expect(
      screen.getByText(
        /Avec l’option « Cumuler les rôles spéciaux », un même joueur peut en recevoir plusieurs/,
      ),
    ).toBeInTheDocument()
    // req: F-007.Req-11
    expect(screen.getByText(/sauf si le Justicier est en jeu/)).toBeInTheDocument()
    // req: F-015.Req-6
    expect(
      screen.getByText(
        /il est d’abord désigné, puis son rôle est révélé ; tant qu’il n’est pas révélé, la désignation peut être annulée/,
      ),
    ).toBeInTheDocument()
    // req: F-019.Req-6
    expect(
      screen.getByText(
        /Avec l’option « Revote entre les ex aequo », choisie au lancement, les ex aequo se défendent/,
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/10 points à chaque Undercover encore en vie/)).toBeInTheDocument()
    // req: F-009
    expect(
      screen.getByText(/Au 1er tour, le premier à parler est tiré au sort \(jamais Mr\. White\)/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/c’est le voisin de gauche du dernier éliminé qui commence/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/ne parle jamais en premier/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })
})
