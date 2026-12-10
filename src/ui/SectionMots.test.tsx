import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import en from '../i18n/en.json'
import type { PaireDeMots } from '../mots'
import { creerPaire } from '../mots/domain/paireDeMots'
import { demarrerApp, dependancesDeTest, type OptionsDemarrage } from '../test/demarrerApp'

// Banque de test étiquetée (ADR 004) ; aléatoire 0.99 : la dernière candidate est tirée.
const classee = (a: string, b: string, categorie: string, niveau: string) =>
  ({ ...creerPaire(a, b), categorie, niveau }) as PaireDeMots
const CHAT = classee('chat', 'tigre', 'animaux', 'facile')
const HIBOU = classee('hibou', 'chouette', 'animaux', 'subtil')
const POMME = classee('pomme', 'poire', 'nourriture', 'facile')
const LAC = classee('lac', 'étang', 'lieux', 'normal')
const BANQUE = [CHAT, HIBOU, POMME, LAC]
const PIZZA = creerPaire('pizza', 'quiche')
const TATA = creerPaire('Tata Jeanne', 'Tonton Paul')
const TROIS = ['Alice', 'Bruno', 'Chloé']

interface Contexte {
  perso?: PaireDeMots[]
  recentes?: string[]
  reglages?: Record<string, unknown>
}

/** Prépare le stockage (joueurs, paires perso, récentes, réglages) puis ouvre la préparation. */
async function ouvrirPreparation(
  { perso = [], recentes = [], reglages }: Contexte = {},
  options: OptionsDemarrage = {},
) {
  const deps = dependancesDeTest()
  deps.depotJoueursMemorises.memoriser(TROIS)
  deps.depotPairesPerso.enregistrer(perso)
  for (const id of recentes) deps.dependancesPartie.pairesRecentes.ajouter(id)
  if (reglages) {
    localStorage.setItem(
      'undercover:reglagesMemorises',
      JSON.stringify({
        schemaVersion: 1,
        donnee: { undercover: 1, mrWhite: 0, rolesSpeciaux: null, ...reglages },
      }),
    )
  }
  const app = demarrerApp({ candidates: BANQUE, ...options })
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  return app
}

const section = () => screen.getByRole('button', { name: /^Mots/ })
const deplier = () => userEvent.click(section())
const disponibles = () => screen.getByTestId('paires-disponibles')
const seulement = () => screen.getByRole('checkbox', { name: 'Seulement mes paires' })
const categorie = (nom: string) => screen.getByRole('checkbox', { name: nom })
const niveau = (nom: string) => screen.getByRole('radio', { name: nom })
const lancer = () => screen.getByRole('button', { name: 'Lancer' })
const pairesJouees = () =>
  JSON.parse(localStorage.getItem('undercover:pairesRecentes') ?? 'null')?.donnee ?? []
const reglagesMemorises = () =>
  JSON.parse(localStorage.getItem('undercover:reglagesMemorises') ?? 'null')?.donnee

async function lancerPartie() {
  await userEvent.click(lancer())
  await screen.findByRole('heading', { name: 'Distribution des mots' })
}

