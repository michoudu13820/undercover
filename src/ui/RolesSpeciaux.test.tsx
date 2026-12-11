import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Aléatoire par défaut (demarrerApp, 0.99) : cartes non mélangées ; chaque rôle spécial va sur la
// dernière carte libre (Vengeur d'abord, jamais sur Mr. White) ; tirage = dernier ex aequo.
// 5 joueurs : Alice, Bruno Civils ; Chloé Civile Justicier ; David Undercover Vengeur ;
// Emma Mr. White Fantôme. Premier à parler : David.
// 3 joueurs : Alice Civile Justicier ; Bruno Civil Fantôme ; Chloé Undercover Vengeur.
const TROIS = ['Alice', 'Bruno', 'Chloé']
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']

const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const non = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Non' })
const interrupteur = () => screen.getByRole('switch', { name: 'Ajouter des rôles spéciaux' })
const sectionRoles = () => screen.getByRole('region', { name: 'Rôles spéciaux' })
const caseRole = (nom: string) => screen.getByRole('checkbox', { name: new RegExp(`^${nom}`) })
const carte = (numero: number) =>
  within(screen.getByRole('list', { name: 'Cartes' })).getByRole('button', {
    name: `Carte ${numero}`,
  })
/** Recache la carte puis ferme la pop-up du joueur suivant, s'il y en a un (UX-011). */
async function recacher() {
  await userEvent.click(screen.getByText('Touche la carte pour la recacher'))
  if (screen.queryByRole('dialog')) await cestMoi()
}
const cestMoi = () => userEvent.click(screen.getByRole('button', { name: 'C’est moi' }))
const passerAuVote = () => userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
const continuer = () => userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
const cibles = () => screen.getByRole('list', { name: 'Désigner l’éliminé' })

/** Rôles spéciaux activés : Fantôme, Vengeur, Justicier ; Cupidon décoché (testé dans Cupidon.test). */
async function preparer(noms: string[], rolesSpeciaux = true) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  const app = demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  if (rolesSpeciaux) {
    await userEvent.click(interrupteur())
    await userEvent.click(caseRole('Cupidon'))
  }
  return app
}

/** Lance la partie préparée et distribue : chaque joueur prend la carte de même rang. */
async function distribuer(noms: string[]) {
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  await cestMoi()
  for (const [i] of noms.entries()) {
    await userEvent.click(carte(i + 1))
    await recacher()
  }
}

async function auVote(noms: string[]) {
  const app = await preparer(noms)
  await distribuer(noms)
  await passerAuVote()
  return app
}

async function eliminer(nom: string) {
  await userEvent.click(within(cibles()).getByRole('button', { name: nom }))
  await userEvent.click(screen.getByRole('button', { name: 'Révéler son rôle' }))
}

describe('rôles spéciaux à la préparation', () => {
  // req: F-007.Req-1
  // req: F-011
  it('désactivés par défaut ; activés, les quatre rôles sont cochés, avec leur explication', async () => {
    await preparer(CINQ, false)

    expect(interrupteur()).not.toBeChecked()
    // F-019 : la case du revote vit dans sa propre section.
    expect(within(sectionRoles()).queryByRole('checkbox')).toBeNull()

    await userEvent.click(interrupteur())

    expect(interrupteur()).toBeChecked()
    for (const nom of ['Fantôme', 'Vengeur', 'Justicier', 'Cupidon']) {
      expect(caseRole(nom)).toBeChecked()
    }
    expect(screen.getByText('Il tranche les égalités.')).toBeInTheDocument()
    expect(
      screen.getByText('Lie deux joueurs : si l’un est éliminé, l’autre aussi.'),
    ).toBeInTheDocument()
  })

  // req: F-007.Req-1
  it('aucune case cochée : « Lancer » est désactivé, avec la raison', async () => {
    await preparer(CINQ)

    for (const nom of ['Fantôme', 'Vengeur', 'Justicier']) await userEvent.click(caseRole(nom))

    expect(screen.getByRole('button', { name: 'Lancer' })).toBeDisabled()
    expect(screen.getByText('Choisis au moins un rôle spécial')).toBeInTheDocument()
  })
})

