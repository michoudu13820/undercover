import { describe, expect, it } from 'vitest'
import { unResultat, type JoueurDeTest } from '../../test/resultats'
import { renommerDansLaListe, renommerJoueur } from './renommage'

let compteur = 0
const partie = (joueurs: JoueurDeTest[], date = '2026-12-01T12:00:00.000Z') =>
  unResultat({ id: `r${++compteur}`, date, joueurs })

const noms = (historique: readonly { joueurs: readonly { nom: string }[] }[]) =>
  historique.map((resultat) => resultat.joueurs.map((joueur) => joueur.nom))

describe('renommerJoueur', () => {
  // req: F-023.Req-2
  it('renomme le joueur dans toutes ses parties, sans toucher aux autres ni aux identifiants', () => {
    const historique = [
      partie([
        ['Lea', 'civil', null],
        ['Bruno', 'undercover', 1],
      ]),
      partie([
        ['Bruno', 'civil', null],
        ['Chloé', 'undercover', 1],
      ]),
      partie([
        ['LÉA', 'civil', null],
        ['Chloé', 'undercover', 1],
      ]),
    ]

    const issue = renommerJoueur(historique, 'lea', 'Léa B.')

    expect(issue).toMatchObject({ ok: true, modifiees: 2 })
    if (!issue.ok) return
    expect(noms(issue.historique)).toEqual([
      ['Léa B.', 'Bruno'],
      ['Bruno', 'Chloé'],
      ['Léa B.', 'Chloé'],
    ])
    // Identifiants de parties et de joueurs, rôles, éliminations : intacts.
    expect(issue.historique.map((r) => ({ ...r, joueurs: r.joueurs.map(({ id }) => id) }))).toEqual(
      historique.map((r) => ({ ...r, joueurs: r.joueurs.map(({ id }) => id) })),
    )
    expect(issue.historique[1]).toBe(historique[1])
    expect(noms(historique)[0]).toEqual(['Lea', 'Bruno'])
  })

  // req: F-023.Req-2
  it('correction de casse (même clé) : seules les parties dont le texte change comptent', () => {
    const historique = [partie([['max', 'civil', null]]), partie([['Max', 'civil', null]])]

    const issue = renommerJoueur(historique, 'max', 'Max')

    expect(issue).toMatchObject({ ok: true, modifiees: 1 })
    if (issue.ok) expect(noms(issue.historique)).toEqual([['Max'], ['Max']])
  })

  // req: F-023.Req-2
  it('nom identique partout : rien à modifier, historique rendu tel quel', () => {
    const historique = [partie([['Max', 'civil', null]])]

    expect(renommerJoueur(historique, 'max', 'Max')).toEqual({
      ok: true,
      historique,
      modifiees: 0,
    })
  })

  // req: F-023.Req-3
  it('fusion (nom de la cible) : la source prend le nom de la cible, la cible garde ses parties', () => {
    const historique = [
      partie([['Max', 'civil', null]]),
      partie([['Maxime', 'civil', null]]),
      partie([['max', 'civil', null]]),
    ]

    const issue = renommerJoueur(historique, 'max', 'Maxime')

    expect(issue).toMatchObject({ ok: true, modifiees: 2 })
    if (issue.ok) expect(noms(issue.historique)).toEqual([['Maxime'], ['Maxime'], ['Maxime']])
  })

  // req: F-023.Req-3
  it('refuse la fusion de deux joueurs d’une même partie, avec la date de la première', () => {
    const historique = [
      partie([['Max', 'civil', null]], '2026-12-01T12:00:00.000Z'),
      partie(
        [
          ['Max', 'civil', null],
          ['Maxime', 'undercover', 1],
        ],
        '2026-12-08T12:00:00.000Z',
      ),
      partie(
        [
          ['Maxime', 'civil', null],
          ['max', 'undercover', 1],
        ],
        '2026-12-09T12:00:00.000Z',
      ),
    ]

    expect(renommerJoueur(historique, 'max', 'maxime')).toEqual({
      ok: false,
      raison: 'memePartie',
      date: '2026-12-08T12:00:00.000Z',
    })
  })

  // req: F-023.Req-2
  it('200 parties : toutes réécrites', () => {
    const historique = Array.from({ length: 200 }, () =>
      partie([
        ['Max', 'civil', null],
        ['Bruno', 'undercover', 1],
      ]),
    )

    const issue = renommerJoueur(historique, 'max', 'Maxime')

    expect(issue).toMatchObject({ ok: true, modifiees: 200 })
  })
})

describe('renommerDansLaListe', () => {
  // req: F-023.Req-2
  it('renomme le joueur dans la liste mémorisée, ordre gardé', () => {
    expect(renommerDansLaListe(['Bruno', 'lea', 'Chloé'], 'lea', 'Léa B.')).toEqual([
      'Bruno',
      'Léa B.',
      'Chloé',
    ])
  })

  // req: F-023.Req-3
  it('source et cible présentes : la source est retirée, la cible prend le nom gardé à sa place', () => {
    expect(renommerDansLaListe(['Max', 'Bruno', 'maxime', 'Chloé'], 'max', 'Maxime')).toEqual([
      'Bruno',
      'Maxime',
      'Chloé',
    ])
  })

  // req: F-023.Req-2
  it('joueur absent de la liste : liste inchangée', () => {
    const liste = ['Bruno', 'Chloé']

    expect(renommerDansLaListe(liste, 'max', 'Maxime')).toBe(liste)
  })
})