describe('section « Mots » : catégories et niveau (F-016)', () => {
  // req: F-016.Req-2
  it('repliée par défaut ; résumé « Toutes les paires » avec banque et paires perso ; dépliée, aucun filtre', async () => {
    await ouvrirPreparation({ perso: [PIZZA] })

    expect(
      await screen.findByRole('button', { name: 'Mots Toutes les paires (5)' }),
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('checkbox', { name: 'Animaux' })).not.toBeInTheDocument()

    await deplier()

    expect(section()).toHaveAttribute('aria-expanded', 'true')
    for (const nom of ['Animaux', 'Nourriture et boissons', 'Divers']) {
      expect(categorie(nom)).toBeChecked()
    }
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(11)
    expect(niveau('Tous niveaux')).toBeChecked()
    expect(disponibles()).toHaveTextContent('5 paires disponibles')
    expect(disponibles()).toHaveAttribute('aria-live', 'polite')
  })

  // req: F-016.Req-2
  // req: F-016.Req-3
  // req: F-016.Req-4
  it('« Tout décocher », « Animaux », « Facile » : compte, résumé, tirage et mémorisation', async () => {
    await ouvrirPreparation({ perso: [PIZZA] })
    await deplier()

    await userEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))
    await userEvent.click(categorie('Animaux'))
    await userEvent.click(niveau('Facile'))

    expect(disponibles()).toHaveTextContent('1 paire disponible')
    expect(section()).toHaveAccessibleName('Mots Facile · 1 catégorie (1 paire)')
    expect(
      screen.getByText('Vos paires perso ne sont pas comptées quand un filtre est actif.'),
    ).toBeInTheDocument()
    await lancerPartie()
    expect(pairesJouees()).toEqual([CHAT.id])
    expect(reglagesMemorises()).toMatchObject({ categories: ['animaux'], niveau: 'facile' })
    expect(reglagesMemorises()).not.toHaveProperty('seulementMesPaires')
  })

  // req: F-016.Req-2
  it('« Tout cocher » rétablit les 11 catégories', async () => {
    await ouvrirPreparation()
    await deplier()
    await userEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))

    await userEvent.click(screen.getByRole('button', { name: 'Tout cocher' }))

    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(11)
    expect(section()).toHaveAccessibleName('Mots Toutes les paires (4)')
  })

  // req: F-016.Req-3
  it('aucune catégorie cochée : « Lancer » désactivé avec sa raison', async () => {
    await ouvrirPreparation()
    await deplier()

    await userEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))

    expect(lancer()).toBeDisabled()
    expect(lancer()).toHaveAccessibleDescription('Cochez au moins une catégorie.')
  })

  // req: F-016.Req-3
  it('filtre sans paire : « Lancer » désactivé avec sa raison', async () => {
    await ouvrirPreparation()
    await deplier()
    await userEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))
    await userEvent.click(categorie('Lieux'))

    await userEvent.click(niveau('Subtil'))

    expect(disponibles()).toHaveTextContent('0 paire disponible')
    expect(lancer()).toBeDisabled()
    expect(lancer()).toHaveAccessibleDescription('Aucune paire ne correspond à ces filtres.')
  })

  // req: F-016.Req-3
  it('anti-répétition dans le filtre : la paire non jouée récemment est tirée', async () => {
    await ouvrirPreparation({ recentes: [POMME.id] })
    await deplier()
    await userEvent.click(niveau('Facile'))

    await lancerPartie()

    expect(pairesJouees()).toEqual([POMME.id, CHAT.id])
  })

  // req: F-016.Req-4
  it('filtres mémorisés reproposés ; valeurs inconnues ignorées', async () => {
    await ouvrirPreparation({ reglages: { categories: ['animaux', 'espace'], niveau: 'extreme' } })

    expect(
      await screen.findByRole('button', { name: 'Mots 1 catégorie (2 paires)' }),
    ).toBeInTheDocument()
    await deplier()
    expect(categorie('Animaux')).toBeChecked()
    expect(categorie('Lieux')).not.toBeChecked()
    expect(niveau('Tous niveaux')).toBeChecked()
  })

  // req: F-016.Req-2
  it('banque en cours de chargement : « … » puis le compte', async () => {
    let charger: (paires: PaireDeMots[]) => void = () => {}
    await ouvrirPreparation(
      {},
      { chargerBanque: () => new Promise((resolve) => (charger = resolve)) },
    )

    expect(section()).toHaveAccessibleName('Mots Toutes les paires (…)')
    charger(BANQUE)
    expect(
      await screen.findByRole('button', { name: 'Mots Toutes les paires (4)' }),
    ).toBeInTheDocument()
  })

  // req: F-016.Req-2
  it('banque indisponible : mention, filtres désactivés, échec journalisé ; la paire perso est jouée', async () => {
    const cause = new Error('chunk introuvable')
    const { journal } = await ouvrirPreparation(
      { perso: [PIZZA] },
      {
        chargerBanque: async () => {
          throw cause
        },
      },
    )
    await deplier()

    expect(
      await screen.findByText(
        'Banque de mots indisponible : seules vos paires perso seront jouées.',
      ),
    ).toBeInTheDocument()
    expect(categorie('Animaux')).toBeDisabled()
    expect(niveau('Facile')).toBeDisabled()
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'mots.chargerBanque',
      objet: 'banque',
      cause,
      correlation: 'app',
    })
    await lancerPartie()
    expect(pairesJouees()).toEqual([PIZZA.id])
  })

  // req: F-016.Req-3
  // req: F-016.Req-5
  it('changement de langue : filtre gardé, textes traduits, banque de la langue rechargée', async () => {
    const langues: string[] = []
    await ouvrirPreparation(
      {},
      {
        chargerBanque: async (langue) => {
          langues.push(langue)
          return langue === 'en' ? [classee('cat', 'tiger', 'animaux', 'facile')] : BANQUE
        },
      },
    )
    await deplier()
    await userEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))
    await userEvent.click(categorie('Animaux'))
    await userEvent.click(niveau('Facile'))

    await userEvent.click(screen.getByRole('button', { name: 'Anglais' }))

    expect(await screen.findByTestId('paires-disponibles')).toHaveTextContent('1 pair available')
    expect(screen.getByRole('checkbox', { name: 'Animals' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Food and drinks' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Easy' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Tricky' })).toBeInTheDocument()
    expect(langues).toEqual(['fr', 'en'])
  })
})