describe('découverte du rôle spécial', () => {
  // req: F-007.Req-3
  it('se découvre avec le mot, carte retournée ; absent du DOM une fois recachée', async () => {
    await preparer(CINQ)
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    await cestMoi()

    await userEvent.click(carte(1))
    expect(screen.getByText('Aucun rôle spécial')).toBeInTheDocument()
    await recacher()
    await userEvent.click(carte(2))
    await recacher()
    await userEvent.click(carte(3))

    expect(screen.getByText('Rôle spécial : Justicier')).toBeInTheDocument()
    expect(
      screen.getByText('En cas d’égalité, c’est toi qui choisis l’éliminé.'),
    ).toBeInTheDocument()

    await recacher()

    expect(screen.queryByText(/Justicier/)).toBeNull()
  })

  // req: F-007.Req-1
  // req: F-007.Req-3
  it('option désactivée : aucune mention de rôle spécial', async () => {
    await preparer(TROIS, false)
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    await cestMoi()

    await userEvent.click(carte(1))

    expect(screen.queryByText(/rôle spécial/i)).toBeNull()
  })

  // req: F-007.Req-3
  it('se revoit sur sa tuile du tour de parole, les autres tuiles n’en disent rien', async () => {
    await preparer(CINQ)
    await distribuer(CINQ)

    expect(screen.queryByText(/Justicier|Vengeur|Fantôme/)).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /^\d+\. Chloé$/ }))
    await userEvent.click(oui())

    expect(screen.getByText('Rôle spécial : Justicier')).toBeInTheDocument()
    expect(screen.queryByText(/Vengeur|Fantôme/)).toBeNull()
  })
})

describe('Justicier', () => {
  async function egaliteEntre(...noms: string[]) {
    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))
    const groupe = screen.getByRole('group', { name: 'Joueurs ex aequo' })
    for (const nom of noms) await userEvent.click(within(groupe).getByRole('button', { name: nom }))
  }

  // req: F-007.Req-6
  // req: F-007.Req-4
  it('tranche l’égalité à la place du tirage, puis reste révélé', async () => {
    await auVote(CINQ)
    await egaliteEntre('Alice', 'Bruno')
    // Audit 2026-12-04, constat 13 : la consigne ne parle pas de tirage au sort.
    expect(
      screen.getByText('Touchez les joueurs à égalité : le Justicier choisira parmi eux.'),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Le Justicier tranche' }))

    expect(screen.getByText('Chloé est le Justicier et choisit l’éliminé.')).toBeInTheDocument()
    // Audit 2026-12-10, constat 5 : la consigne du vote ne contredit pas le choix du Justicier.
    expect(
      screen.queryByText('Votez à voix haute, puis désignez le joueur éliminé.'),
    ).not.toBeInTheDocument()
    const choix = screen.getByRole('list', { name: 'Choix du Justicier' })
    expect(
      within(choix)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bruno'])

    await userEvent.click(within(choix).getByRole('button', { name: 'Alice' }))
    await userEvent.click(screen.getByRole('button', { name: 'Révéler son rôle' }))

    expect(screen.getByText('Alice quitte la partie.')).toBeInTheDocument()
    await continuer()
    expect(
      within(screen.getByRole('list', { name: 'Ordre de parole' })).getByText('Justicier'),
    ).toBeInTheDocument()
  })

  // req: F-007.Req-6
  // req: F-015.Req-3
  it('choix du Justicier annulé : retour au vote, personne n’est éliminé', async () => {
    await auVote(CINQ)
    await egaliteEntre('Alice', 'Bruno')
    await userEvent.click(screen.getByRole('button', { name: 'Le Justicier tranche' }))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Choix du Justicier' })).getByRole('button', {
        name: 'Bruno',
      }),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(within(cibles()).getAllByRole('button')).toHaveLength(5)
  })
})

