import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { creerPaire } from '../../mots/domain/paireDeMots'
import {
  demarrerApp,
  dependancesDeTest,
  HORODATAGE,
  type OptionsDemarrage,
} from '../../test/demarrerApp'

// Aléatoire par défaut (0.99) : cartes non mélangées, mot des Civils « zèbre ».
// 3 joueurs : Alice, Bruno Civils, Chloé Undercover.
// 5 joueurs : Alice, Bruno, Chloé Civils, David Undercover, Emma Mr. White.
const TROIS = ['Alice', 'Bruno', 'Chloé']
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const lireCle = (cle: string) => JSON.parse(localStorage.getItem(`undercover:${cle}`) ?? 'null')
const historique = () => lireCle('historique')?.donnee
const partieEnCours = () => lireCle('partieEnCours')

afterEach(() => {
  vi.restoreAllMocks()
})

/** Lance, distribue, puis élimine dans l'ordre ; `Continuer` après chaque élimination. */
async function jouer(noms: string[], elimines: string[], options: OptionsDemarrage = {}) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  const app = demarrerApp(options)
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
  for (const nom of elimines) {
    await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
        name: nom,
      }),
    )
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
  }
  return app
}

/** Une carte par joueur : prénom · points · rôle (· Gagnant), dans l'ordre affiché. */
const lignes = () =>
  within(screen.getByRole('list', { name: 'Joueurs et rôles' }))
    .getAllByRole('listitem')
    .map((li) => Array.from(li.children, (enfant) => enfant.textContent).join(' · '))

/** Le stockage refuse d'écrire l'historique (quota par défaut) ; les autres clés restent écrites. */
function historiquePlein(erreur: Error = new DOMException('plein', 'QuotaExceededError')) {
  const original = Storage.prototype.setItem
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    cle: string,
    valeur: string,
  ) {
    if (cle === 'undercover:historique') throw erreur
    original.call(this, cle, valeur)
  })
}

