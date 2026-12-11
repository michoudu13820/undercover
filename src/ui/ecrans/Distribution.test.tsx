import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { PaireDeMots } from '../../mots'
import { creerPaire } from '../../mots/domain/paireDeMots'
import { demarrerApp, dependancesDeTest, type OptionsDemarrage } from '../../test/demarrerApp'

// Aléatoire par défaut (demarrerApp) : cartes non mélangées et mot des Civils = « zèbre ».
// 5 joueurs, répartition proposée : cartes 1 à 3 Civils, carte 4 Undercover, carte 5 Mr. White.
const NOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const MOT_CIVILS = 'zèbre'
const MOT_UNDERCOVER = 'girafe'
const CLE_PARTIE = 'undercover:partieEnCours'
const RECACHER = 'Touche la carte pour la recacher'

const partieStockee = () => {
  const brut = localStorage.getItem(CLE_PARTIE)
  return brut === null ? null : JSON.parse(brut).donnee
}
const motsDansLeDom = () =>
  [MOT_CIVILS, MOT_UNDERCOVER, 'Tu es Mr. White'].filter((mot) =>
    document.body.innerHTML.includes(mot),
  )

/** UX-011 : le joueur annoncé ferme la pop-up « C'est ton tour » avant de choisir sa carte. */
const cestMoi = () => userEvent.click(screen.getByRole('button', { name: 'C’est moi' }))

/** Ouvre l'app avec une liste mémorisée, lance la partie et ferme la pop-up du 1er joueur. */
async function lancer(noms = NOMS, options: OptionsDemarrage = {}, fermerAnnonce = true) {
  dependancesDeTest().depotJoueursMemorises.memoriser(noms)
  const app = demarrerApp(options)
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  if (fermerAnnonce) await cestMoi()
  return app
}

const paquet = () => screen.getByRole('list', { name: 'Cartes' })
const boutonsDuPaquet = () => within(paquet()).getAllByRole('button')
const carte = (numero: number) => within(paquet()).getByRole('button', { name: `Carte ${numero}` })
const cartePrise = (numero: number, nom: string) =>
  within(paquet()).getByRole('button', { name: `Carte ${numero}, prise par ${nom}` })
const oui = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Oui' })
const non = () => within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Non' })
/** Recache la carte ; s'il reste un joueur, sa pop-up s'ouvre (UX-011) et `fermer` la ferme. */
async function recacher(fermer = false) {
  await userEvent.click(screen.getByText(RECACHER))
  if (fermer && screen.queryByRole('dialog')) await cestMoi()
}

/** Chaque joueur, dans l'ordre, prend la carte de même rang (Alice la 1, Bruno la 2…). */
async function distribuer(noms = NOMS, jusqua?: string) {
  for (const [i, nom] of noms.entries()) {
    if (nom === jusqua) return
    await userEvent.click(carte(i + 1))
    await recacher(noms[i + 1] !== jusqua)
  }
}

function passerEnArrierePlanPuisRevenir() {
  const changer = (etat: DocumentVisibilityState) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: etat })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }
  changer('hidden')
  changer('visible')
}

describe('pop-up « C’est ton tour » avant le choix de la carte (UX-011)', () => {
  const annonce = () => screen.getByRole('dialog')

  // source: UX-011 (docs/specs/stories/UX-011-distribution-prenom-en-grand.story.md)
  it('annonce le joueur en grand, dans une fenêtre modale ; les cartes attendent « C’est moi »', async () => {
    await lancer(NOMS, {}, false)

    expect(annonce()).toHaveAccessibleName('Alice')
    expect(annonce()).toHaveAttribute('aria-modal', 'true')
    expect(within(annonce()).getByText('Alice')).toHaveClass('annonce-joueur__nom')
    expect(within(annonce()).getByText('C’est ton tour')).toBeInTheDocument()
    expect(within(annonce()).getByRole('button', { name: 'C’est moi' })).toHaveFocus()
    for (const bouton of boutonsDuPaquet()) expect(bouton).toBeDisabled()
    expect(motsDansLeDom()).toEqual([])
  })

  // source: UX-011
  it('Échap ne la ferme pas : seul « C’est moi » la ferme, puis le joueur choisit sa carte', async () => {
    await lancer(NOMS, {}, false)

    await userEvent.keyboard('{Escape}')
    expect(annonce()).toBeInTheDocument()

    await cestMoi()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    for (const bouton of boutonsDuPaquet()) expect(bouton).toBeEnabled()
    expect(carte(1)).toHaveFocus()
  })

  // source: UX-011
  it('s’ouvre à nouveau pour le joueur suivant, avec son prénom', async () => {
    await lancer()
    await userEvent.click(carte(1))

    await recacher()

    expect(annonce()).toHaveAccessibleName('Bruno')
    for (const bouton of boutonsDuPaquet()) expect(bouton).toBeDisabled()
  })

  // source: UX-011
  it('au rechargement, s’ouvre à nouveau pour le joueur courant, même après « C’est moi »', async () => {
    const app = await lancer()

    app.unmount()
    demarrerApp()

    expect(annonce()).toHaveAccessibleName('Alice')
    expect(motsDansLeDom()).toEqual([])
  })

  // source: UX-011
  it('en anglais : « Your turn » et « It’s me »', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(NOMS)
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))
    await userEvent.click(screen.getByRole('button', { name: 'New game' }))
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))

    expect(await screen.findByText('Your turn')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'It’s me' })).toBeInTheDocument()
  })
})

