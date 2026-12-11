import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Role } from './joueur'
import { transition, type ActionPartie, type Partie } from './partie'
import {
  lieDe,
  placerRolesSpeciaux,
  rolesSpeciauxDe,
  rolesSpeciauxReveles,
  type RoleSpecial,
} from './roleSpecial'

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })
/** Aléatoire qui échoue s'il est consulté : prouve qu'aucun tirage n'a lieu. */
const interdit: Aleatoire = {
  suivant: () => {
    throw new Error('aléatoire consulté')
  },
}
const cartesDe = (roles: Role[]): Carte[] => roles.map((role) => ({ role, joueurId: null }))
const rolesDeCarte = (carte: Carte) => [
  ...(carte.roleSpecial ? [carte.roleSpecial] : []),
  ...(carte.autresRolesSpeciaux ?? []),
]
const TOUS: RoleSpecial[] = ['fantome', 'vengeur', 'justicier', 'cupidon']

describe('placement avec cumul (F-012)', () => {
  // req: F-012
  it('chaque rôle une fois, Cupidon sur 2 cartes différentes, Vengeur jamais Mr. White', () => {
    for (let k = 0; k < 20; k++) {
      const cartes = placerRolesSpeciaux(
        cartesDe(['civil', 'civil', 'mrWhite']),
        TOUS,
        fixe(k / 20),
        true,
      )
      const poses = cartes.flatMap(rolesDeCarte)
      expect(poses.sort()).toEqual(['cupidon', 'cupidon', 'fantome', 'justicier', 'vengeur'])
      expect(cartes.filter((carte) => rolesDeCarte(carte).includes('cupidon'))).toHaveLength(2)
      const vengeur = cartes.find((carte) => rolesDeCarte(carte).includes('vengeur'))
      expect(vengeur?.role).not.toBe('mrWhite')
      for (const carte of cartes) {
        expect(new Set(rolesDeCarte(carte)).size).toBe(rolesDeCarte(carte).length)
      }
    }
  })

  // req: F-012
  it('une carte peut porter plusieurs rôles : tirés parmi toutes les cartes', () => {
    // Aléatoire à 0.99 : toujours la dernière carte possible.
    const cartes = placerRolesSpeciaux(
      cartesDe(['civil', 'civil', 'undercover']),
      TOUS,
      fixe(0.99),
      true,
    )
    expect(rolesDeCarte(cartes[2])).toEqual(['vengeur', 'fantome', 'justicier', 'cupidon'])
    expect(rolesDeCarte(cartes[1])).toEqual(['cupidon'])
    expect(cartes[2]).toMatchObject({ roleSpecial: 'vengeur' })
  })

  // req: F-012
  it('sans cumul, le placement reste un rôle par carte', () => {
    const cartes = placerRolesSpeciaux(
      cartesDe(['civil', 'civil', 'civil', 'undercover', 'mrWhite']),
      TOUS,
      fixe(0.99),
    )
    expect(cartes.every((carte) => carte.autresRolesSpeciaux === undefined)).toBe(true)
  })
})

/** Partie au vote : joueur i = carte i, avec son camp et ses éventuels rôles spéciaux. */
function auVote(cartes: [Role, ...RoleSpecial[]][]): Partie {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid']
  return {
    id: 'p1',
    joueurs: cartes.map((_, i) => ({ id: `j${i + 1}`, nom: noms[i], elimine: false })),
    cartes: cartes.map(([role, premier, ...autres], i) => ({
      role,
      joueurId: `j${i + 1}`,
      ...(premier ? { roleSpecial: premier } : {}),
      ...(autres.length ? { autresRolesSpeciaux: autres } : {}),
    })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'vote' },
    tour: 1,
    eliminations: [],
    rolesSpeciaux: [...new Set(cartes.flatMap(([, ...r]) => r))],
    cumulRolesSpeciaux: true,
  }
}

function jouer(
  depart: Partie,
  aleatoire: Aleatoire,
  ...actions: (ActionPartie | ActionPartie[])[]
): Partie {
  return actions.flat().reduce((courante, action) => {
    const resultat = transition(courante, action, aleatoire)
    if (!resultat.ok) throw new Error(`refusée : ${action.type} (${resultat.raison})`)
    return resultat.partie
  }, depart)
}

/** Élimination au vote : désigner puis révéler (F-015). */
const eliminer = (joueurId: string): ActionPartie[] => [designer(joueurId), { type: 'reveler' }]
const designer = (joueurId: string): ActionPartie => ({ type: 'designer', joueurId })
/** Cible du Vengeur (F-007 Req-7) : élimination directe, confirmée. */
const venger = (joueurId: string): ActionPartie => ({ type: 'eliminer', joueurId })
const continuer: ActionPartie = { type: 'continuer' }
const renoncer: ActionPartie = { type: 'renoncerVengeance' }
const egalite = (...joueurIds: string[]): ActionPartie => ({ type: 'tirerEgalite', joueurIds })

