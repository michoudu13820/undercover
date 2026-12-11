import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Partie, RoleSpecial } from '../partie'
import { demarrerApp } from '../test/demarrerApp'

// Partie de 5 joueurs au vote du tour 1 : Alice, Chloé, David, Eve Civils ; Bob Undercover.
// Aléatoire par défaut (0.99) : tirage d'égalité = dernier ex aequo.
const CINQ = ['Alice', 'Bob', 'Chloé', 'David', 'Eve']
const CLE_PARTIE = 'undercover:partieEnCours'
const partieStockee = () => JSON.parse(localStorage.getItem(CLE_PARTIE) ?? 'null')?.donnee

function partieAuVote({
  roles = {} as Partial<Record<string, RoleSpecial>>,
  etat = { nom: 'vote' } as unknown,
  revote = false,
} = {}): Partie {
  const rolesSpeciaux = [...new Set(Object.values(roles))] as RoleSpecial[]
  return {
    id: 'p-designation',
    joueurs: CINQ.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: false })),
    cartes: CINQ.map((nom, i) => ({
      role: nom === 'Bob' ? ('undercover' as const) : ('civil' as const),
      joueurId: `j${i + 1}`,
      ...(roles[nom] ? { roleSpecial: roles[nom] } : {}),
    })),
    paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
    etat: etat as Partie['etat'],
    tour: 1,
    eliminations: [],
    ...(rolesSpeciaux.length ? { rolesSpeciaux } : {}),
    ...(revote ? { revoteExAequo: true as const } : {}),
  }
}

/** Ouvre l'application sur une partie enregistrée (brute : une partie d'avant F-015 aussi). */
function ouvrir(partie: unknown) {
  localStorage.setItem(CLE_PARTIE, JSON.stringify({ schemaVersion: 1, donnee: partie }))
  return demarrerApp()
}

const bouton = (nom: string) => screen.getByRole('button', { name: nom })
const cartesDuVote = () => screen.getByRole('list', { name: 'Désigner l’éliminé' })
const toucher = (nom: string) =>
  userEvent.click(within(cartesDuVote()).getByRole('button', { name: nom }))
const carteDesignee = () => screen.getByRole('region', { name: /est désigné·e$/ })
const exAequo = (nom: string) =>
  within(screen.getByRole('group', { name: 'Joueurs ex aequo' })).getByRole('button', { name: nom })

