import { describe, expect, it } from 'vitest'
import type { Role } from './joueur'
import type { PartieTerminee } from './partie'
import { pourRejouer, resultatDe } from './resultat'

const DATE = '2026-12-03T10:00:00.000Z'

/** Joueur i = carte i ; `elimines` : [joueurId, tour]. */
function partie(
  roles: Role[],
  etat: PartieTerminee['etat'],
  elimines: [string, number][] = [],
): PartieTerminee {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
  return {
    id: 'p-42',
    joueurs: roles.map((_, i) => ({
      id: `j${i + 1}`,
      nom: noms[i],
      elimine: elimines.some(([id]) => id === `j${i + 1}`),
    })),
    cartes: roles.map((role, i) => ({ role, joueurId: `j${i + 1}` })),
    paire: { motCivils: 'éléphant', motUndercover: 'mammouth' },
    etat,
    tour: 2,
    eliminations: elimines.map(([joueurId, tour]) => ({ tour, joueurId })),
  }
}

const CINQ: Role[] = ['civil', 'civil', 'civil', 'undercover', 'mrWhite']

describe('résultat d’une partie terminée', () => {
  // req: F-001.Req-10
  it('contient la date, les joueurs (rôle, tour d’élimination ou survivant), la paire, le camp gagnant et les éliminations, sans points', () => {
    const terminee = partie(CINQ, { nom: 'terminee', vainqueur: 'civils' }, [
      ['j5', 1],
      ['j4', 2],
    ])

    const resultat = resultatDe(terminee, DATE)

    expect(resultat).toEqual({
      id: 'p-42',
      date: DATE,
      joueurs: [
        { id: 'j1', nom: 'Alice', role: 'civil', elimineAuTour: null },
        { id: 'j2', nom: 'Bruno', role: 'civil', elimineAuTour: null },
        { id: 'j3', nom: 'Chloé', role: 'civil', elimineAuTour: null },
        { id: 'j4', nom: 'David', role: 'undercover', elimineAuTour: 2 },
        { id: 'j5', nom: 'Emma', role: 'mrWhite', elimineAuTour: 1 },
      ],
      paire: { motCivils: 'éléphant', motUndercover: 'mammouth' },
      campGagnant: 'civils',
      eliminations: [
        { tour: 1, joueurId: 'j5' },
        { tour: 2, joueurId: 'j4' },
      ],
    })
    expect(JSON.stringify(resultat)).not.toMatch(/point/i)
  })

  // req: F-001.Req-10
  it('porte le Mr. White gagnant seulement en cas de victoire de Mr. White', () => {
    const mrWhite = partie(CINQ, { nom: 'terminee', vainqueur: 'mrWhite', gagnantId: 'j5' }, [
      ['j5', 1],
    ])
    const infiltres = partie(CINQ, { nom: 'terminee', vainqueur: 'infiltres' }, [
      ['j1', 1],
      ['j2', 2],
    ])

    expect(resultatDe(mrWhite, DATE)).toMatchObject({
      campGagnant: 'mrWhite',
      gagnantMrWhiteId: 'j5',
    })
    expect(resultatDe(infiltres, DATE)).not.toHaveProperty('gagnantMrWhiteId')
  })
})

describe('rejouer une partie terminée', () => {
  // req: F-001.Req-8
  it('reprend les mêmes joueurs, dans le même ordre, et la même répartition des rôles', () => {
    const terminee = partie(
      ['undercover', 'civil', 'mrWhite', 'civil', 'undercover'],
      { nom: 'terminee', vainqueur: 'infiltres' },
      [['j2', 1]],
    )

    expect(pourRejouer(resultatDe(terminee, DATE))).toEqual({
      noms: ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'],
      configuration: { undercover: 2, mrWhite: 1 },
      rolesSpeciaux: [],
      cumul: false,
    })
  })
})

