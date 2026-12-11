import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ResultatDePartie } from '../../historique'
import { deNom } from '../../i18n/elision'
import { demarrerApp, dependancesDeTest } from '../../test/demarrerApp'
import { unResultat, type JoueurDeTest } from '../../test/resultats'

// Horloge des tests : HORODATAGE (2026-12-02 10:15:30 UTC).
const AVANT_CE_SOIR = '2026-11-20T21:00:00.000Z'
const CE_SOIR = '2026-12-02T09:00:00.000Z'

let compteur = 0
const partie = (
  campGagnant: ResultatDePartie['campGagnant'],
  joueurs: JoueurDeTest[],
  { date = AVANT_CE_SOIR, gagnantMrWhite }: { date?: string; gagnantMrWhite?: string } = {},
) => unResultat({ id: `f${++compteur}`, date, campGagnant, joueurs, gagnantMrWhite })

const enregistrer = (...parties: ResultatDePartie[]) =>
  dependancesDeTest().dependancesPartie.historique.enregistrer(parties)

async function ouvrirFiche(nom: string) {
  const app = demarrerApp()
  await userEvent.click(screen.getByRole('button', { name: 'Classement' }))
  await userEvent.click(screen.getByRole('button', { name: `Fiche ${deNom(nom)}` }))
  return app
}

/** Statistiques de la fiche : [libellé, valeur] dans l'ordre d'affichage. */
const statistiques = (section = 'Statistiques') =>
  within(screen.getByRole('region', { name: section }))
    .getAllByRole('term')
    .map((terme) => [terme.textContent, terme.nextElementSibling?.textContent])

/** Les trois parties d'Alice du scénario de la spec (F-021). */
const partiesDAlice = () => [
  partie('infiltres', [
    ['Alice', 'undercover', null],
    ['Bruno', 'civil', 1],
    ['Chloé', 'civil', 2],
  ]),
  partie('infiltres', [
    ['Alice', 'civil', 1],
    ['Bruno', 'undercover', null],
    ['Chloé', 'civil', 2],
  ]),
  partie('civils', [
    ['Alice', 'civil', 2],
    ['Bruno', 'undercover', 1],
    ['Chloé', 'civil', null],
  ]),
]

