import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'
import type { ResultatDePartie } from '../../historique'
import { unResultat, type JoueurDeTest } from '../../test/resultats'

// Horloge des tests : HORODATAGE (2026-12-02 10:15:30 UTC).
const AVANT_CE_SOIR = '2026-11-20T21:00:00.000Z'
const CE_SOIR = '2026-12-02T09:00:00.000Z'

describe('écran classement', () => {
  // req: F-004.Req-1
  it('s’ouvre depuis l’accueil : rang, nom, points, parties et victoires ; « Retour » ramène à l’accueil', async () => {
    dependancesDeTest().dependancesPartie.historique.enregistrer([
      unResultat({ id: 'p1', date: AVANT_CE_SOIR, campGagnant: 'civils' }),
      unResultat({
        id: 'p2',
        date: AVANT_CE_SOIR,
        campGagnant: 'infiltres',
        joueurs: [
          ['Alice', 'civil', null],
          ['Bruno', 'civil', 1],
          ['Chloé', 'undercover', null],
        ],
      }),
    ])
    demarrerApp()

    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Classement' })).toBeInTheDocument()
    const lignes = within(
      screen.getByRole('list', { name: 'Classement des joueurs' }),
    ).getAllByRole('listitem')
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([
      '1Chloé10 pts2 parties · 1 victoire',
      '2Alice2 pts2 parties · 1 victoire',
      '2Bruno2 pts2 parties · 1 victoire',
    ])

    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-004.Req-1
  it('historique vide : message d’état vide', async () => {
    demarrerApp()

    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))

    expect(
      screen.getByText('Le classement apparaîtra après la première partie enregistrée.'),
    ).toBeInTheDocument()
  })
})

let compteur = 0
/** Partie de la soirée en cours (par défaut) ; ids uniques. */
const partie = (
  campGagnant: ResultatDePartie['campGagnant'],
  joueurs: JoueurDeTest[],
  { date = CE_SOIR, gagnantMrWhite }: { date?: string; gagnantMrWhite?: string } = {},
) => unResultat({ id: `s${++compteur}`, date, campGagnant, joueurs, gagnantMrWhite })

const enregistrer = (...parties: ResultatDePartie[]) =>
  dependancesDeTest().dependancesPartie.historique.enregistrer(parties)

async function ouvrirClassement() {
  const app = demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Classement' }))
  return app
}

const onglet = (nom: string) => screen.getByRole('tab', { name: nom })
/** Marches du podium : rang en texte, puis les noms de la marche. */
const marches = () =>
  within(screen.getByRole('list', { name: 'Podium du soir' }))
    .getAllByTestId('marche')
    .map((marche) => ({
      rang: within(marche).getByTestId('rang-marche').textContent,
      noms: within(marche)
        .getAllByTestId('nom-podium')
        .map((nom) => nom.textContent),
    }))
