import { describe, expect, it } from 'vitest'
import type { CampGagnant, ResultatDePartie, RoleJoueur } from '../../historique'
import { pointsDe } from './bareme'

/** Joueur i = `j<i+1>` ; `elimineAuTour` null = survivant. */
function resultat(
  campGagnant: CampGagnant,
  joueurs: [RoleJoueur, number | null][],
  gagnantMrWhiteId?: string,
): ResultatDePartie {
  return {
    id: 'p1',
    date: '2026-12-03T10:00:00.000Z',
    joueurs: joueurs.map(([role, elimineAuTour], i) => ({
      id: `j${i + 1}`,
      nom: `Joueur ${i + 1}`,
      role,
      elimineAuTour,
    })),
    paire: { motCivils: 'éléphant', motUndercover: 'mammouth' },
    campGagnant,
    eliminations: joueurs.flatMap(([, tour], i) => (tour ? [{ tour, joueurId: `j${i + 1}` }] : [])),
    ...(gagnantMrWhiteId ? { gagnantMrWhiteId } : {}),
  }
}

const pointsDeTous = (r: ResultatDePartie) => r.joueurs.map((joueur) => pointsDe(r, joueur.id))

describe('barème de points', () => {
  // req: F-001.Req-9
  it('victoire des Civils : 2 points à chaque Civil, éliminé ou non ; 0 aux infiltrés', () => {
    const r = resultat('civils', [
      ['civil', null],
      ['civil', 1],
      ['civil', null],
      ['undercover', 2],
      ['mrWhite', 1],
    ])

    expect(pointsDeTous(r)).toEqual([2, 2, 2, 0, 0])
  })

  // req: F-001.Req-9
  it('victoire des Infiltrés : 10 par Undercover en vie, 6 par Mr. White en vie, 0 aux éliminés et aux Civils', () => {
    const r = resultat('infiltres', [
      ['civil', null],
      ['civil', 1],
      ['civil', 2],
      ['undercover', null],
      ['mrWhite', null],
      ['undercover', 1],
      ['mrWhite', 3],
    ])

    expect(pointsDeTous(r)).toEqual([0, 0, 0, 10, 6, 0, 0])
  })

  // req: F-001.Req-9
  it('victoire des Infiltrés : un Undercover éliminé au tour 1 marque 0', () => {
    const r = resultat('infiltres', [
      ['civil', null],
      ['undercover', 1],
      ['undercover', null],
      ['civil', 2],
    ])

    expect(pointsDe(r, 'j2')).toBe(0)
    expect(pointsDe(r, 'j3')).toBe(10)
  })

  // req: F-001.Req-9
  it('victoire de Mr. White : 6 points au seul Mr. White qui a deviné, personne d’autre n’en gagne', () => {
    const r = resultat(
      'mrWhite',
      [
        ['civil', null],
        ['mrWhite', 1],
        ['civil', null],
        ['undercover', null],
        ['mrWhite', null],
      ],
      'j2',
    )

    expect(pointsDeTous(r)).toEqual([0, 6, 0, 0, 0])
  })

  // req: F-001.Req-9
  it('un joueur absent du résultat a 0 point', () => {
    expect(pointsDe(resultat('civils', [['civil', null]]), 'inconnu')).toBe(0)
  })
})