describe('écran « désigné » (F-015)', () => {
  // req: F-015.Req-1
  it('toucher un joueur le désigne : carte face cachée, sans son rôle ni question « Éliminer ? »', async () => {
    ouvrir(partieAuVote())

    await toucher('Bob')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Vote')
    expect(carteDesignee()).toHaveTextContent('Bob est désigné·e')
    expect(screen.getByRole('main')).not.toHaveTextContent(/Undercover|Civil|zèbre|girafe/)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(bouton('Révéler son rôle')).toHaveFocus()
    expect(bouton('Abandonner')).toBeInTheDocument()
    expect(partieStockee().etat).toEqual({ nom: 'designation', joueurId: 'j2', origine: 'vote' })
  })

  // req: F-015.Req-2
  it('« Révéler son rôle » élimine le désigné et annonce son rôle à tous', async () => {
    ouvrir(partieAuVote())
    await toucher('Bob')

    await userEvent.click(bouton('Révéler son rôle'))

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
    const annonce = screen.getByRole('region', { name: 'Bob quitte la partie.' })
    expect(annonce).toHaveTextContent('Son rôle : Undercover')
    expect(annonce).toHaveAttribute('aria-live', 'polite')
    expect(partieStockee().eliminations).toEqual([{ tour: 1, joueurId: 'j2' }])
  })

  // req: F-015.Req-3
  it('« Annuler » ramène au vote sans aucun effet ; un autre joueur peut être désigné', async () => {
    ouvrir(partieAuVote())
    await toucher('Bob')

    await userEvent.click(bouton('Annuler'))

    expect(within(cartesDuVote()).getAllByRole('button')).toHaveLength(5)
    expect(partieStockee()).toEqual(partieAuVote())
    await toucher('Chloé')
    await userEvent.click(bouton('Révéler son rôle'))
    expect(partieStockee().eliminations).toEqual([{ tour: 1, joueurId: 'j3' }])
  })

  // req: F-015.Req-3
  it('Échap annule la désignation', async () => {
    ouvrir(partieAuVote())
    await toucher('Bob')

    await userEvent.keyboard('{Escape}')

    expect(within(cartesDuVote()).getAllByRole('button')).toHaveLength(5)
    expect(partieStockee().etat).toEqual({ nom: 'vote' })
  })

  // req: F-015.Req-3
  it('le retour du système annule la désignation, sans quitter la partie', async () => {
    ouvrir(partieAuVote())
    await toucher('Bob')

    fireEvent.popState(window)

    expect(within(cartesDuVote()).getAllByRole('button')).toHaveLength(5)
    expect(partieStockee().etat).toEqual({ nom: 'vote' })
  })

  // req: F-015.Req-2
  it('le 2e appui d’un double tap arrivé sur « Révéler son rôle » est ignoré', async () => {
    ouvrir(partieAuVote())
    await toucher('Bob')

    fireEvent.click(bouton('Révéler son rôle'), { detail: 2 })

    expect(carteDesignee()).toBeInTheDocument()
    expect(partieStockee().eliminations).toEqual([])
  })

  // req: F-015.Req-1
  it('reprise sur l’écran « désigné » : même joueur, rôle toujours caché ; « Annuler » revient au vote', async () => {
    const app = ouvrir(partieAuVote())
    await toucher('Bob')

    app.unmount()
    demarrerApp()

    expect(carteDesignee()).toHaveTextContent('Bob est désigné·e')
    expect(screen.getByRole('main')).not.toHaveTextContent(/Undercover/)
    await userEvent.click(bouton('Annuler'))
    expect(within(cartesDuVote()).getAllByRole('button')).toHaveLength(5)
  })

  // req: F-015.Req-1
  it('« Abandonner la partie » reste possible, rien n’est enregistré', async () => {
    const app = ouvrir(partieAuVote())
    await toucher('Bob')

    await userEvent.click(bouton('Abandonner'))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
    )

    expect(bouton('Nouvelle partie')).toBeInTheDocument()
    expect(localStorage.getItem(CLE_PARTIE)).toBeNull()
    expect(app.dependancesPartie.historique.lire()).toEqual([])
  })

  // req: F-015.Req-4
  it('égalité tirée au sort : écran « désigné » avec « Tiré au sort parmi les ex aequo » ; « Annuler » revient au vote complet', async () => {
    ouvrir(partieAuVote())
    await userEvent.click(bouton('Égalité'))
    await userEvent.click(exAequo('Alice'))
    await userEvent.click(exAequo('Chloé'))

    await userEvent.click(bouton('Tirer au sort'))

    expect(carteDesignee()).toHaveTextContent('Chloé est désigné·e')
    expect(screen.getByText('Tiré au sort parmi les ex aequo')).toBeInTheDocument()
    await userEvent.click(bouton('Annuler'))
    expect(within(cartesDuVote()).getAllByRole('button')).toHaveLength(5)
    expect(bouton('Égalité')).toBeInTheDocument()
  })

  // req: F-015.Req-4
  it('choix du Justicier : « Choisi par le Justicier », Justicier affiché ; « Annuler » revient au vote, Justicier toujours révélé', async () => {
    ouvrir(partieAuVote({ roles: { Eve: 'justicier' } }))
    await userEvent.click(bouton('Égalité'))
    await userEvent.click(exAequo('Alice'))
    await userEvent.click(exAequo('Eve'))
    await userEvent.click(bouton('Le Justicier tranche'))

    await userEvent.click(
      within(screen.getByRole('list', { name: 'Choix du Justicier' })).getByRole('button', {
        name: 'Eve',
      }),
    )

    expect(carteDesignee()).toHaveTextContent('Eve est désigné·e')
    expect(carteDesignee()).toHaveTextContent('Justicier')
    expect(screen.getByText('Choisi par le Justicier')).toBeInTheDocument()
    await userEvent.click(bouton('Annuler'))
    expect(within(cartesDuVote()).getByRole('button', { name: /^Eve/ })).toHaveTextContent(
      'Justicier',
    )
  })

  // req: F-015.Req-3
  // req: F-019.Req-5
  it('désignation au revote : « Annuler » revient au revote, mêmes ex aequo, même après un rechargement', async () => {
    const app = ouvrir(partieAuVote({ revote: true }))
    await userEvent.click(bouton('Égalité'))
    await userEvent.click(exAequo('Alice'))
    await userEvent.click(exAequo('Bob'))
    await userEvent.click(bouton('Revoter entre eux'))
    await toucher('Alice')

    app.unmount()
    demarrerApp()
    await userEvent.click(bouton('Annuler'))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revote')
    expect(
      within(cartesDuVote())
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bob'])
  })

  // req: F-015.Req-1
  it('partie d’avant F-015 en attente du tirage : reprise sur l’écran « désigné » du tiré au sort', () => {
    ouvrir({ ...partieAuVote(), etat: { nom: 'vote', tirage: 'j1' } })

    expect(carteDesignee()).toHaveTextContent('Alice est désigné·e')
    expect(screen.getByText('Tiré au sort parmi les ex aequo')).toBeInTheDocument()
  })

  // req: F-015.Req-6
  it('en anglais : « has been chosen », « Reveal role », « Cancel »', async () => {
    ouvrir(partieAuVote())
    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    await userEvent.click(
      within(screen.getByRole('list', { name: 'Pick the eliminated player' })).getByRole('button', {
        name: 'Bob',
      }),
    )

    expect(screen.getByText('Bob has been chosen')).toBeInTheDocument()
    expect(bouton('Reveal role')).toBeInTheDocument()
    expect(bouton('Cancel')).toBeInTheDocument()
  })
})