const faits = (titre = 'Faits marquants') =>
  within(screen.getByRole('region', { name: titre }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)

describe('bilan de soirée : onglets « Ce soir » / « Depuis toujours »', () => {
  // req: F-020.Req-5
  // req: F-020.Req-1
  it('soirée en cours : s’ouvre sur « Ce soir », onglets annoncés, seules les parties du soir comptées', async () => {
    enregistrer(
      partie(
        'civils',
        [
          ['Alice', 'civil', null],
          ['Bob', 'civil', null],
          ['Damien', 'undercover', 1],
        ],
        { date: AVANT_CE_SOIR },
      ),
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bob', 'undercover', 1],
        ['Chloé', 'civil', null],
      ]),
    )
    await ouvrirClassement()

    expect(screen.getByRole('tablist', { name: 'Période du classement' })).toBeInTheDocument()
    expect(onglet('Ce soir')).toHaveAttribute('aria-selected', 'true')
    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'false')
    const panneau = screen.getByRole('tabpanel', { name: 'Ce soir' })
    expect(marches()).toEqual([
      { rang: '1er', noms: ['Alice', 'Chloé'] },
      { rang: '3e', noms: ['Bob'] },
    ])
    expect(within(panneau).queryByText('Damien')).not.toBeInTheDocument()
    expect(within(panneau).getAllByText('2 pts')).toHaveLength(2)

    await userEvent.click(onglet('Depuis toujours'))

    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')
    const lignes = within(
      screen.getByRole('list', { name: 'Classement des joueurs' }),
    ).getAllByRole('listitem')
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([
      '1Alice4 pts2 parties · 2 victoires',
      '2Bob2 pts2 parties · 1 victoire',
      '2Chloé2 pts1 partie · 1 victoire',
      '4Damien0 pts1 partie · 0 victoire',
    ])
    expect(screen.queryByRole('list', { name: 'Podium du soir' })).not.toBeInTheDocument()
  })

  // req: F-020.Req-5
  it('pas de soirée en cours : s’ouvre sur « Depuis toujours » ; « Ce soir » explique et renvoie à l’autre onglet', async () => {
    enregistrer(
      partie(
        'civils',
        [
          ['Alice', 'civil', null],
          ['Bob', 'civil', null],
          ['Chloé', 'undercover', 1],
        ],
        { date: '2026-12-02T04:15:29.000Z' },
      ),
    )
    await ouvrirClassement()

    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')

    await userEvent.click(onglet('Ce soir'))
    expect(
      screen.getByText('Pas de soirée en cours : aucune partie dans les 6 dernières heures.'),
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Voir le classement depuis toujours' }),
    )
    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('list', { name: 'Classement des joueurs' })).toBeInTheDocument()
  })

  // req: F-020.Req-5
  it('historique vide : « Depuis toujours » avec le message de F-004 ; « Ce soir » sans soirée', async () => {
    await ouvrirClassement()

    expect(onglet('Depuis toujours')).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByText('Le classement apparaîtra après la première partie enregistrée.'),
    ).toBeInTheDocument()
    await userEvent.click(onglet('Ce soir'))
    expect(
      screen.getByText('Pas de soirée en cours : aucune partie dans les 6 dernières heures.'),
    ).toBeInTheDocument()
  })

  // req: F-020.Req-5
  it('le choix d’onglet n’est pas mémorisé : chaque ouverture applique la règle', async () => {
    enregistrer(
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bob', 'civil', null],
        ['Chloé', 'undercover', 1],
      ]),
    )
    await ouvrirClassement()
    await userEvent.click(onglet('Depuis toujours'))
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))

    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))

    expect(onglet('Ce soir')).toHaveAttribute('aria-selected', 'true')
  })

  // req: F-020.Req-3
  it('podium : rang écrit sur chaque marche, 4e joueur sous le podium une seule fois', async () => {
    enregistrer(
      partie('infiltres', [
        ['Alice', 'undercover', null],
        ['Bob', 'mrWhite', null],
        ['Chloé', 'civil', 1],
        ['Dan', 'civil', 2],
      ]),
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bob', 'civil', 1],
        ['Chloé', 'civil', null],
        ['Dan', 'undercover', 1],
      ]),
    )
    await ouvrirClassement()

    // Alice 12, Bob 8, Chloé 2, Dan 0.
    expect(marches()).toEqual([
      { rang: '1er', noms: ['Alice'] },
      { rang: '2e', noms: ['Bob'] },
      { rang: '3e', noms: ['Chloé'] },
    ])
    const suite = within(screen.getByRole('list', { name: 'Suite du classement' })).getAllByRole(
      'listitem',
    )
    expect(suite.map((ligne) => ligne.textContent)).toEqual(['4Dan0 pts2 parties · 0 victoire'])
    expect(screen.getAllByText('Dan')).toHaveLength(1)
  })

  // req: F-020.Req-3
  // req: F-020.Req-2
  it('noms regroupés : un seul joueur sur la marche, orthographe la plus récente, avec ses points, parties et victoires', async () => {
    enregistrer(
      partie(
        'civils',
        [
          ['Zoé', 'civil', null],
          ['Bob', 'civil', null],
          ['Chloé', 'undercover', 1],
        ],
        { date: '2026-12-02T08:00:00.000Z' },
      ),
      partie('infiltres', [
        ['zoe', 'undercover', null],
        ['Bob', 'civil', 1],
        ['Chloé', 'civil', null],
      ]),
    )
    await ouvrirClassement()

    const premiere = within(screen.getByRole('list', { name: 'Podium du soir' })).getAllByTestId(
      'marche',
    )[0]
    expect(premiere).toHaveTextContent('1er')
    expect(premiere).toHaveTextContent('zoe12 pts2 parties · 2 victoires')
    expect(screen.queryByText('Zoé')).not.toBeInTheDocument()
  })

  // req: F-020.Req-4
  it('faits marquants : meilleur infiltré, plus longue série, Mr. White devin, accordés en nombre', async () => {
    enregistrer(
      partie('infiltres', [
        ['Alice', 'undercover', null],
        ['Bruno', 'civil', 1],
        ['Chloé', 'civil', null],
      ]),
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bruno', 'civil', null],
        ['Chloé', 'undercover', 1],
      ]),
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bruno', 'undercover', 1],
        ['Chloé', 'civil', null],
      ]),
      partie(
        'mrWhite',
        [
          ['Alice', 'civil', null],
          ['Bruno', 'civil', null],
          ['Chloé', 'mrWhite', 1],
        ],
        { gagnantMrWhite: 'Chloé' },
      ),
    )
    await ouvrirClassement()

    expect(faits()).toEqual([
      'Meilleur infiltré : Alice et Chloé, 1 victoire',
      'Plus longue série : Alice, 3 victoires d’affilée',
      'Mr. White devin : Chloé, 1 devinette réussie',
    ])
  })

  // req: F-020.Req-4
  it('faits marquants : nombres au pluriel, en FR et en EN', async () => {
    const joueurs: JoueurDeTest[] = [
      ['Amy', 'undercover', null],
      ['Bea', 'undercover', null],
      ['Cid', 'mrWhite', null],
      ['Dan', 'civil', 1],
    ]
    enregistrer(
      partie('infiltres', joueurs),
      partie('infiltres', joueurs),
      partie(
        'mrWhite',
        [
          ['Amy', 'civil', null],
          ['Bea', 'civil', null],
          ['Cid', 'mrWhite', 1],
        ],
        { gagnantMrWhite: 'Cid' },
      ),
      partie(
        'mrWhite',
        [
          ['Amy', 'civil', null],
          ['Bea', 'civil', null],
          ['Cid', 'mrWhite', 1],
        ],
        { gagnantMrWhite: 'Cid' },
      ),
    )
    await ouvrirClassement()

    expect(faits()).toEqual([
      'Meilleur infiltré : Cid, 4 victoires',
      'Plus longue série : Cid, 4 victoires d’affilée',
      'Mr. White devin : Cid, 2 devinettes réussies',
    ])

    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))
    expect(faits('Highlights')).toEqual([
      'Best infiltrator: Cid, 4 wins',
      'Longest streak: Cid, 4 wins in a row',
      'Mr. White mind reader: Cid, 2 correct guesses',
    ])
  })

  // req: F-020.Req-4
  it('aucun fait sans donnée : la section n’apparaît pas', async () => {
    enregistrer(
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bob', 'civil', null],
        ['Chloé', 'undercover', 1],
      ]),
    )
    await ouvrirClassement()

    expect(screen.queryByRole('region', { name: 'Faits marquants' })).not.toBeInTheDocument()
  })

  // req: F-020.Req-7
  it('en anglais : onglets « Tonight » / « All time », rang « 1st » ; la langue change sans perdre l’onglet', async () => {
    enregistrer(
      partie('infiltres', [
        ['Amy', 'undercover', null],
        ['Bea', 'undercover', null],
        ['Cid', 'mrWhite', null],
        ['Dan', 'civil', 1],
      ]),
    )
    await ouvrirClassement()
    await userEvent.click(onglet('Depuis toujours'))
    await userEvent.click(onglet('Ce soir'))

    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    expect(screen.getByRole('tab', { name: 'Tonight' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'All time' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Tonight’s podium' }))
        .getAllByTestId('rang-marche')
        .map((r) => r.textContent),
    ).toEqual(['1st', '3rd'])
    expect(faits('Highlights')).toEqual(['Best infiltrator: Amy, Bea and Cid, 1 win'])
  })
})