describe('section « Mots » : seulement mes paires (F-017)', () => {
  // req: F-017.Req-1
  it('sans paire perso : case désactivée avec sa raison ; option mémorisée affichée décochée', async () => {
    await ouvrirPreparation({ reglages: { seulementMesPaires: true } })
    await deplier()

    expect(seulement()).toBeDisabled()
    expect(seulement()).not.toBeChecked()
    expect(seulement()).toHaveAccessibleDescription(
      expect.stringContaining('Ajoutez d’abord des paires dans « Mes paires ».'),
    )
    expect(section()).toHaveAccessibleName('Mots Toutes les paires (4)')
  })

  // req: F-017.Req-1
  // req: F-017.Req-3
  // req: F-017.Req-4
  it('cochée : résumé, compte, filtres désactivés et conservés ; tirage parmi les paires perso, mémorisé', async () => {
    await ouvrirPreparation({ perso: [PIZZA, TATA] })
    await deplier()
    await userEvent.click(niveau('Subtil'))
    expect(seulement()).toHaveAccessibleDescription('2 paires perso')

    await userEvent.click(seulement())

    expect(section()).toHaveAccessibleName('Mots Seulement mes paires (2)')
    expect(disponibles()).toHaveTextContent('2 paires disponibles')
    expect(screen.getByText('Sans effet sur vos paires perso (non classées).')).toBeInTheDocument()
    expect(categorie('Animaux')).toBeDisabled()
    expect(niveau('Subtil')).toBeDisabled()
    expect(niveau('Subtil')).toBeChecked()
    await lancerPartie()
    expect([PIZZA.id, TATA.id]).toContain(pairesJouees()[0])
    expect(reglagesMemorises()).toMatchObject({ seulementMesPaires: true, niveau: 'subtil' })
  })

  // req: F-017.Req-4
  it('décochée de nouveau : le filtre s’applique à nouveau', async () => {
    await ouvrirPreparation({ perso: [PIZZA] })
    await deplier()
    await userEvent.click(niveau('Subtil'))
    await userEvent.click(seulement())

    await userEvent.click(seulement())

    expect(disponibles()).toHaveTextContent('1 paire disponible')
    expect(niveau('Subtil')).toBeEnabled()
  })

  // req: F-017.Req-4
  it('filtre sans paire puis option cochée : le lancement redevient possible', async () => {
    await ouvrirPreparation({ perso: [PIZZA] })
    await deplier()
    await userEvent.click(screen.getByRole('button', { name: 'Tout décocher' }))
    expect(lancer()).toBeDisabled()

    await userEvent.click(seulement())

    expect(lancer()).toBeEnabled()
  })

  // req: F-017.Req-2
  it('toutes les paires perso jouées récemment : information non bloquante, une d’elles rejouée', async () => {
    await ouvrirPreparation({ perso: [PIZZA, TATA], recentes: [PIZZA.id, TATA.id] })
    await deplier()
    expect(
      screen.queryByText('Toutes vos paires ont été jouées récemment : elles vont revenir.'),
    ).not.toBeInTheDocument()

    await userEvent.click(seulement())

    expect(
      screen.getByText('Toutes vos paires ont été jouées récemment : elles vont revenir.'),
    ).toBeInTheDocument()
    await lancerPartie()
    expect(pairesJouees()).toHaveLength(2)
  })

  // req: F-017.Req-2
  it('anti-répétition parmi les paires perso : la paire non jouée récemment est tirée', async () => {
    const troisieme = creerPaire('mer', 'océan')
    await ouvrirPreparation({ perso: [troisieme, PIZZA, TATA], recentes: [PIZZA.id, TATA.id] })
    await deplier()
    await userEvent.click(seulement())

    await lancerPartie()

    expect(pairesJouees().at(-1)).toBe(troisieme.id)
  })

  // req: F-017.Req-3
  it('option mémorisée : cochée à la préparation suivante', async () => {
    await ouvrirPreparation({ perso: [PIZZA, TATA], reglages: { seulementMesPaires: true } })

    expect(section()).toHaveAccessibleName('Mots Seulement mes paires (2)')
    await deplier()
    expect(seulement()).toBeChecked()
  })

  // req: F-017.Req-1
  it('500 paires perso : le compte s’affiche', async () => {
    const perso = Array.from({ length: 500 }, (_, i) => creerPaire(`a${i}`, `b${i}`))
    await ouvrirPreparation({ perso })
    await deplier()

    expect(seulement()).toHaveAccessibleDescription('500 paires perso')
  })

  // req: F-017.Req-5
  it('en anglais : « Only my pairs », accord « 1 custom pair »', async () => {
    localStorage.setItem(
      'undercover:preferences',
      JSON.stringify({ schemaVersion: 1, donnee: { langue: 'en', theme: 'clair' } }),
    )
    const deps = dependancesDeTest()
    deps.depotJoueursMemorises.memoriser(TROIS)
    deps.depotPairesPerso.enregistrer([PIZZA])
    demarrerApp({ candidates: BANQUE })
    await userEvent.click(screen.getByRole('button', { name: en['accueil.nouvellePartie'] }))
    await userEvent.click(screen.getByRole('button', { name: /^Words/ }))

    expect(screen.getByRole('checkbox', { name: 'Only my pairs' })).toHaveAccessibleDescription(
      '1 custom pair',
    )
    expect(screen.getByRole('button', { name: /^Words/ })).toHaveAccessibleName(
      'Words All pairs (5)',
    )
  })
})