describe('fiche joueur : statistiques et titres (F-021)', () => {
  // req: F-021.Req-1
  // req: F-023.Req-1
  it('s’ouvre en touchant une carte du classement : nom, statistiques depuis toujours, nombre de parties enregistrées', async () => {
    enregistrer(...partiesDAlice())
    await ouvrirFiche('Alice')

    expect(screen.getByRole('heading', { level: 1, name: 'Alice' })).toBeInTheDocument()
    expect(statistiques()).toEqual([
      ['Parties', '3'],
      ['Points', '12'],
      ['Victoires', '2 (67 %)'],
      ['Victoires en Civil', '1'],
      ['Victoires en infiltré', '1'],
      ['Rôles tenus', 'Civil : 2 · Undercover : 1 · Mr. White : 0'],
      ['Éliminé au 1er tour', '1'],
      ['Parties finies en vie', '1'],
      ['Devinettes réussies', '0'],
    ])
    expect(screen.getByText('Sur les 3 parties enregistrées sur cet appareil.')).toBeInTheDocument()
  })

  // req: F-023.Req-1
  it('« Retour » ramène au classement, sur l’onglet quitté', async () => {
    enregistrer(
      partie('civils', [['Alice', 'civil', null]], { date: CE_SOIR }),
      partie('civils', [['Bob', 'civil', null]]),
    )
    demarrerApp()
    await userEvent.click(screen.getByRole('button', { name: 'Classement' }))
    expect(screen.getByRole('tab', { name: 'Ce soir' })).toHaveAttribute('aria-selected', 'true')

    // Depuis le podium « Ce soir », puis depuis l'onglet « Depuis toujours ».
    await userEvent.click(screen.getByRole('button', { name: 'Fiche d’Alice' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Alice' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('tab', { name: 'Ce soir' })).toHaveAttribute('aria-selected', 'true')

    await userEvent.click(screen.getByRole('tab', { name: 'Depuis toujours' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fiche de Bob' }))
    // Statistiques depuis toujours, quel que soit l'onglet d'où la fiche est ouverte.
    expect(statistiques()[0]).toEqual(['Parties', '1'])
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('tab', { name: 'Depuis toujours' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  // req: F-021.Req-1
  it('rôles spéciaux tenus : seulement ceux tenus au moins une fois', async () => {
    const [premiere, seconde] = partiesDAlice()
    const avecRole = (resultat: ResultatDePartie, role: 'vengeur' | 'fantome') => ({
      ...resultat,
      joueurs: resultat.joueurs.map((j) => (j.nom === 'Alice' ? { ...j, roleSpecial: role } : j)),
    })
    enregistrer(avecRole(premiere, 'vengeur'), avecRole(seconde, 'fantome'))
    await ouvrirFiche('Alice')

    expect(statistiques().at(-1)).toEqual(['Rôles spéciaux tenus', 'Fantôme : 1 · Vengeur : 1'])
  })

  // req: F-021.Req-2
  it('titres du joueur avec leur raison ; aucun titre : pas de section', async () => {
    const victoireInfiltre = (nom: string) =>
      partie('infiltres', [
        [nom, 'undercover', null],
        ['Damien', 'civil', 2],
      ])
    enregistrer(
      ...Array.from({ length: 4 }, () => victoireInfiltre('Alice')),
      ...Array.from({ length: 3 }, () => victoireInfiltre('Bob')),
    )
    const app = await ouvrirFiche('Alice')

    const section = screen.getByRole('region', { name: 'Titres' })
    expect(
      within(section)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'Maître de l’infiltration : 4 victoires en infiltré',
      'Increvable : 4 parties finies en vie',
    ])

    app.unmount()
    await ouvrirFiche('Damien')
    expect(screen.queryByRole('region', { name: 'Titres' })).not.toBeInTheDocument()
  })

  // req: F-021.Req-1
  it('historique plein (200 parties) : les plus anciennes ne sont plus comptées', async () => {
    enregistrer(
      ...Array.from({ length: 200 }, () =>
        partie('civils', [
          ['Alice', 'civil', null],
          ['Bruno', 'undercover', 1],
        ]),
      ),
    )
    await ouvrirFiche('Alice')

    expect(
      screen.getByText(
        'Sur les 200 parties enregistrées sur cet appareil. Les plus anciennes ne sont plus comptées.',
      ),
    ).toBeInTheDocument()
  })

  // req: F-021.Req-3
  it('changement de langue fiche ouverte : fiche conservée, textes traduits et accordés', async () => {
    const victoireInfiltre = () =>
      partie('infiltres', [
        ['Alice', 'undercover', null],
        ['Bob', 'civil', 2],
      ])
    enregistrer(victoireInfiltre(), victoireInfiltre())
    await ouvrirFiche('Alice')

    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Alice' })).toBeInTheDocument()
    expect(statistiques('Statistics')[2]).toEqual(['Wins', '2 (100%)'])
    expect(
      within(screen.getByRole('region', { name: 'Titles' }))
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Master of disguise: 2 wins as an infiltrator'])
    expect(screen.getByText('Based on the 2 games saved on this device.')).toBeInTheDocument()
  })

  // req: F-021.Req-3
  it('nombres accordés au singulier : « 1 partie », « 1 devinette réussie »', async () => {
    enregistrer(
      partie(
        'mrWhite',
        [
          ['Chloé', 'mrWhite', 1],
          ['Bob', 'civil', null],
        ],
        { gagnantMrWhite: 'Chloé' },
      ),
    )
    await ouvrirFiche('Chloé')

    expect(
      within(screen.getByRole('region', { name: 'Titres' }))
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Devin : 1 devinette réussie'])
    expect(screen.getByText('Sur 1 partie enregistrée sur cet appareil.')).toBeInTheDocument()
  })
})
