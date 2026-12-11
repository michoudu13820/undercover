import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Partie } from '../partie'
import type { RoleSpecial } from '../partie'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Partie de 6 joueurs au vote, option de revote cochée (F-019) : Alice, Bob, Chloé, Damien Civils ;
// Eve Undercover ; Fanny Civile. Aléatoire par défaut (0.99) : tirage = dernier ex aequo.
const SIX = ['Alice', 'Bob', 'Chloé', 'Damien', 'Eve', 'Fanny']
const CLE_PARTIE = 'undercover:partieEnCours'
const partieStockee = () => JSON.parse(localStorage.getItem(CLE_PARTIE) ?? 'null')?.donnee

function partieAuVote({
  revote = true,
  roles = {} as Partial<Record<string, RoleSpecial>>,
  elimines = [] as string[],
} = {}): Partie {
  const rolesSpeciaux = [...new Set(Object.values(roles))] as RoleSpecial[]
  return {
    id: 'p-revote',
    joueurs: SIX.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: elimines.includes(nom) })),
    cartes: SIX.map((nom, i) => ({
      role: nom === 'Eve' ? ('undercover' as const) : ('civil' as const),
      joueurId: `j${i + 1}`,
      ...(roles[nom] ? { roleSpecial: roles[nom] } : {}),
    })),
    paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
    etat: { nom: 'vote', tirage: null },
    tour: 1,
    eliminations: elimines.map((nom) => ({ tour: 1, joueurId: `j${SIX.indexOf(nom) + 1}` })),
    ...(rolesSpeciaux.length ? { rolesSpeciaux } : {}),
    ...(revote ? { revoteExAequo: true as const } : {}),
  }
}

/** Ouvre l'application sur une partie enregistrée au vote. */
function auVote(options?: Parameters<typeof partieAuVote>[0]) {
  dependancesDeTest().dependancesPartie.depot.enregistrer(partieAuVote(options))
  return demarrerApp()
}

const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const bouton = (nom: string) => screen.getByRole('button', { name: nom })
const exAequo = (nom: string) =>
  within(screen.getByRole('group', { name: 'Joueurs ex aequo' })).getByRole('button', { name: nom })
const cartesDuRevote = () => screen.getByRole('list', { name: 'Désigner l’éliminé' })

async function declarerEgalite(...noms: string[]) {
  await userEvent.click(bouton('Égalité'))
  for (const nom of noms) await userEvent.click(exAequo(nom))
}

async function revoterEntre(...noms: string[]) {
  await declarerEgalite(...noms)
  await userEvent.click(bouton('Revoter entre eux'))
}