describe('lancement et distribution des mots', () => {
  // req: F-001.Req-2
  // req: F-001.Req-4
  // req: F-001.Req-11
  it('lance la partie : une carte face cachée par joueur, sans nom ni rôle, toutes libres, partie enregistrée', async () => {
    await lancer()

    expect(screen.getByText('Au tour d’Alice : choisis une carte.')).toBeInTheDocument()
    expect(boutonsDuPaquet().map((bouton) => bouton.getAttribute('aria-label'))).toEqual([
      'Carte 1',
      'Carte 2',
      'Carte 3',
      'Carte 4',
      'Carte 5',
    ])
    for (const bouton of boutonsDuPaquet()) expect(bouton).toBeEnabled()
    expect(within(paquet()).queryByText(/Alice|Bruno|Civil|Undercover|White/)).toBeNull()
    expect(motsDansLeDom()).toEqual([])
    expect(partieStockee()).toMatchObject({
      etat: { nom: 'distribution', joueur: 0, carte: null, retournee: false },
      paire: { motCivils: MOT_CIVILS, motUndercover: MOT_UNDERCOVER },
    })
  })

  // req: F-001.Req-3
  it('compte la paire comme jouée dès le lancement', async () => {
    await lancer()

    expect(dependancesDeTest().dependancesPartie.pairesRecentes.lire()).toEqual(['girafe|zebre'])
  })

  // req: F-001.Req-3
  it('refuse le lancement sans paire disponible : message, préparation conservée, erreur journalisée', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(NOMS)
    const { journal } = demarrerApp({ candidates: [] })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de lancer : aucune paire de mots disponible. Ajoute des paires dans « Mes paires » depuis l’accueil, puis relance.',
    )
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'mots.tirerPaire', correlation: 'app' }),
    )
  })

  // req: F-001.Req-3
  // source: revue docs/audits/2026-12-03-review.md (🟠 échec du lancement non traité) ; AGENTS.md « Diagnostic des erreurs »
  it('signale un échec du chargement des paires (chunk absent après redéploiement) et le journalise', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(NOMS)
    const panne = new TypeError('Failed to fetch dynamically imported module')
    const { journal } = demarrerApp({ chargerCandidates: () => Promise.reject(panne) })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de lancer la partie. Recharge l’application puis réessaie.',
    )
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'partie.lancer',
      objet: 'partie',
      cause: panne,
      correlation: 'app',
    })
  })

  // req: F-001.Req-1
  // req: F-001.Req-11
  // source: revue docs/audits/2026-12-03-review.md (🟡 « Retour » pendant le lancement)
  it('n’enregistre aucune partie quand on quitte la préparation pendant le lancement', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(['Alice', 'Bruno', 'Chloé'])
    let terminerChargement: (paires: readonly PaireDeMots[]) => void = () => {}
    demarrerApp({
      chargerCandidates: () =>
        new Promise((resoudre) => {
          terminerChargement = resoudre
        }),
    })
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))

    await act(async () => terminerChargement([creerPaire('girafe', 'zèbre')]))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
  })

  // req: F-001.Req-4
  it('la carte touchée se retourne et affiche le mot, sans confirmation ; elle devient celle du joueur', async () => {
    await lancer()

    await userEvent.click(carte(3))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(screen.getByText(RECACHER)).toBeInTheDocument()
    for (const numero of [1, 2, 4, 5]) expect(carte(numero)).toBeDisabled()
    const stockee = partieStockee()
    expect(stockee.etat).toEqual({ nom: 'distribution', joueur: 0, carte: 2, retournee: true })
    expect(stockee.cartes[2]).toEqual({ role: 'civil', joueurId: 'j1' })
  })

  // req: F-001.Req-4
  it('affiche le mot des Undercover sur leur carte et « Tu es Mr. White », sans mot, sur la sienne', async () => {
    await lancer()

    await userEvent.click(carte(4))
    expect(screen.getByText(MOT_UNDERCOVER)).toBeInTheDocument()
    await recacher(true)

    await userEvent.click(carte(5))
    expect(screen.getByText('Tu es Mr. White')).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual(['Tu es Mr. White'])
  })

  // req: F-001.Req-4
  it('toucher la carte retournée la recache et la grise ; au joueur suivant, sur une carte libre', async () => {
    await lancer()
    await userEvent.click(carte(3))

    await recacher(true)

    expect(motsDansLeDom()).toEqual([])
    expect(cartePrise(3, 'Alice')).toBeDisabled()
    expect(cartePrise(3, 'Alice')).toHaveTextContent(/^Ali\.$/)
    expect(screen.getByText('Au tour de Bruno : choisis une carte.')).toBeInTheDocument()
    for (const numero of [1, 2, 4, 5]) expect(carte(numero)).toBeEnabled()
    expect(carte(1)).toHaveFocus()
    expect(partieStockee().etat).toEqual({
      nom: 'distribution',
      joueur: 1,
      carte: null,
      retournee: false,
    })
  })

  // req: F-001.Req-4
  it('recache la carte quand l’app passe en arrière-plan ; seul son propriétaire peut la retourner à nouveau', async () => {
    await lancer()
    await userEvent.click(carte(3))

    passerEnArrierePlanPuisRevenir()

    expect(motsDansLeDom()).toEqual([])
    expect(
      screen.getByText('Au tour d’Alice : touche ta carte pour la revoir.'),
    ).toBeInTheDocument()
    expect(carte(3)).toBeEnabled()
    for (const numero of [1, 2, 4, 5]) expect(carte(numero)).toBeDisabled()
    await userEvent.click(carte(3))
    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
  })

  // req: F-001.Req-4
  // req: F-001.Req-11
  it('au rechargement pendant qu’une carte est retournée, elle revient cachée et le mot est absent du DOM', async () => {
    const app = await lancer()
    await userEvent.click(carte(3))

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('heading', { name: 'Distribution des mots' })).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
    await cestMoi()
    expect(carte(3)).toBeEnabled()
    expect(carte(1)).toBeDisabled()
    expect(partieStockee().etat).toEqual({
      nom: 'distribution',
      joueur: 0,
      carte: 2,
      retournee: false,
    })
  })

  // req: F-001.Req-4
  it('un double tap sur une carte la retourne une seule fois, sans la recacher ni sauter de joueur', async () => {
    await lancer()

    await userEvent.dblClick(carte(1))

    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(partieStockee().etat).toEqual({
      nom: 'distribution',
      joueur: 0,
      carte: 0,
      retournee: true,
    })
  })

  // req: F-001.Req-4
  it('passe au tour de parole quand le dernier joueur recache sa carte', async () => {
    await lancer()

    await distribuer()

    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
    expect(partieStockee().etat).toEqual({ nom: 'discussion', premier: 3 })
  })

  // req: F-001.Req-11
  it('reprend une partie en cours de distribution à l’ouverture, au joueur dont c’est le tour', async () => {
    const app = await lancer()
    await distribuer(NOMS, 'Chloé')

    app.unmount()
    demarrerApp()

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Chloé')
    await cestMoi()
    expect(screen.getByText('Au tour de Chloé : choisis une carte.')).toBeInTheDocument()
    expect(cartePrise(1, 'Alice')).toHaveTextContent(/^Ali\.$/)
    expect(cartePrise(2, 'Bruno')).toHaveTextContent(/^Bru\.$/)
    expect(cartePrise(2, 'Bruno')).toBeDisabled()
    expect(carte(3)).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Nouvelle partie' })).not.toBeInTheDocument()
  })
})