describe('rôles cumulés d’un joueur (F-012)', () => {
  // req: F-012
  it('rolesSpeciauxDe rend tous les rôles de la carte, dans l’ordre', () => {
    const partie = auVote([['civil', 'vengeur', 'cupidon'], ['civil'], ['undercover', 'cupidon']])
    expect(rolesSpeciauxDe(partie, 'j1')).toEqual(['vengeur', 'cupidon'])
    expect(rolesSpeciauxDe(partie, 'j2')).toEqual([])
    expect(lieDe(partie, 'j1')).toBe('j3')
    expect(lieDe(partie, 'j3')).toBe('j1')
  })

  // req: F-012
  it('le Justicier qui tranche ne révèle que le Justicier ; l’élimination révèle tout', () => {
    const depart = auVote([['civil', 'justicier', 'fantome'], ['civil'], ['civil'], ['undercover']])
    const tranche = jouer(depart, interdit, egalite('j2', 'j3'))
    expect(rolesSpeciauxReveles(tranche, 'j1')).toEqual(['justicier'])
    const annule = jouer(tranche, interdit, designer('j2'), { type: 'annulerDesignation' })
    const elimine = jouer(annule, interdit, eliminer('j1'))
    expect(rolesSpeciauxReveles(elimine, 'j1')).toEqual(['justicier', 'fantome'])
  })

  // req: F-012
  it('le Justicier cumulé tranche toujours les égalités', () => {
    const partie = jouer(
      auVote([['civil', 'fantome', 'justicier'], ['civil'], ['civil'], ['undercover']]),
      interdit,
      egalite('j2', 'j3'),
    )
    expect(partie.etat).toEqual({ nom: 'vote', exAequo: ['j2', 'j3'] })
  })
})

describe('enchaînement Vengeur et Cupidon (F-012)', () => {
  // req: F-012
  it('Vengeur lié éliminé : vengeance d’abord, puis le lié emporté, puis la victoire', () => {
    const depart = auVote([
      ['civil', 'vengeur', 'cupidon'],
      ['civil', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
    ])
    const vengeance = jouer(depart, interdit, eliminer('j1'), continuer)
    expect(vengeance.etat).toEqual({ nom: 'vengeance', vengeurId: 'j1' })

    const lie = jouer(vengeance, interdit, renoncer)
    expect(lie.etat).toEqual({ nom: 'elimination', joueurId: 'j2' })
    expect(lie.eliminations.at(-1)).toEqual({ tour: 1, joueurId: 'j2', parDestin: true })

    const suite = jouer(lie, interdit, continuer)
    expect(suite.etat).toEqual({ nom: 'discussion', premier: 2 })
  })

  // req: F-012
  it('Vengeur lié qui se venge : sa cible, puis son lié, puis la victoire', () => {
    const depart = auVote([
      ['civil', 'vengeur', 'cupidon'],
      ['civil', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
      ['civil'],
    ])
    const cible = jouer(depart, interdit, eliminer('j1'), continuer, venger('j4'))
    expect(cible.etat).toEqual({ nom: 'elimination', joueurId: 'j4' })
    const lie = jouer(cible, interdit, continuer)
    expect(lie.etat).toEqual({ nom: 'elimination', joueurId: 'j2' })
    expect(lie.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j4', parVengeur: true },
      { tour: 1, joueurId: 'j2', parDestin: true },
    ])
    expect(jouer(lie, interdit, continuer).etat.nom).toBe('discussion')
  })

  // req: F-012
  it('le lié emporté qui est le Vengeur se venge ensuite', () => {
    const depart = auVote([
      ['civil', 'cupidon'],
      ['civil', 'vengeur', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
    ])
    const partie = jouer(depart, interdit, eliminer('j1'), continuer, continuer)
    expect(partie.etat).toEqual({ nom: 'vengeance', vengeurId: 'j2' })
  })

  // req: F-012
  it('le Vengeur qui cible son propre lié : celui-ci n’est éliminé qu’une fois', () => {
    const depart = auVote([
      ['civil', 'vengeur', 'cupidon'],
      ['civil', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
    ])
    const partie = jouer(depart, fixe(0), eliminer('j1'), continuer, venger('j2'), continuer)
    expect(partie.etat.nom).toBe('discussion')
    expect(partie.eliminations).toHaveLength(2)
  })
})