describe('rôles spéciaux dans le résultat', () => {
  const avecRoles = (): PartieTerminee => {
    const base = partie(CINQ, { nom: 'terminee', vainqueur: 'civils' }, [
      ['j1', 1],
      ['j4', 1],
    ])
    return {
      ...base,
      cartes: base.cartes.map((carte, i) =>
        i === 0
          ? { ...carte, roleSpecial: 'vengeur' }
          : i === 2
            ? { ...carte, roleSpecial: 'fantome' }
            : carte,
      ),
      eliminations: [
        { tour: 1, joueurId: 'j1' },
        { tour: 1, joueurId: 'j4', parVengeur: true },
      ],
      rolesSpeciaux: ['fantome', 'vengeur'],
    }
  }

  // req: F-007.Req-9
  it('garde le rôle spécial de chaque joueur qui en avait un et les éliminations du Vengeur', () => {
    const resultat = resultatDe(avecRoles(), DATE)

    expect(resultat.joueurs[0]).toEqual({
      id: 'j1',
      nom: 'Alice',
      role: 'civil',
      elimineAuTour: 1,
      roleSpecial: 'vengeur',
    })
    expect(resultat.joueurs[1]).not.toHaveProperty('roleSpecial')
    expect(resultat.joueurs[2]).toMatchObject({ roleSpecial: 'fantome' })
    expect(resultat.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j4', parVengeur: true },
    ])
  })

  // req: F-011
  it('garde Cupidon et l’élimination par le destin ; « Rejouer » reprend Cupidon', () => {
    const base = avecRoles()
    const avecCupidon: PartieTerminee = {
      ...base,
      cartes: base.cartes.map((carte, i) =>
        i === 0 || i === 3 ? { ...carte, roleSpecial: 'cupidon' } : carte,
      ),
      eliminations: [
        { tour: 1, joueurId: 'j1' },
        { tour: 1, joueurId: 'j4', parDestin: true },
      ],
      rolesSpeciaux: ['cupidon'],
    }
    const resultat = resultatDe(avecCupidon, DATE)

    expect(resultat.joueurs[0]).toMatchObject({ roleSpecial: 'cupidon' })
    expect(resultat.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j4', parDestin: true },
    ])
    // Le Fantôme de `avecRoles` (3e carte) reste en jeu.
    expect(pourRejouer(resultat).rolesSpeciaux).toEqual(['fantome', 'cupidon'])
  })

  // req: F-012
  it('cumul : publie tous les rôles d’un joueur et l’option ; « Rejouer » les reprend', () => {
    const base = avecRoles()
    const cumulee: PartieTerminee = {
      ...base,
      cartes: base.cartes.map((carte, i) =>
        i === 0 ? { ...carte, autresRolesSpeciaux: ['justicier', 'cupidon'] } : carte,
      ),
      rolesSpeciaux: ['fantome', 'vengeur', 'justicier', 'cupidon'],
      cumulRolesSpeciaux: true,
    }
    const resultat = resultatDe(cumulee, DATE)

    expect(resultat.joueurs[0]).toMatchObject({
      roleSpecial: 'vengeur',
      autresRolesSpeciaux: ['justicier', 'cupidon'],
    })
    expect(resultat.cumulRolesSpeciaux).toBe(true)
    expect(pourRejouer(resultat)).toMatchObject({
      rolesSpeciaux: ['fantome', 'vengeur', 'justicier', 'cupidon'],
      cumul: true,
    })
    expect(resultatDe(base, DATE)).not.toHaveProperty('cumulRolesSpeciaux')
    expect(pourRejouer(resultatDe(base, DATE)).cumul).toBe(false)
  })

  // req: F-007.Req-9
  it('« Rejouer » reprend les rôles spéciaux retenus, dans l’ordre des rôles', () => {
    expect(pourRejouer(resultatDe(avecRoles(), DATE)).rolesSpeciaux).toEqual(['fantome', 'vengeur'])
  })
})
