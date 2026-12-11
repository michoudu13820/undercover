import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'

// Aléatoire par défaut (demarrerApp, 0.99) : cartes non mélangées, mot des Civils « zèbre »,
// premier à parler = dernier candidat hors Mr. White, tirage d'égalité = dernier ex aequo.
// 3 joueurs : Alice (Civile), Bruno (Civil), Chloé (Undercover) → premier : Chloé.
// 5 joueurs : Alice, Bruno, Chloé Civils, David Undercover, Emma Mr. White → premier : David.
const TROIS = ['Alice', 'Bruno', 'Chloé']
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const CLE_PARTIE = 'undercover:partieEnCours'
const partieStockee = () => JSON.parse(localStorage.getItem(CLE_PARTIE) ?? 'null')?.donnee

/** Lance une partie et distribue : chaque joueur prend la carte de même rang. */
async function jusquAuTourDeParole(noms: string[]) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  const app = demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  for (const [i] of noms.entries()) {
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

const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
/** Cartes numérotées du tour de parole, dans l'ordre : « 1. Chloé », « 2. Alice »… */
const paquetParole = () => screen.getByRole('list', { name: 'Ordre de parole' })
const ordre = () =>
  within(paquetParole())
    .getAllByRole('button', { name: /^\d+\. / })
    .map((carte) => carte.getAttribute('aria-label'))
const cibles = () => screen.getByRole('list', { name: 'Désigner l’éliminé' })
const designer = (nom: string) =>
  userEvent.click(within(cibles()).getByRole('button', { name: nom }))
const exAequo = (nom: string) =>
  within(screen.getByRole('group', { name: 'Joueurs ex aequo' })).getByRole('button', { name: nom })
const passerAuVote = () => userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))

const reveler = () => userEvent.click(screen.getByRole('button', { name: 'Révéler son rôle' }))

/** Désigner puis révéler (F-015). */
async function eliminer(nom: string) {
  await designer(nom)
  await reveler()
}

describe('tour de parole', () => {
  // req: F-001.Req-5
  // req: F-001.Req-13
  it('affiche le tour et une carte par joueur dans l’ordre de parole (numéro, prénom), sans aucun rôle', async () => {
    await jusquAuTourDeParole(TROIS)

    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
    expect(screen.getByText('Tour 1')).toBeInTheDocument()
    expect(ordre()).toEqual(['1. Chloé', '2. Alice', '3. Bruno'])
    expect(within(screen.getByRole('main')).queryByText(/Civil|Undercover|Mr\. White/)).toBeNull()
    const premiere = within(paquetParole()).getAllByRole('button')[0]
    expect(premiere).toHaveTextContent(/^1Chloé$/)
    expect(screen.queryByRole('list', { name: 'Joueurs' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abandonner' })).toBeInTheDocument()
  })

  // req: F-001.Req-5
  it('ignore le 2e appui d’un double tap arrivé sur « Passer au vote » (après « Continuer »)', async () => {
    await jusquAuTourDeParole(TROIS)

    fireEvent.click(screen.getByRole('button', { name: 'Passer au vote' }), { detail: 2 })

    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
  })

  // req: F-001.Req-8
  it('ignore le 2e appui d’un double tap arrivé sur « Continuer » (après « Révéler son rôle »)', async () => {
    await jusquAuTourDeParole(CINQ)
    await passerAuVote()
    await eliminer('Alice')

    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }), { detail: 2 })

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
  })

  // req: F-001.Req-5
  // req: F-001.Req-11
  it('« Passer au vote » ouvre le vote, enregistré avant l’affichage', async () => {
    await jusquAuTourDeParole(TROIS)

    await passerAuVote()

    expect(screen.getByRole('heading', { name: 'Vote' })).toBeInTheDocument()
    expect(partieStockee().etat).toEqual({ nom: 'vote' })
  })
})

