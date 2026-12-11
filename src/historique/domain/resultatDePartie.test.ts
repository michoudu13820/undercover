import { describe, expect, it } from 'vitest'
import {
  MAX_PARTIES_HISTORIQUE,
  ajouterAHistorique,
  estHistorique,
  type ResultatDePartie,
} from './resultatDePartie'

const resultat = (id: string, extra: Partial<ResultatDePartie> = {}): ResultatDePartie => ({
  id,
  date: '2026-12-03T10:00:00.000Z',
  joueurs: [
    { id: 'j1', nom: 'Alice', role: 'civil', elimineAuTour: null },
    { id: 'j2', nom: 'Bruno', role: 'mrWhite', elimineAuTour: 1 },
  ],
  paire: { motCivils: 'éléphant', motUndercover: 'mammouth' },
  campGagnant: 'mrWhite',
  eliminations: [{ tour: 1, joueurId: 'j2' }],
  gagnantMrWhiteId: 'j2',
  ...extra,
})

describe('historique des résultats', () => {
  // req: F-001.Req-10
  it('ajoute le résultat après les plus anciens', () => {
    expect(ajouterAHistorique([resultat('p1')], resultat('p2')).map((r) => r.id)).toEqual([
      'p1',
      'p2',
    ])
  })

  // req: F-001.Req-10
  it('garde les 200 parties les plus récentes : à la 201e, la plus ancienne disparaît', () => {
    const plein = Array.from({ length: MAX_PARTIES_HISTORIQUE }, (_, i) => resultat(`p${i}`))

    const apres = ajouterAHistorique(plein, resultat('nouvelle'))

    expect(MAX_PARTIES_HISTORIQUE).toBe(200)
    expect(apres).toHaveLength(200)
    expect(apres[0].id).toBe('p1')
    expect(apres.at(-1)?.id).toBe('nouvelle')
  })

  // req: F-001.Req-10
  it('n’ajoute pas deux fois le résultat d’une même partie (nouvelle tentative, reprise)', () => {
    const historique = [resultat('p1')]

    expect(ajouterAHistorique(historique, resultat('p1'))).toBe(historique)
  })

  // req: F-001.Req-10
  // req: F-001.Req-11
  it('reconnaît un historique conforme, avec ou sans Mr. White gagnant', () => {
    const sansMrWhite = resultat('p2', { campGagnant: 'civils', gagnantMrWhiteId: undefined })
    delete sansMrWhite.gagnantMrWhiteId

    expect(estHistorique([])).toBe(true)
    expect(estHistorique([resultat('p1'), sansMrWhite])).toBe(true)
  })

  // req: F-001.Req-11
  it.each([
    ['pas une liste', {}],
    ['date absente', [resultat('p1', { date: undefined as unknown as string })]],
    [
      'rôle inconnu',
      [
        resultat('p1', {
          joueurs: [{ id: 'j1', nom: 'A', role: 'roi' as never, elimineAuTour: null }],
        }),
      ],
    ],
    [
      'tour d’élimination invalide',
      [resultat('p1', { joueurs: [{ id: 'j1', nom: 'A', role: 'civil', elimineAuTour: 0 }] })],
    ],
    ['camp inconnu', [resultat('p1', { campGagnant: 'personne' as never })]],
    ['mot absent', [resultat('p1', { paire: { motCivils: 'a' } as never })]],
    ['élimination invalide', [resultat('p1', { eliminations: [{ tour: 1 }] as never })]],
    ['Mr. White gagnant sans id', [resultat('p1', { gagnantMrWhiteId: undefined })]],
  ])('refuse un historique non conforme (%s)', (_cas, valeur) => {
    expect(estHistorique(valeur)).toBe(false)
  })
})

describe('rôles spéciaux dans le résultat stocké (F-007)', () => {
  // req: F-007.Req-9
  it('reconnaît un résultat avec rôles spéciaux et éliminations du Vengeur', () => {
    const avecRoles = resultat('p1', {
      joueurs: [
        { id: 'j1', nom: 'A', role: 'civil', elimineAuTour: 1, roleSpecial: 'vengeur' },
        { id: 'j2', nom: 'B', role: 'undercover', elimineAuTour: 1, roleSpecial: 'fantome' },
        { id: 'j3', nom: 'C', role: 'civil', elimineAuTour: null, roleSpecial: 'justicier' },
      ],
      eliminations: [
        { tour: 1, joueurId: 'j1' },
        { tour: 1, joueurId: 'j2', parVengeur: true },
      ],
    })

    expect(estHistorique([avecRoles])).toBe(true)
  })

  // req: F-012
  it('reconnaît un résultat avec rôles cumulés et l’option de cumul', () => {
    const cumule = resultat('p1', {
      joueurs: [
        {
          id: 'j1',
          nom: 'A',
          role: 'civil',
          elimineAuTour: null,
          roleSpecial: 'vengeur',
          autresRolesSpeciaux: ['fantome', 'cupidon'],
        },
      ],
      cumulRolesSpeciaux: true,
    })

    expect(estHistorique([cumule])).toBe(true)
  })

  // req: F-011
  it('reconnaît un résultat avec Cupidon et un lié emporté par le destin', () => {
    const avecCupidon = resultat('p1', {
      joueurs: [
        { id: 'j1', nom: 'A', role: 'civil', elimineAuTour: 1, roleSpecial: 'cupidon' },
        { id: 'j2', nom: 'B', role: 'mrWhite', elimineAuTour: 1, roleSpecial: 'cupidon' },
      ],
      eliminations: [
        { tour: 1, joueurId: 'j1' },
        { tour: 1, joueurId: 'j2', parDestin: true },
      ],
    })

    expect(estHistorique([avecCupidon])).toBe(true)
  })

  // req: F-007.Req-9
  it.each([
    [
      'rôle spécial inconnu',
      resultat('p1', {
        joueurs: [
          {
            id: 'j1',
            nom: 'A',
            role: 'civil',
            elimineAuTour: null,
            roleSpecial: 'sorcier' as never,
          },
        ],
      }),
    ],
    [
      'marque du Vengeur invalide',
      resultat('p1', { eliminations: [{ tour: 1, joueurId: 'j1', parVengeur: 'oui' as never }] }),
    ],
    [
      'rôle cumulé inconnu',
      resultat('p1', {
        joueurs: [
          {
            id: 'j1',
            nom: 'A',
            role: 'civil',
            elimineAuTour: null,
            roleSpecial: 'vengeur',
            autresRolesSpeciaux: ['sorcier'] as never,
          },
        ],
      }),
    ],
    ['option de cumul invalide', resultat('p1', { cumulRolesSpeciaux: 'oui' as never })],
    [
      'marque du destin invalide',
      resultat('p1', { eliminations: [{ tour: 1, joueurId: 'j1', parDestin: 1 as never }] }),
    ],
  ])('refuse un résultat non conforme (%s)', (_cas, valeur) => {
    expect(estHistorique([valeur])).toBe(false)
  })
})