describe('« Rejouer » avec les réglages de mots (F-016, F-017)', () => {
  /** Distribution des 3 cartes puis Chloé (Undercover, cartes non mélangées) éliminée. */
  async function finirLaPartie() {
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
  }
  const rejouer = () =>
    userEvent.click(screen.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }))

  // req: F-017.Req-3
  // req: F-016.Req-4
  it('relance avec l’option et les filtres de la partie qui vient de finir', async () => {
    await ouvrirPreparation({ perso: [PIZZA] })
    await deplier()
    await userEvent.click(niveau('Subtil'))
    await lancerPartie()
    expect(pairesJouees()).toEqual([HIBOU.id])
    await finirLaPartie()

    await rejouer()

    await screen.findByRole('heading', { name: 'Distribution des mots' })
    // Filtre « Subtil » : la seule paire subtile revient (cycle anti-répétition).
    expect(pairesJouees()).toEqual([HIBOU.id])
  })

  // req: F-017.Req-3
  it('option gardée par « Rejouer » ; sans paire perso, lancement refusé avec un message dédié', async () => {
    const { depotPairesPerso } = await ouvrirPreparation({ perso: [PIZZA] })
    await deplier()
    await userEvent.click(seulement())
    await lancerPartie()
    await finirLaPartie()
    await rejouer()
    await screen.findByRole('heading', { name: 'Distribution des mots' })
    expect(pairesJouees()).toEqual([PIZZA.id])
    await finirLaPartie()
    depotPairesPerso.enregistrer([])

    await rejouer()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Aucune paire perso : décochez « Seulement mes paires » ou ajoutez des paires.',
    )
    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
  })
})