describe('vote et élimination', () => {
  // req: F-001.Req-6
  // req: F-001.Req-13
  it('propose une carte par joueur en vie à désigner, et « Égalité » ; aucune tuile pour revoir son mot', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()

    expect(
      within(cibles())
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(TROIS)
    expect(screen.getByRole('button', { name: 'Égalité' })).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Joueurs' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Revoir son mot/)).not.toBeInTheDocument()
  })

  // req: F-001.Req-6
  // req: F-015.Req-3
  it.each([
    ['« Annuler »', () => userEvent.click(screen.getByRole('button', { name: 'Annuler' }))],
    ['Échap', () => userEvent.keyboard('{Escape}')],
  ])('ne change rien sur %s à la désignation de Bruno', async (_cas, refuser) => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await designer('Bruno')
    expect(screen.getByText('Bruno est désigné·e')).toBeInTheDocument()

    await refuser()

    expect(screen.getByRole('heading', { name: 'Vote' })).toBeInTheDocument()
    expect(partieStockee().eliminations).toEqual([])
  })

  // req: F-001.Req-6
  it('« Révéler son rôle » élimine le joueur et révèle son rôle à tous', async () => {
    await jusquAuTourDeParole(CINQ)
    await passerAuVote()

    await eliminer('Alice')

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
    expect(screen.getByText('Alice quitte la partie.')).toBeInTheDocument()
    expect(screen.getByText('Son rôle : Civil')).toBeInTheDocument()
    // source: UX-005 - annonce et rôle réunis sur une même carte.
    expect(screen.getByRole('region', { name: 'Alice quitte la partie.' })).toHaveTextContent(
      'Son rôle : Civil',
    )
    expect(partieStockee().eliminations).toEqual([{ tour: 1, joueurId: 'j1' }])
  })

  // req: F-001.Req-6
  // req: F-001.Req-8
  // req: F-001.Req-13
  // req: F-009
  it('la partie continue : tour 2 ouvert par le voisin de l’éliminée, qui ne parle plus ni n’est désignable', async () => {
    await jusquAuTourDeParole(CINQ)
    await passerAuVote()
    await eliminer('Alice')

    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(screen.getByText('Tour 2')).toBeInTheDocument()
    expect(ordre()).toEqual(['1. Bruno', '2. Chloé', '3. David', '4. Emma'])
    // L'éliminée vient en dernier, sans numéro, avec son rôle.
    const tuileAlice = within(paquetParole()).getAllByRole('button').at(-1)!
    expect(tuileAlice).toHaveTextContent(/^Alice/)
    expect(tuileAlice).toBeDisabled()
    expect(tuileAlice).toHaveTextContent('Civil')
    await passerAuVote()
    expect(within(cibles()).queryByRole('button', { name: 'Alice' })).not.toBeInTheDocument()
  })

  // req: F-001.Req-6
  it('égalité : « Annuler » revient à la liste des joueurs à désigner, sans tirage', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(within(cibles()).getAllByRole('button')).toHaveLength(3)
    expect(screen.queryByRole('group', { name: 'Joueurs ex aequo' })).not.toBeInTheDocument()
    expect(partieStockee().etat).toEqual({ nom: 'vote' })
  })

  // req: F-001.Req-6
  it('égalité : une carte par joueur en vie, sélectionnée puis désélectionnée d’un toucher', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))

    const groupe = screen.getByRole('group', { name: 'Joueurs ex aequo' })
    // source: UX-009 - consigne explicite.
    expect(groupe).toHaveTextContent('Touchez les joueurs à égalité, puis tirez au sort.')
    expect(within(groupe).queryByRole('checkbox')).not.toBeInTheDocument()
    for (const nom of TROIS) expect(exAequo(nom)).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(exAequo('Bruno'))
    expect(exAequo('Bruno')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(exAequo('Bruno'))
    expect(exAequo('Bruno')).toHaveAttribute('aria-pressed', 'false')
  })

  // req: F-001.Req-6
  it('égalité : tirage impossible à moins de 2 joueurs, avec la raison', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()

    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))
    await userEvent.click(exAequo('Alice'))

    const tirer = screen.getByRole('button', { name: 'Tirer au sort' })
    expect(tirer).toBeDisabled()
    // Audit 2026-12-10, constat 5 : la raison s'adresse au groupe, comme la consigne voisine.
    expect(tirer).toHaveAccessibleDescription('Sélectionnez au moins 2 joueurs')
  })

  // req: F-001.Req-6
  it('égalité : la consigne du vote laisse place à celle de l’égalité, et revient à l’annulation', async () => {
    const consigneDuVote = 'Votez à voix haute, puis désignez le joueur éliminé.'
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    expect(screen.getByText(consigneDuVote)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))

    // UX-012 et audit 2026-12-10, constat 5 : deux consignes empilées repoussaient la validation.
    expect(screen.queryByText(consigneDuVote)).not.toBeInTheDocument()
    expect(
      screen.getByText('Touchez les joueurs à égalité, puis tirez au sort.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.getByText(consigneDuVote)).toBeInTheDocument()
  })

  // req: F-001.Req-6
  // req: F-015.Req-4
  it('égalité : l’app tire l’éliminé parmi les ex aequo et le désigne ; « Annuler » ramène au vote', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))
    await userEvent.click(exAequo('Alice'))
    await userEvent.click(exAequo('Chloé'))

    await userEvent.click(screen.getByRole('button', { name: 'Tirer au sort' }))

    expect(screen.getByText('Chloé est désigné·e')).toBeInTheDocument()
    expect(screen.getByText('Tiré au sort parmi les ex aequo')).toBeInTheDocument()
    expect(partieStockee().etat).toEqual({ nom: 'designation', joueurId: 'j3', origine: 'tirage' })

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(screen.queryByText('Chloé est désigné·e')).not.toBeInTheDocument()
    expect(within(cibles()).getAllByRole('button')).toHaveLength(3)
    expect(partieStockee().etat).toEqual({ nom: 'vote' })
    expect(partieStockee().eliminations).toEqual([])
  })

  // req: F-001.Req-6
  // req: F-001.Req-11
  it('égalité : recharger ne relance pas le tirage ; « Révéler son rôle » élimine le joueur tiré', async () => {
    const app = await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await userEvent.click(screen.getByRole('button', { name: 'Égalité' }))
    await userEvent.click(exAequo('Alice'))
    await userEvent.click(exAequo('Chloé'))
    await userEvent.click(screen.getByRole('button', { name: 'Tirer au sort' }))

    app.unmount()
    demarrerApp({ aleatoire: { suivant: () => 0 } })

    expect(screen.getByText('Chloé est désigné·e')).toBeInTheDocument()
    await reveler()
    expect(screen.getByText('Chloé quitte la partie.')).toBeInTheDocument()
  })
})

