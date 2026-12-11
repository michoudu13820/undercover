import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../i18n/en.json'
import type { Partie } from '../partie'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'
import { unResultat } from '../test/resultats'

// Constats 🟠 de l'audit d'accessibilité du 2026-12-11 (docs/audits/2026-12-11-accessibility.md).

const bouton = (nom: string) => screen.getByRole('button', { name: nom })
const titre = () => screen.getByRole('heading', { level: 1 })

/** Préparation avec une liste modifiée : « Retour » ouvre la confirmation « Quitter sans lancer ? ». */
async function ouvrirConfirmationDeRetour() {
  demarrerApp()
  await userEvent.click(bouton('Nouvelle partie'))
  await userEvent.type(screen.getByRole('textbox', { name: 'Nom du joueur' }), 'Zoé')
  await userEvent.click(bouton('Ajouter'))
  await userEvent.click(bouton('Retour'))
  return screen.getByRole('alertdialog', { name: 'Quitter sans lancer ?' })
}

const CINQ = ['Alice', 'Bob', 'Chloé', 'David', 'Eve']

/** Partie de 5 joueurs au vote du tour 1 : Bob Undercover, les autres Civils. */
function partieAuVote(): Partie {
  return {
    id: 'p-a11y',
    joueurs: CINQ.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: false })),
    cartes: CINQ.map((nom, i) => ({
      role: nom === 'Bob' ? ('undercover' as const) : ('civil' as const),
      joueurId: `j${i + 1}`,
    })),
    paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
    etat: { nom: 'vote' },
    tour: 1,
    eliminations: [],
  }
}

/** Ouvre l'application sur une partie enregistrée. */
function ouvrirPartie(partie: Partie) {
  localStorage.setItem(
    'undercover:partieEnCours',
    JSON.stringify({ schemaVersion: 1, donnee: partie }),
  )
  return demarrerApp()
}

const designer = (nom: string) =>
  userEvent.click(
    within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
      name: nom,
    }),
  )

describe('A11Y-001 : confirmations et pop-up « C’est ton tour » gardent le focus', () => {
  // bug:A11Y-001
  it('Tab et Maj+Tab tournent entre les boutons de la confirmation, sans en sortir', async () => {
    const dialogue = await ouvrirConfirmationDeRetour()
    const non = within(dialogue).getByRole('button', { name: 'Non' })
    const oui = within(dialogue).getByRole('button', { name: 'Oui' })
    expect(non).toHaveFocus()

    await userEvent.tab()
    expect(oui).toHaveFocus()
    await userEvent.tab()
    expect(non).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(oui).toHaveFocus()
  })

  // bug:A11Y-001
  it('focus sorti de la confirmation : Tab l’y ramène, Échap la ferme quand même', async () => {
    const dialogue = await ouvrirConfirmationDeRetour()
    ;(document.activeElement as HTMLElement).blur()

    await userEvent.tab()
    expect(within(dialogue).getByRole('button', { name: 'Non' })).toHaveFocus()

    ;(document.activeElement as HTMLElement).blur()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(bouton('Lancer')).toBeInTheDocument()
  })

  // bug:A11Y-001
  it('écran « désigné », focus sorti de la confirmation d’abandon : Échap la ferme sans annuler la désignation', async () => {
    ouvrirPartie(partieAuVote())
    await designer('Bob')
    await userEvent.click(bouton('Abandonner'))
    ;(document.activeElement as HTMLElement).blur()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(bouton('Révéler son rôle')).toBeInTheDocument()
  })

  // bug:A11Y-001
  it('pop-up « C’est ton tour » : Tab reste sur « C’est moi », jamais sur la topbar', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    await userEvent.click(bouton('Lancer'))
    const annonce = await screen.findByRole('dialog')
    const cestMoi = within(annonce).getByRole('button', { name: 'C’est moi' })
    expect(cestMoi).toHaveFocus()

    await userEvent.tab()
    expect(cestMoi).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(cestMoi).toHaveFocus()
  })
})