describe('revoir son mot pendant la partie', () => {
  // 3 joueurs : Alice carte 1 (Civile), Bruno carte 2 (Civil), Chloé carte 3 (Undercover) ;
  // ordre de parole : Chloé (1), Alice (2), Bruno (3).
  const TROIS = ['Alice', 'Bruno', 'Chloé']
  const parole = () => screen.getByRole('list', { name: 'Ordre de parole' })
  const tuile = (nom: string) =>
    within(parole()).getByRole('button', { name: new RegExp(`^\\d+\\. ${nom}$`) })

  async function jusquAuTourDeParole() {
    const app = await lancer(TROIS)
    await distribuer(TROIS)
    return app
  }

  // req: F-001.Req-13
  it('sa carte du tour de parole se retourne après « Je confirme, je suis bien Alice »', async () => {
    await jusquAuTourDeParole()

    expect(
      within(parole())
        .getAllByRole('button')
        .map((bouton) => bouton.getAttribute('aria-label')),
    ).toEqual(['1. Chloé', '2. Alice', '3. Bruno'])
    await userEvent.click(tuile('Alice'))
    const fenetre = screen.getByRole('alertdialog', { name: 'Je confirme, je suis bien Alice' })
    expect(within(fenetre).getByRole('button', { name: 'Non' })).toHaveFocus()
    expect(motsDansLeDom()).toEqual([])

    await userEvent.click(oui())

    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(tuile('Bruno')).toBeDisabled()
    await recacher()
    expect(motsDansLeDom()).toEqual([])
    expect(tuile('Bruno')).toBeEnabled()
  })

  // req: F-001.Req-13
  it('montre à chacun le mot de sa propre carte', async () => {
    await jusquAuTourDeParole()

    await userEvent.click(tuile('Chloé'))
    await userEvent.click(oui())

    expect(screen.getByText(MOT_UNDERCOVER)).toBeInTheDocument()
  })

  // req: F-001.Req-13
  it.each([
    ['NON', () => userEvent.click(non())],
    ['Échap', () => userEvent.keyboard('{Escape}')],
  ])('ne révèle rien sur %s', async (_cas, refuser) => {
    await jusquAuTourDeParole()
    await userEvent.click(tuile('Alice'))

    await refuser()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
  })

  // req: F-001.Req-13
  it('recache la tuile quand l’app passe en arrière-plan', async () => {
    await jusquAuTourDeParole()
    await userEvent.click(tuile('Alice'))
    await userEvent.click(oui())

    passerEnArrierePlanPuisRevenir()

    expect(motsDansLeDom()).toEqual([])
    expect(tuile('Alice')).toBeEnabled()
  })

  // req: F-001.Req-13
  // req: F-001.Req-11
  it('ne garde jamais une tuile retournée : un rechargement la restitue cachée', async () => {
    const app = await jusquAuTourDeParole()
    await userEvent.click(tuile('Alice'))
    await userEvent.click(oui())
    const avant = localStorage.getItem(CLE_PARTIE)

    app.unmount()
    demarrerApp()

    expect(localStorage.getItem(CLE_PARTIE)).toBe(avant)
    expect(screen.getByRole('heading', { name: 'Tour de parole' })).toBeInTheDocument()
    expect(motsDansLeDom()).toEqual([])
  })
})