describe('fin de partie', () => {
  // req: F-001.Req-8
  it('victoire des Civils : camp gagnant, rôle et mot de chaque joueur, les deux mots', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await eliminer('Chloé')

    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    const lignes = within(screen.getByRole('list', { name: 'Joueurs et rôles' }))
      .getAllByRole('listitem')
      .map((li) => Array.from(li.children, (enfant) => enfant.textContent).join(' · '))
    expect(lignes).toEqual([
      'Alice · 2 pts · Civil · Gagnant',
      'Bruno · 2 pts · Civil · Gagnant',
      'Chloé · 0 pts · Undercover · Éliminé',
    ])
    expect(screen.getByText('Mot des Civils : zèbre')).toBeInTheDocument()
    expect(screen.getByText('Mot des Undercover : girafe')).toBeInTheDocument()
    expect(partieStockee()).toBeUndefined()
  })

  // req: F-001.Req-8
  it('victoire des Infiltrés : partie à 3 joueurs perdue en un tour ; Mr. White sans mot', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await eliminer('Bruno')

    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Infiltrés' })).toBeInTheDocument()
  })

  // req: F-001.Req-12
  it('ne propose pas « Abandonner » ; « Accueil » ramène à l’accueil sans partie en cours', async () => {
    await jusquAuTourDeParole(TROIS)
    await passerAuVote()
    await eliminer('Chloé')
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(screen.queryByRole('button', { name: 'Abandonner' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Accueil' }))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeUndefined()
  })
})

describe('abandon et reprise pendant le jeu', () => {
  // req: F-001.Req-12
  it.each([
    ['le vote', async () => passerAuVote()],
    [
      'l’élimination',
      async () => {
        await passerAuVote()
        await eliminer('Alice')
      },
    ],
  ])('abandonne depuis %s après confirmation', async (_cas, aller) => {
    await jusquAuTourDeParole(CINQ)
    await aller()

    await userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))
    await userEvent.click(oui())

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeUndefined()
  })

  // req: F-001.Req-11
  it('reprend une partie au vote du tour 2, avec l’éliminé du tour 1', async () => {
    const app = await jusquAuTourDeParole(CINQ)
    await passerAuVote()
    await eliminer('Alice')
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    await passerAuVote()

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('heading', { name: 'Vote' })).toBeInTheDocument()
    expect(
      within(cibles())
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Bruno', 'Chloé', 'David', 'Emma'])
  })
})