describe('A11Y-002 : le focus n’est jamais perdu, le titre du document suit l’écran', () => {
  // bug:A11Y-002
  it('changement d’écran : focus sur le titre du nouvel écran, titre du document à jour', async () => {
    demarrerApp()
    expect(document.title).toBe('Undercover')

    await userEvent.click(bouton('Règles du jeu'))

    expect(titre()).toHaveTextContent('Règles du jeu')
    expect(titre()).toHaveFocus()
    expect(document.title).toBe('Règles du jeu - Undercover')

    await userEvent.click(bouton('Retour'))
    expect(titre()).toHaveFocus()
    expect(document.title).toBe('Undercover')
  })

  // bug:A11Y-002
  it('en anglais : titre du document traduit', async () => {
    demarrerApp()
    await userEvent.click(bouton('EN - Anglais'))

    await userEvent.click(bouton(en['accueil.regles']))

    expect(document.title).toBe(`${en['regles.titre']} - Undercover`)
  })

  // bug:A11Y-002
  it.each([
    ['NON', () => userEvent.click(bouton('Non'))],
    ['Échap', () => userEvent.keyboard('{Escape}')],
  ])('confirmation fermée par %s : focus rendu à son déclencheur', async (_, fermer) => {
    await ouvrirConfirmationDeRetour()

    await fermer()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(bouton('Retour')).toHaveFocus()
  })

  // bug:A11Y-002
  it('bouton activé qui disparaît (« Retirer » un joueur) : focus sur le titre, pas perdu', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))

    await userEvent.click(bouton('Retirer Chloé'))

    expect(screen.queryByRole('button', { name: 'Retirer Chloé' })).not.toBeInTheDocument()
    expect(titre()).toHaveFocus()
  })

  // bug:A11Y-002
  it('vue changée dans un écran (fiche joueur) : focus sur son titre', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([unResultat()])
    demarrerApp()
    await userEvent.click(bouton('Classement'))
    await userEvent.click(screen.getByRole('tab', { name: 'Depuis toujours' }))

    await userEvent.click(bouton('Fiche d’Alice'))

    expect(titre()).toHaveTextContent('Alice')
    expect(titre()).toHaveFocus()
    expect(document.title).toBe('Alice - Undercover')
  })
})

describe('A11Y-003 : un élément focalisé n’est jamais caché sous la barre d’actions fixe', () => {
  afterEach(() => vi.restoreAllMocks())

  /** Boîte d'un élément dans la fenêtre, de `top` à `bottom` (jsdom n'a pas de mise en page). */
  const placer = (element: Element, top: number, bottom: number) => {
    element.getBoundingClientRect = () => ({ top, bottom }) as DOMRect
  }

  // bug:A11Y-003
  it('focus sous la barre : la page défile juste assez pour le montrer au-dessus', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    placer(bouton('Lancer').parentElement!, 495, 568)
    const retirer = bouton('Retirer Eve')
    placer(retirer, 494, 538)

    retirer.focus()

    await waitFor(() => expect(defiler).toHaveBeenCalledWith({ top: 51, behavior: 'auto' }))
  })

  // CI Linux (WebKit) : le navigateur révèle le focus après notre image et le ramène sous la barre.
  it('focus encore sous la barre à l’image suivante : nouvelle correction, une seule', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    placer(bouton('Lancer').parentElement!, 495, 568)
    const retirer = bouton('Retirer Eve')
    placer(retirer, 494, 538)
    const imageSuivante = () => new Promise((fini) => requestAnimationFrame(() => fini(null)))

    retirer.focus()
    for (let image = 0; image < 5; image++) await imageSuivante()

    expect(defiler).toHaveBeenCalledTimes(2)
    expect(defiler).toHaveBeenLastCalledWith({ top: 51, behavior: 'auto' })
  })

  it('navigateur sans `:focus-visible` : le focus sous la barre est quand même amené au-dessus', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    placer(bouton('Lancer').parentElement!, 495, 568)
    const retirer = bouton('Retirer Eve')
    placer(retirer, 494, 538)
    Object.defineProperty(retirer, 'matches', {
      value: (selecteur: string) => {
        if (selecteur === ':focus-visible') throw new SyntaxError('sélecteur inconnu')
        return Element.prototype.matches.call(retirer, selecteur)
      },
    })

    retirer.focus()

    await waitFor(() => expect(defiler).toHaveBeenCalledWith({ top: 51, behavior: 'auto' }))
  })

  // bug:A11Y-003
  it('focus au-dessus de la barre, ou dans la barre : aucun défilement', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    placer(bouton('Lancer').parentElement!, 495, 568)
    const retirer = bouton('Retirer Eve')
    placer(retirer, 451, 495)
    placer(bouton('Lancer'), 507, 551)

    const imageSuivante = () => new Promise((fini) => requestAnimationFrame(() => fini(null)))

    retirer.focus()
    await imageSuivante()
    bouton('Lancer').focus()
    await imageSuivante()

    expect(defiler).not.toHaveBeenCalled()
  })

  // Navigateur sans `:focus-visible` (le sélecteur lève une erreur) : tout focus compte comme visible.
  it('sans prise en charge de :focus-visible, le focus sous la barre fait quand même défiler', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(CINQ)
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    const matches = Element.prototype.matches
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selecteur: string,
    ) {
      if (selecteur === ':focus-visible') throw new SyntaxError(`sélecteur inconnu : ${selecteur}`)
      return matches.call(this, selecteur)
    })
    placer(bouton('Lancer').parentElement!, 495, 568)
    const retirer = bouton('Retirer Eve')
    placer(retirer, 494, 538)

    retirer.focus()

    await waitFor(() => expect(defiler).toHaveBeenCalledWith({ top: 51, behavior: 'auto' }))
  })
})

