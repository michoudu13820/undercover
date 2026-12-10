import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Role } from './joueur'
import type { Partie } from './partie'
import { placerRolesSpeciaux, rolesSpeciauxDe, rolesSpeciauxReveles } from './roleSpecial'

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })
const cartesDe = (roles: Role[]): Carte[] => roles.map((role) => ({ role, joueurId: null }))
const speciaux = (cartes: readonly Carte[]) => cartes.map((carte) => carte.roleSpecial ?? null)

describe('placement des rôles spéciaux', () => {
  // req: F-007.Req-2
  it('aucun rôle retenu : les cartes sont rendues sans rôle spécial', () => {
    const cartes = cartesDe(['civil', 'civil', 'undercover'])
    expect(placerRolesSpeciaux(cartes, [], fixe(0))).toEqual(cartes)
  })

  // req: F-007.Req-1
  // req: F-007.Req-2
  it('pose un exemplaire de chaque rôle retenu, sur des cartes différentes', () => {
    for (const valeur of [0, 0.3, 0.6, 0.99]) {
      const cartes = placerRolesSpeciaux(
        cartesDe(['civil', 'civil', 'civil', 'undercover', 'mrWhite']),
        ['fantome', 'justicier'],
        fixe(valeur),
      )
      const poses = speciaux(cartes).filter((r) => r !== null)
      expect(poses.sort()).toEqual(['fantome', 'justicier'])
    }
  })

  // req: F-007.Req-2
  it('3 joueurs, 3 rôles : chaque carte porte un rôle spécial différent', () => {
    const cartes = placerRolesSpeciaux(
      cartesDe(['civil', 'civil', 'undercover']),
      ['fantome', 'vengeur', 'justicier'],
      fixe(0.99),
    )
    expect(new Set(speciaux(cartes))).toEqual(new Set(['fantome', 'vengeur', 'justicier']))
  })

  // req: F-007.Req-2
  it('le Vengeur n’est jamais posé sur une carte Mr. White, quel que soit l’aléatoire', () => {
    for (let k = 0; k < 20; k++) {
      const cartes = placerRolesSpeciaux(
        cartesDe(['mrWhite', 'civil', 'civil', 'undercover', 'mrWhite']),
        ['vengeur', 'fantome', 'justicier'],
        fixe(k / 20),
      )
      const vengeur = cartes.find((carte) => carte.roleSpecial === 'vengeur')
      expect(vengeur?.role).not.toBe('mrWhite')
    }
  })
})

/** Partie à 3 joueurs : j1 Civil Justicier, j2 Civil Fantôme, j3 Undercover sans rôle spécial. */
function partie(changements: Partial<Partie> = {}): Partie {
  return {
    id: 'p1',
    joueurs: [
      { id: 'j1', nom: 'Alice', elimine: false },
      { id: 'j2', nom: 'Bruno', elimine: false },
      { id: 'j3', nom: 'Chloé', elimine: false },
    ],
    cartes: [
      { role: 'civil', joueurId: 'j1', roleSpecial: 'justicier' },
      { role: 'civil', joueurId: 'j2', roleSpecial: 'fantome' },
      { role: 'undercover', joueurId: 'j3' },
    ],
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'vote', tirage: null },
    tour: 1,
    eliminations: [],
    rolesSpeciaux: ['justicier', 'fantome'],
    ...changements,
  }
}

describe('rôle spécial d’un joueur et révélation', () => {
  // req: F-007.Req-3
  it('le rôle spécial d’un joueur est celui de sa carte, null sans rôle spécial', () => {
    expect(rolesSpeciauxDe(partie(), 'j2')).toEqual(['fantome'])
    expect(rolesSpeciauxDe(partie(), 'j3')).toEqual([])
  })

  // req: F-007.Req-4
  it('un rôle spécial reste secret tant que le joueur est en vie et non révélé', () => {
    expect(rolesSpeciauxReveles(partie(), 'j1')).toEqual([])
    expect(rolesSpeciauxReveles(partie(), 'j2')).toEqual([])
  })

  // req: F-007.Req-4
  it('révélé à l’élimination de son porteur', () => {
    const p = partie({
      joueurs: partie().joueurs.map((j) => (j.id === 'j2' ? { ...j, elimine: true } : j)),
    })
    expect(rolesSpeciauxReveles(p, 'j2')).toEqual(['fantome'])
  })

  // req: F-007.Req-4
  it('le Justicier qui a tranché reste révélé', () => {
    expect(rolesSpeciauxReveles(partie({ justicierRevele: true }), 'j1')).toEqual(['justicier'])
  })
})