describe('option à la préparation (F-019)', () => {
  // req: F-019.Req-1
  it('section « Égalité au vote » : case décochée par défaut, avec son aide', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(SIX)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))

    const section = screen.getByRole('region', { name: 'Égalité au vote' })
    const caseRevote = within(section).getByRole('checkbox', { name: /^Revote entre les ex aequo/ })
    expect(caseRevote).not.toBeChecked()
    expect(section).toHaveTextContent(
      'En cas d’égalité, les ex aequo se défendent puis le groupe revote entre eux. Sinon : tirage au sort.',
    )
  })

  // req: F-019.Req-1
  // req: F-019.Req-6
  it('cochée au lancement : l’égalité propose le revote, l’option est mémorisée et reprise par « Rejouer »', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(['Alice', 'Bob', 'Chloé'])
    const app = demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    await userEvent.click(screen.getByRole('checkbox', { name: /^Revote entre les ex aequo/ }))
    await userEvent.click(bouton('Lancer'))
    await screen.findByRole('heading', { name: 'Distribution des mots' })

    expect(partieStockee().revoteExAequo).toBe(true)
    expect(app.depotJoueursMemorises.lireReglages()).toMatchObject({ revoteExAequo: true })
    await userEvent.click(bouton('Abandonner'))
    await userEvent.click(oui())
    await userEvent.click(bouton('Nouvelle partie'))
    expect(screen.getByRole('checkbox', { name: /^Revote entre les ex aequo/ })).toBeChecked()
  })

  // req: F-019.Req-6
  it('« Rejouer » relance avec l’option des réglages mémorisés', async () => {
    // Partie à 3 joueurs : Alice, Bob Civils, Chloé Undercover ; éliminer Chloé fait gagner les Civils.
    const deps = dependancesDeTest()
    deps.depotJoueursMemorises.memoriserReglages({
      undercover: 1,
      mrWhite: 0,
      rolesSpeciaux: null,
      revoteExAequo: true,
    })
    deps.dependancesPartie.depot.enregistrer({
      id: 'p-fin',
      joueurs: ['Alice', 'Bob', 'Chloé'].map((nom, i) => ({
        id: `j${i + 1}`,
        nom,
        elimine: false,
      })),
      cartes: [
        { role: 'civil', joueurId: 'j1' },
        { role: 'civil', joueurId: 'j2' },
        { role: 'undercover', joueurId: 'j3' },
      ],
      paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
      etat: { nom: 'vote', tirage: null },
      tour: 1,
      eliminations: [],
      revoteExAequo: true,
    })
    demarrerApp()
    await userEvent.click(within(cartesDuRevote()).getByRole('button', { name: 'Chloé' }))
    await userEvent.click(oui())
    await userEvent.click(bouton('Continuer'))

    await userEvent.click(bouton('Rejouer avec les mêmes joueurs'))
    await screen.findByRole('heading', { name: 'Distribution des mots' })

    expect(partieStockee().revoteExAequo).toBe(true)
  })
})