describe('A11Y-004 : le rôle révélé est annoncé', () => {
  // bug:A11Y-004
  it('après « Révéler son rôle », le focus est sur la carte d’annonce, qui dit le rôle', async () => {
    ouvrirPartie(partieAuVote())
    await designer('Bob')

    await userEvent.click(bouton('Révéler son rôle'))

    const annonce = screen.getByRole('region', { name: 'Bob quitte la partie.' })
    expect(annonce).toHaveFocus()
    expect(annonce).toHaveAccessibleDescription('Son rôle : Undercover')
  })
})

describe('A11Y-005 : les cartes du classement gardent leur contenu pour les lecteurs d’écran', () => {
  const resultats = [
    unResultat({
      id: 'p1',
      date: '2026-12-02T09:00:00.000Z',
      joueurs: [
        ['Alice', 'civil', null],
        ['Bruno', 'civil', null],
        ['Chloé', 'undercover', 1],
        ['Dan', 'civil', 2],
      ],
    }),
  ]

  // bug:A11Y-005
  it('« Depuis toujours » : nom « Fiche de … », rang, points et détail en description', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer(resultats)
    demarrerApp()
    await userEvent.click(bouton('Classement'))
    await userEvent.click(screen.getByRole('tab', { name: 'Depuis toujours' }))

    expect(bouton('Fiche d’Alice')).toHaveAccessibleDescription('1 2 pts 1 partie · 1 victoire')
  })

  // bug:A11Y-005
  it('podium et suite du bilan : points et détail en description', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer(resultats)
    demarrerApp()
    await userEvent.click(bouton('Classement'))

    expect(bouton('Fiche d’Alice')).toHaveAccessibleDescription('2 pts 1 partie · 1 victoire')
    expect(bouton('Fiche de Chloé')).toHaveAccessibleDescription('4 0 pts 1 partie · 0 victoire')
  })
})

// Constats 🟡 du même audit.