describe('abandon de partie', () => {
  const abandonner = () => userEvent.click(screen.getByRole('button', { name: 'Abandonner' }))

  // req: F-001.Req-12
  // req: F-001.Req-9
  it.each([
    ['aucune carte retournée', async () => {}],
    ['carte retournée', () => userEvent.click(carte(1))],
  ])(
    'abandonne la distribution (%s) après confirmation : partie effacée, rien en historique, accueil',
    async (_cas, preparer) => {
      await lancer()
      await preparer()

      await abandonner()
      expect(
        screen.getByRole('alertdialog', { name: 'Abandonner la partie ?' }),
      ).toBeInTheDocument()
      await userEvent.click(oui())

      expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
      expect(motsDansLeDom()).toEqual([])
      expect(partieStockee()).toBeNull()
      expect(localStorage.getItem('undercover:historique')).toBeNull()
      expect(dependancesDeTest().dependancesPartie.pairesRecentes.lire()).toEqual(['girafe|zebre'])
    },
  )

  // req: F-001.Req-12
  it.each([
    ['NON', () => userEvent.click(non())],
    ['Échap', () => userEvent.keyboard('{Escape}')],
  ])('continue la partie à l’identique sur %s', async (_cas, refuser) => {
    await lancer()
    await userEvent.click(carte(1))
    const avant = localStorage.getItem(CLE_PARTIE)

    await abandonner()
    await refuser()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText(MOT_CIVILS)).toBeInTheDocument()
    expect(localStorage.getItem(CLE_PARTIE)).toBe(avant)
  })

  // req: F-001.Req-12
  it('abandonne depuis le tour de parole', async () => {
    await lancer(['Alice', 'Bruno', 'Chloé'])
    await distribuer(['Alice', 'Bruno', 'Chloé'])

    await abandonner()
    await userEvent.click(oui())

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(partieStockee()).toBeNull()
  })

  // req: F-001.Req-12
  // source: UX-003 - « Retour » est la seule sortie de la préparation (pas d'« Abandonner »).
  it('quitte la préparation par « Retour », confirmé : accueil, liste mémorisée inchangée', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(['Alice', 'Bruno', 'Chloé'])
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Alice' }))

    expect(screen.queryByRole('button', { name: 'Abandonner' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    await userEvent.click(oui())

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(dependancesDeTest().depotJoueursMemorises.lire()).toEqual(['Alice', 'Bruno', 'Chloé'])
    expect(partieStockee()).toBeNull()
  })
})