describe('revote entre les ex aequo (F-019)', () => {
  // req: F-019.Req-1
  it('option décochée : l’égalité se valide par « Tirer au sort »', async () => {
    auVote({ revote: false })

    await declarerEgalite('Alice', 'Bob')

    expect(bouton('Tirer au sort')).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Revoter entre eux' })).not.toBeInTheDocument()
  })

  // req: F-019.Req-2
  it('« Revoter entre eux » ouvre le revote : titre, consigne, seules les cartes des ex aequo dans l’ordre de la liste', async () => {
    auVote()

    await declarerEgalite('Chloé', 'Alice', 'Bob')
    await userEvent.click(bouton('Revoter entre eux'))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revote')
    expect(
      screen.getByText(
        'Égalité entre Alice, Bob et Chloé : chacun se défend à tour de rôle, dans l’ordre de la liste, puis le groupe revote entre eux.',
      ),
    ).toBeInTheDocument()
    expect(
      within(cartesDuRevote())
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bob', 'Chloé'])
    expect(partieStockee().etat).toEqual({
      nom: 'vote',
      tirage: null,
      revote: ['j1', 'j2', 'j3'],
    })
  })

  // req: F-019.Req-2
  it('désigner un ex aequo et confirmer l’élimine ; son voisin de gauche parle en premier ensuite', async () => {
    auVote()
    await revoterEntre('Bob', 'Chloé')

    await userEvent.click(within(cartesDuRevote()).getByRole('button', { name: 'Chloé' }))
    expect(screen.getByRole('alertdialog', { name: 'Éliminer Chloé ?' })).toBeInTheDocument()
    await userEvent.click(oui())

    expect(screen.getByText('Chloé quitte la partie.')).toBeInTheDocument()
    await userEvent.click(bouton('Continuer'))
    expect(
      within(screen.getByRole('list', { name: 'Ordre de parole' })).getAllByRole('button', {
        name: /^\d+\. /,
      })[0],
    ).toHaveAccessibleName('1. Damien')
  })

  // req: F-019.Req-2
  it('« Retour au vote » ramène au vote complet, personne n’est éliminé', async () => {
    auVote()
    await revoterEntre('Alice', 'Bob')

    await userEvent.click(bouton('Retour au vote'))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Vote')
    expect(within(cartesDuRevote()).getAllByRole('button')).toHaveLength(6)
    expect(partieStockee().etat).toEqual({ nom: 'vote', tirage: null })
    expect(partieStockee().eliminations).toEqual([])
  })

  // req: F-019.Req-3
  it('« Encore égalité » : sélection parmi les ex aequo seulement, tirage refusé à moins de 2', async () => {
    auVote()
    await revoterEntre('Alice', 'Bob', 'Chloé')

    await userEvent.click(bouton('Encore égalité'))

    const groupe = screen.getByRole('group', { name: 'Joueurs ex aequo' })
    expect(
      within(groupe)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bob', 'Chloé'])
    await userEvent.click(exAequo('Alice'))
    expect(bouton('Tirer au sort')).toBeDisabled()
    expect(bouton('Tirer au sort')).toHaveAccessibleDescription('Sélectionnez au moins 2 joueurs')
  })

  // req: F-019.Req-3
  it('« Encore égalité » puis « Tirer au sort » : l’éliminé est tiré parmi eux, NON ramène au vote complet', async () => {
    auVote()
    await revoterEntre('Alice', 'Bob', 'Chloé')
    await userEvent.click(bouton('Encore égalité'))
    await userEvent.click(exAequo('Alice'))
    await userEvent.click(exAequo('Chloé'))

    await userEvent.click(bouton('Tirer au sort'))

    expect(screen.getByRole('alertdialog', { name: 'Éliminer Chloé ?' })).toBeInTheDocument()
    expect(partieStockee().etat).toEqual({ nom: 'vote', tirage: 'j3' })
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Non' }),
    )
    expect(within(cartesDuRevote()).getAllByRole('button')).toHaveLength(6)
  })

  // req: F-019.Req-3
  it('« Annuler » à la nouvelle égalité revient au revote', async () => {
    auVote()
    await revoterEntre('Alice', 'Bob')
    await userEvent.click(bouton('Encore égalité'))

    await userEvent.click(bouton('Annuler'))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revote')
    expect(within(cartesDuRevote()).getAllByRole('button')).toHaveLength(2)
  })

  // req: F-019.Req-2
  it('le Fantôme éliminé est rappelé au revote', async () => {
    auVote({ roles: { Fanny: 'fantome' }, elimines: ['Fanny'] })

    await revoterEntre('Alice', 'Bob')

    expect(screen.getByText('Vote aussi : Fanny (Fantôme)')).toBeInTheDocument()
  })

  // req: F-019.Req-2
  it('reprise pendant le revote : même écran, mêmes ex aequo', async () => {
    const app = auVote()
    await revoterEntre('Alice', 'Bob')

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revote')
    expect(
      within(cartesDuRevote())
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bob'])
  })

  // req: F-019.Req-4
  it('Justicier en vie : il tranche d’emblée, même avec l’option', async () => {
    auVote({ roles: { Eve: 'justicier' } })

    await declarerEgalite('Alice', 'Bob')

    expect(
      screen.getByText('Touchez les joueurs à égalité : le Justicier choisira parmi eux.'),
    ).toBeInTheDocument()
    expect(bouton('Le Justicier tranche')).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Revoter entre eux' })).not.toBeInTheDocument()
  })

  // req: F-019.Req-4
  it('Justicier éliminé : le revote s’applique', async () => {
    auVote({ roles: { Eve: 'justicier' }, elimines: ['Eve'] })

    await declarerEgalite('Alice', 'Bob')

    expect(bouton('Revoter entre eux')).toBeEnabled()
  })

  // req: F-019.Req-7
  it('en anglais : « Revote », liste des ex aequo avec « and », boutons traduits', async () => {
    auVote()
    await revoterEntre('Alice', 'Bob', 'Chloé')

    await userEvent.click(screen.getByRole('button', { name: 'Anglais' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revote')
    expect(screen.getByText(/^Tie between Alice, Bob and Chloé: /)).toBeInTheDocument()
    expect(bouton('Back to the vote')).toBeInTheDocument()
    expect(bouton('Tie again')).toBeInTheDocument()
  })
})