describe('A11Y-006 : l’élimination ne passe pas que par le barré', () => {
  const carteDe = (liste: string, nom: string) =>
    within(screen.getByRole('list', { name: liste }))
      .getAllByRole('listitem')
      .find((carte) => within(carte).queryByText(nom) !== null)!

  // bug:A11Y-006
  it('détail d’une partie : la carte d’un éliminé dit « Éliminé », pas celle d’un survivant', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([unResultat()])
    demarrerApp()
    await userEvent.click(bouton('Historique'))
    await userEvent.click(screen.getByRole('button', { name: /Victoire des Civils/ }))

    expect(within(carteDe('Joueurs et rôles', 'Chloé')).getByText('Éliminé')).toBeInTheDocument()
    expect(
      within(carteDe('Joueurs et rôles', 'Alice')).queryByText('Éliminé'),
    ).not.toBeInTheDocument()
  })

  // bug:A11Y-006
  it('en anglais : texte traduit', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([unResultat()])
    demarrerApp()
    await userEvent.click(bouton('EN - Anglais'))
    await userEvent.click(bouton(en['accueil.historique']))
    await userEvent.click(screen.getByRole('button', { name: new RegExp(en['fin.titre.civils']) }))

    expect(
      within(carteDe(en['fin.joueurs'], 'Chloé')).getByText(en['fin.elimine']),
    ).toBeInTheDocument()
  })
})

describe('A11Y-007 : onglets du classement au clavier (motif ARIA « tabs »)', () => {
  const onglet = (nom: string) => screen.getByRole('tab', { name: nom })

  // bug:A11Y-007
  it('seul l’onglet actif est dans l’ordre de tabulation ; flèches, Origine et Fin changent d’onglet', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([unResultat()])
    demarrerApp()
    await userEvent.click(bouton('Classement'))
    await userEvent.click(onglet('Ce soir'))
    expect(onglet('Ce soir')).toHaveAttribute('tabindex', '0')
    expect(onglet('Depuis toujours')).toHaveAttribute('tabindex', '-1')

    await userEvent.keyboard('{ArrowRight}')
    expect(onglet('Depuis toujours')).toHaveFocus()
    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')
    expect(onglet('Depuis toujours')).toHaveAttribute('tabindex', '0')
    expect(onglet('Ce soir')).toHaveAttribute('tabindex', '-1')

    await userEvent.keyboard('{ArrowRight}')
    expect(onglet('Ce soir')).toHaveFocus()
    expect(onglet('Ce soir')).toHaveAttribute('aria-selected', 'true')

    await userEvent.keyboard('{ArrowLeft}')
    expect(onglet('Depuis toujours')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(onglet('Ce soir')).toHaveFocus()
    expect(onglet('Ce soir')).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{End}')
    expect(onglet('Depuis toujours')).toHaveFocus()
    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')

    // Autre touche (flèche verticale) : aucun changement d'onglet.
    await userEvent.keyboard('{ArrowDown}')
    expect(onglet('Depuis toujours')).toHaveFocus()
    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')
  })
})

describe('A11Y-008 : tuiles du tour de parole, rôle spécial révélé lisible', () => {
  // bug:A11Y-008
  it('Justicier qui a tranché : sa tuile garde son nom et décrit le rôle révélé', () => {
    const partie = partieAuVote()
    ouvrirPartie({
      ...partie,
      cartes: partie.cartes.map((carte) =>
        carte.joueurId === 'j3' ? { ...carte, roleSpecial: 'justicier' as const } : carte,
      ),
      rolesSpeciaux: ['justicier'],
      justicierRevele: true,
      etat: { nom: 'discussion', premier: 0 },
    })

    const tuile = within(screen.getByRole('list', { name: 'Ordre de parole' })).getByRole(
      'button',
      { name: '3. Chloé' },
    )
    expect(tuile).toHaveAccessibleDescription('Justicier')
  })
})

describe('A11Y-009 : « Révéler son rôle » dit qui est désigné', () => {
  // bug:A11Y-009
  it('le bouton focalisé est décrit par la carte du joueur désigné', async () => {
    ouvrirPartie(partieAuVote())
    await designer('Bob')

    expect(bouton('Révéler son rôle')).toHaveFocus()
    expect(bouton('Révéler son rôle')).toHaveAccessibleDescription('Bob est désigné·e')
  })
})