describe('points et enregistrement du résultat', () => {
  // req: F-001.Req-8
  // req: F-001.Req-9
  it('victoire des Civils : chaque Civil, éliminé ou non, gagne 2 points ; le camp perdant 0', async () => {
    await jouer(CINQ, ['Alice', 'David', 'Emma'])
    // Emma (Mr. White) éliminée : devinette ratée → plus d'infiltré en vie.
    await userEvent.type(screen.getByRole('textbox', { name: 'Ta réponse' }), 'lion')
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(lignes()).toEqual([
      'Alice · 2 pts · Civil · Gagnant',
      'Bruno · 2 pts · Civil · Gagnant',
      'Chloé · 2 pts · Civil · Gagnant',
      'David · 0 pts · Undercover',
      'Emma · 0 pts · Mr. White',
    ])
  })

  // req: F-001.Req-8
  // source: UX-010 (docs/specs/stories/UX-010-fin-mots-une-fois.story.md)
  it('les deux mots apparaissent une seule fois, en haut de l’écran, pas sur les cartes', async () => {
    await jouer(TROIS, ['Chloé'])

    expect(screen.getAllByText(/zèbre/)).toHaveLength(1)
    expect(screen.getAllByText(/girafe/)).toHaveLength(1)
    const mots = screen.getByRole('region', { name: 'Les mots de la partie' })
    expect(mots).toHaveTextContent('Mot des Civils : zèbre')
    expect(mots).toHaveTextContent('Mot des Undercover : girafe')
    expect(
      mots.compareDocumentPosition(screen.getByRole('list', { name: 'Joueurs et rôles' })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  // req: F-001.Req-9
  it('victoire des Infiltrés : 10 points à l’Undercover en vie, 6 au Mr. White en vie', async () => {
    await jouer(CINQ, ['Alice', 'Bruno'])

    expect(screen.getByRole('heading', { name: 'Victoire des Infiltrés' })).toBeInTheDocument()
    // source: UX-001 - les gagnants (points marqués) viennent en premier.
    expect(lignes()).toEqual([
      'David · 10 pts · Undercover · Gagnant',
      'Emma · 6 pts · Mr. White · Gagnant',
      'Alice · 0 pts · Civil',
      'Bruno · 0 pts · Civil',
      'Chloé · 0 pts · Civil',
    ])
  })

  // req: F-001.Req-9
  it('victoire de Mr. White : 6 points au seul Mr. White qui a deviné', async () => {
    await jouer(CINQ, ['Emma'])
    await userEvent.type(screen.getByRole('textbox', { name: 'Ta réponse' }), ' ZEBRE ')
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }))

    expect(lignes()).toEqual([
      'Emma · 6 pts · Mr. White · Gagnant',
      'Alice · 0 pts · Civil',
      'Bruno · 0 pts · Civil',
      'Chloé · 0 pts · Civil',
      'David · 0 pts · Undercover',
    ])
    expect(historique()[0]).toMatchObject({ campGagnant: 'mrWhite', gagnantMrWhiteId: 'j5' })
  })

  // req: F-001.Req-10
  it('en fin de partie, le résultat est ajouté à l’historique, sans points, et la partie en cours effacée', async () => {
    await jouer(TROIS, ['Chloé'])

    expect(historique()).toEqual([
      {
        id: expect.stringMatching(/^p-/),
        date: HORODATAGE,
        joueurs: [
          { id: 'j1', nom: 'Alice', role: 'civil', elimineAuTour: null },
          { id: 'j2', nom: 'Bruno', role: 'civil', elimineAuTour: null },
          { id: 'j3', nom: 'Chloé', role: 'undercover', elimineAuTour: 1 },
        ],
        paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
        campGagnant: 'civils',
        eliminations: [{ tour: 1, joueurId: 'j3' }],
      },
    ])
    expect(partieEnCours()).toBeNull()
  })

  // req: F-001.Req-10
  it('quota dépassé : message actionnable, écran de fin conservé ; « Réessayer » enregistre ensuite', async () => {
    const espion = historiquePlein()
    const app = await jouer(TROIS, ['Chloé'])

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le résultat n’a pas pu être enregistré : la mémoire de l’application est pleine.',
    )
    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Accueil' })).not.toBeInTheDocument()
    expect(historique()).toBeUndefined()
    expect(partieEnCours()).not.toBeNull()
    expect(app.journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'partie.enregistrerResultat',
        objet: 'historique',
        correlation: partieEnCours().donnee.id,
      }),
    )

    espion.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(historique()).toHaveLength(1)
    expect(partieEnCours()).toBeNull()
    expect(screen.getByRole('button', { name: 'Accueil' })).toBeInTheDocument()
  })

  // req: F-001.Req-10
  it('autre échec d’écriture : message distinct, « Réessayer » proposé', async () => {
    historiquePlein(new Error('stockage indisponible'))
    await jouer(TROIS, ['Chloé'])

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le résultat n’a pas pu être enregistré : le stockage du navigateur est indisponible.',
    )
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
    expect(partieEnCours()).not.toBeNull()
  })

  // req: F-001.Req-10
  it('échec d’écriture : « Continuer sans enregistrer » demande confirmation ; NON reste sur la fin', async () => {
    historiquePlein()
    await jouer(TROIS, ['Chloé'])

    await userEvent.click(screen.getByRole('button', { name: 'Continuer sans enregistrer' }))
    const fenetre = screen.getByRole('alertdialog', { name: 'Continuer sans enregistrer ?' })
    expect(fenetre).toHaveTextContent('Le résultat de cette partie sera perdu.')
    await userEvent.click(within(fenetre).getByRole('button', { name: 'Non' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(partieEnCours()).not.toBeNull()
  })

  // req: F-001.Req-10
  it('échec d’écriture : « Continuer sans enregistrer » confirmé ramène à l’accueil, partie effacée, rien d’enregistré', async () => {
    historiquePlein()
    await jouer(TROIS, ['Chloé'])

    await userEvent.click(screen.getByRole('button', { name: 'Continuer sans enregistrer' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
    )

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieEnCours()).toBeNull()
    expect(historique()).toBeUndefined()
  })

  // req: F-001.Req-10
  it('résultat enregistré : « Continuer sans enregistrer » n’est pas proposé', async () => {
    await jouer(TROIS, ['Chloé'])

    expect(
      screen.queryByRole('button', { name: 'Continuer sans enregistrer' }),
    ).not.toBeInTheDocument()
  })

  // req: F-001.Req-10
  // req: F-001.Req-11
  it('une partie terminée non enregistrée est enregistrée à la réouverture', async () => {
    const espion = historiquePlein()
    const app = await jouer(TROIS, ['Chloé'])
    espion.mockRestore()

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(historique()).toHaveLength(1)
    expect(partieEnCours()).toBeNull()
  })

  // req: F-001.Req-10
  it('à la 201e partie, la plus ancienne disparaît', async () => {
    const anciennes = Array.from({ length: 200 }, (_, i) => ({
      id: `ancienne-${i}`,
      date: HORODATAGE,
      joueurs: [{ id: 'j1', nom: 'Alice', role: 'civil', elimineAuTour: null }],
      paire: { motCivils: 'chat', motUndercover: 'tigre' },
      campGagnant: 'civils',
      eliminations: [],
    }))
    localStorage.setItem(
      'undercover:historique',
      JSON.stringify({ schemaVersion: 1, donnee: anciennes }),
    )

    await jouer(TROIS, ['Chloé'])

    const ids = historique().map((r: { id: string }) => r.id)
    expect(ids).toHaveLength(200)
    expect(ids[0]).toBe('ancienne-1')
    expect(ids.at(-1)).toMatch(/^p-/)
  })
})

describe('actions de fin de partie', () => {
  // req: F-001.Req-12
  it('ne propose pas « Abandonner »', async () => {
    await jouer(TROIS, ['Chloé'])

    expect(screen.queryByRole('button', { name: 'Abandonner' })).not.toBeInTheDocument()
  })

  // req: F-001.Req-1
  // req: F-001.Req-8
  it('« Rejouer avec les mêmes joueurs » relance directement une partie : mêmes joueurs, même répartition', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    // Répartition réglée hors défaut (à 5 : 1 Undercover, 1 Mr. White) : sans Mr. White.
    await userEvent.click(screen.getByRole('button', { name: 'Mr. White : un de moins' }))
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
    // Cartes non mélangées : Alice, Bruno, Chloé, David Civils, Emma Undercover.
    await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
        name: 'Emma',
      }),
    )
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))
    const premiere = historique()[0].id

    await userEvent.click(screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }))

    expect(
      await screen.findByRole('heading', { name: 'Distribution des mots' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Au tour d’Alice : choisis une carte.')).toBeInTheDocument()
    const nouvelle = partieEnCours().donnee
    expect(nouvelle).toMatchObject({
      etat: { nom: 'distribution', joueur: 0, carte: null, retournee: false },
      tour: 1,
      eliminations: [],
    })
    expect(historique().map((r: { id: string }) => r.id)).toEqual([premiere])
    expect(nouvelle.joueurs.map((joueur: { nom: string }) => joueur.nom)).toEqual(CINQ)
    expect(nouvelle.cartes.map((carte: { role: string }) => carte.role).sort()).toEqual([
      'civil',
      'civil',
      'civil',
      'civil',
      'undercover',
    ])
  })

  // req: F-001.Req-3
  // req: F-001.Req-8
  it('« Rejouer » sans paire disponible : la préparation s’affiche avec le message, préremplie', async () => {
    let chargements = 0
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    demarrerApp({
      chargerCandidates: async () => (chargements++ === 0 ? [creerPaire('girafe', 'zèbre')] : []),
    })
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

    await userEvent.click(screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de lancer : aucune paire de mots disponible. Ajoute des paires dans « Mes paires » depuis l’accueil, puis relance.',
    )
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    const liste = screen.getByRole('list', { name: 'Ordre de parole' })
    for (const nom of TROIS) expect(within(liste).getByText(nom)).toBeInTheDocument()
  })

  // req: F-001.Req-8
  it('« Accueil » ramène à l’accueil, sans partie en cours', async () => {
    await jouer(TROIS, ['Chloé'])

    await userEvent.click(screen.getByRole('button', { name: 'Accueil' }))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieEnCours()).toBeNull()
  })
})

describe('stockage persistant demandé', () => {
  // req: NF-003.Req-1
  it('après l’enregistrement réussi du résultat seulement, une fois', async () => {
    const persistance = { demander: vi.fn(async () => {}), estPersistant: async () => null }
    const plein = historiquePlein()

    await jouer(TROIS, ['Chloé'], { persistance })
    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(persistance.demander).not.toHaveBeenCalled()

    plein.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Accueil' }))
    await userEvent.click(screen.getByRole('button', { name: 'Historique' }))

    expect(persistance.demander).toHaveBeenCalledTimes(1)
  })
})