describe('élimination, Fantôme et Vengeur', () => {
  // req: F-007.Req-4
  // req: F-007.Req-5
  it('révèle le rôle spécial de l’éliminé ; le Fantôme éliminé est rappelé au vote', async () => {
    await auVote(CINQ)

    await eliminer('Emma')
    expect(screen.getByText('Rôle spécial : Fantôme')).toBeInTheDocument()
    await continuer()
    await userEvent.type(screen.getByRole('textbox', { name: 'Ta réponse' }), 'faux')
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }))
    await passerAuVote()

    expect(screen.getByText('Vote aussi : Emma (Fantôme)')).toBeInTheDocument()
    expect(within(cibles()).queryByRole('button', { name: /Emma/ })).toBeNull()
  })

  // req: F-007.Req-4
  it('éliminé sans rôle spécial : aucune mention', async () => {
    await auVote(CINQ)

    await eliminer('Alice')

    expect(screen.queryByText(/Rôle spécial/)).toBeNull()
  })

  // req: F-007.Req-7
  it('le Vengeur éliminé élimine un joueur en vie, après confirmation', async () => {
    await auVote(CINQ)

    await eliminer('David')
    expect(screen.getByText('Rôle spécial : Vengeur')).toBeInTheDocument()
    await continuer()

    expect(screen.getByRole('heading', { name: 'Vengeance' })).toBeInTheDocument()
    expect(screen.getByText('David, le Vengeur, peut éliminer un joueur.')).toBeInTheDocument()
    // Audit 2026-12-07, constat 10 : « Ne pas se venger » reste à portée, barre fixée en bas.
    expect(screen.getByRole('button', { name: 'Ne pas se venger' }).parentElement).toHaveClass(
      'ecran__actions--fixes',
    )
    const choix = screen.getByRole('list', { name: 'Joueur à éliminer' })
    expect(
      within(choix)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Alice', 'Bruno', 'Chloé', 'Emma'])

    await userEvent.click(within(choix).getByRole('button', { name: 'Bruno' }))
    await userEvent.click(non())
    expect(screen.getByRole('heading', { name: 'Vengeance' })).toBeInTheDocument()

    await userEvent.click(within(choix).getByRole('button', { name: 'Bruno' }))
    await userEvent.click(oui())

    expect(screen.getByText('Bruno quitte la partie.')).toBeInTheDocument()
  })

  // req: F-007.Req-7
  it('« Ne pas se venger », confirmé, passe au tour suivant sans autre élimination', async () => {
    await auVote(CINQ)
    await eliminer('David')
    await continuer()

    await userEvent.click(screen.getByRole('button', { name: 'Ne pas se venger' }))
    await userEvent.click(non())
    expect(screen.queryByText('Renoncer à la vengeance ?')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Vengeance' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ne pas se venger' }))
    expect(screen.getByText('Renoncer à la vengeance ?')).toBeInTheDocument()
    await userEvent.click(oui())

    expect(screen.getByText('Tour 2')).toBeInTheDocument()
  })

  // req: F-007.Req-10
  it('la vengeance se reprend à l’identique après un rechargement', async () => {
    const app = await auVote(CINQ)
    await eliminer('David')
    await continuer()

    app.unmount()
    demarrerApp()

    expect(screen.getByText('David, le Vengeur, peut éliminer un joueur.')).toBeInTheDocument()
  })
})

describe('fin de partie avec rôles spéciaux', () => {
  // req: F-007.Req-9
  it('montre le rôle spécial de chacun et l’élimination par le Vengeur ; « Rejouer » garde les rôles', async () => {
    await auVote(CINQ)
    await eliminer('David')
    await continuer()
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Joueur à éliminer' })).getByRole('button', {
        name: 'Emma',
      }),
    )
    await userEvent.click(oui())
    await continuer()
    await userEvent.type(screen.getByRole('textbox', { name: 'Ta réponse' }), 'faux')
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    const joueurs = screen.getByRole('list', { name: 'Joueurs et rôles' })
    const carteDe = (nom: string) => within(joueurs).getByText(nom).closest('li') as HTMLElement
    expect(carteDe('Chloé')).toHaveTextContent('Justicier')
    expect(carteDe('David')).toHaveTextContent('Vengeur')
    expect(carteDe('Emma')).toHaveTextContent('Fantôme')
    expect(carteDe('Emma')).toHaveTextContent('Éliminé par le Vengeur')
    expect(carteDe('Alice')).not.toHaveTextContent(/Justicier|Vengeur|Fantôme|Vengeur/)

    await userEvent.click(screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }))
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    await cestMoi()
    await userEvent.click(carte(4))

    expect(screen.getByText('Rôle spécial : Vengeur')).toBeInTheDocument()
  })
})
