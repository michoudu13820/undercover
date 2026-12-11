import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Role } from './joueur'
import { transition, type ActionPartie, type Partie } from './partie'
import {
  cartesARoleSpecial,
  lieDe,
  placerRolesSpeciaux,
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

describe('Cupidon : placement (F-011)', () => {
  // req: F-011
  it('pose Cupidon sur exactement 2 cartes différentes, quel que soit l’aléatoire', () => {
    for (let k = 0; k < 20; k++) {
      const cartes = placerRolesSpeciaux(
        cartesDe(['civil', 'civil', 'civil', 'undercover', 'mrWhite']),
        ['cupidon'],
        fixe(k / 20),
      )
      expect(cartes.filter((carte) => carte.roleSpecial === 'cupidon')).toHaveLength(2)
    }
  })

  // req: F-011
  it('tout camp peut être lié : Mr. White, Undercover, Civil', () => {
    const lies = new Set<string>()
    for (let k = 0; k < 20; k++) {
      const cartes = placerRolesSpeciaux(
        cartesDe(['civil', 'civil', 'undercover', 'mrWhite']),
        ['cupidon'],
        fixe(k / 20),
      )
      cartes.filter((c) => c.roleSpecial === 'cupidon').forEach((c) => lies.add(c.role))
    }
    expect(lies).toEqual(new Set(['civil', 'undercover', 'mrWhite']))
  })

  // req: F-011
  it('un seul rôle spécial par carte, Vengeur jamais Mr. White, avec tous les rôles', () => {
    for (let k = 0; k < 20; k++) {
      const cartes = placerRolesSpeciaux(
        cartesDe(['mrWhite', 'civil', 'civil', 'undercover', 'civil']),
        ['fantome', 'vengeur', 'justicier', 'cupidon'],
        fixe(k / 20),
      )
      const poses = cartes.map((carte) => carte.roleSpecial).filter(Boolean)
      expect(poses.sort()).toEqual(['cupidon', 'cupidon', 'fantome', 'justicier', 'vengeur'])
      expect(cartes.find((carte) => carte.roleSpecial === 'vengeur')?.role).not.toBe('mrWhite')
    }
  })

  // req: F-011
  it('nombre de cartes à rôle spécial : un par rôle, deux pour Cupidon', () => {
    expect(cartesARoleSpecial([])).toBe(0)
    expect(cartesARoleSpecial(['fantome', 'vengeur', 'justicier'])).toBe(3)
    expect(cartesARoleSpecial(['cupidon'])).toBe(2)
    expect(cartesARoleSpecial(['fantome', 'vengeur', 'justicier', 'cupidon'])).toBe(5)
  })
})

/** Partie au vote : joueur i = carte i, avec son camp et son éventuel rôle spécial. */
function auVote(cartes: [Role, RoleSpecial?][]): Partie {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid']
  return {
    id: 'p1',
    joueurs: cartes.map((_, i) => ({ id: `j${i + 1}`, nom: noms[i], elimine: false })),
    cartes: cartes.map(([role, roleSpecial], i) => ({
      role,
      joueurId: `j${i + 1}`,
      ...(roleSpecial ? { roleSpecial } : {}),
    })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'vote' },
    tour: 1,
    eliminations: [],
    rolesSpeciaux: [...new Set(cartes.flatMap(([, r]) => (r ? [r] : [])))],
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
const deviner = (reponse: string): ActionPartie => ({ type: 'deviner', reponse })

describe('Cupidon : le lié (F-011)', () => {
  // req: F-011
  it('le lié d’un joueur est le joueur de l’autre carte Cupidon', () => {
    const partie = auVote([['civil', 'cupidon'], ['civil'], ['undercover', 'cupidon']])
    expect(lieDe(partie, 'j1')).toBe('j3')
    expect(lieDe(partie, 'j3')).toBe('j1')
    expect(lieDe(partie, 'j2')).toBeNull()
  })

  // req: F-011
  it('null tant que l’autre carte Cupidon n’est pas choisie', () => {
    const partie = auVote([['civil', 'cupidon'], ['civil'], ['undercover', 'cupidon']])
    const enDistribution: Partie = {
      ...partie,
      cartes: partie.cartes.map((carte, i) => (i === 2 ? { ...carte, joueurId: null } : carte)),
    }
    expect(lieDe(enDistribution, 'j1')).toBeNull()
  })
})

describe('Cupidon : élimination par le destin (F-011)', () => {
  /** j1 Civil lié à j4 Undercover ; j2, j3, j5 Civils ; j6 Mr. White. */
  const avecLies = () =>
    auVote([
      ['civil', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover', 'cupidon'],
      ['civil'],
      ['mrWhite'],
    ])

  // req: F-011
  it('le lié en vie est éliminé au même tour, « par le destin », après l’annonce', () => {
    const partie = jouer(avecLies(), interdit, eliminer('j1'), continuer)
    expect(partie.etat).toEqual({ nom: 'elimination', joueurId: 'j4' })
    expect(partie.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j4', parDestin: true },
    ])
    expect(partie.joueurs.find((j) => j.id === 'j4')?.elimine).toBe(true)
  })

  // req: F-011
  it('puis un seul test de victoire, sans nouvelle élimination', () => {
    const partie = jouer(avecLies(), fixe(0), eliminer('j1'), continuer, continuer)
    expect(partie.etat.nom).toBe('discussion')
    expect(partie.tour).toBe(2)
    expect(partie.eliminations).toHaveLength(2)
  })

  // req: F-011
  it('le tour suivant s’ouvre au voisin de gauche de l’éliminé au vote, pas du lié', () => {
    const partie = jouer(avecLies(), interdit, eliminer('j1'), continuer, continuer)
    expect(partie.etat).toEqual({ nom: 'discussion', premier: 1 })
  })

  // req: F-011
  it('la victoire se teste après l’élimination du lié', () => {
    // 3 Civils dont j1 lié à j3, l'unique Undercover : son élimination fait gagner les Civils.
    const partie = jouer(
      auVote([['civil', 'cupidon'], ['civil'], ['undercover', 'cupidon'], ['civil']]),
      interdit,
      eliminer('j1'),
      continuer,
      continuer,
    )
    expect(partie.etat).toEqual({ nom: 'terminee', vainqueur: 'civils' })
  })

  // req: F-011
  it('lié déjà éliminé : personne d’autre n’est éliminé', () => {
    const depart = avecLies()
    const sansLie: Partie = {
      ...depart,
      joueurs: depart.joueurs.map((j) => (j.id === 'j4' ? { ...j, elimine: true } : j)),
      eliminations: [{ tour: 1, joueurId: 'j4' }],
      tour: 2,
    }
    const partie = jouer(sansLie, fixe(0), eliminer('j1'), continuer)
    expect(partie.etat.nom).not.toBe('elimination')
    expect(partie.eliminations).toHaveLength(2)
  })

  // req: F-011
  it('le lié emporté par le destin est révélé, avec son rôle spécial', () => {
    const partie = jouer(avecLies(), interdit, eliminer('j1'), continuer)
    expect(rolesSpeciauxReveles(partie, 'j4')).toEqual(['cupidon'])
  })

  // req: F-011
  it('Mr. White emporté par le destin fait sa devinette ; juste, il gagne seul', () => {
    const depart = auVote([
      ['civil', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
      ['mrWhite', 'cupidon'],
    ])
    const devinette = jouer(depart, interdit, eliminer('j1'), continuer, continuer)
    expect(devinette.etat).toEqual({ nom: 'devinette', joueurId: 'j5' })
    expect(jouer(devinette, interdit, deviner('chat')).etat).toEqual({
      nom: 'terminee',
      vainqueur: 'mrWhite',
      gagnantId: 'j5',
    })
  })

  // req: F-011
  it('Mr. White lié éliminé au vote : devinette juste, il gagne et le lié reste en vie', () => {
    const depart = auVote([
      ['mrWhite', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
      ['civil', 'cupidon'],
    ])
    const partie = jouer(depart, interdit, eliminer('j1'), continuer, deviner('chat'))
    expect(partie.etat).toEqual({ nom: 'terminee', vainqueur: 'mrWhite', gagnantId: 'j1' })
    expect(partie.joueurs.find((j) => j.id === 'j5')?.elimine).toBe(false)
  })

  // req: F-011
  it('Mr. White lié éliminé au vote : devinette ratée, le lié est emporté par le destin', () => {
    const depart = auVote([
      ['mrWhite', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover'],
      ['civil', 'cupidon'],
    ])
    const partie = jouer(depart, interdit, eliminer('j1'), continuer, deviner('chien'))
    expect(partie.etat).toEqual({ nom: 'elimination', joueurId: 'j5' })
    expect(partie.eliminations.at(-1)).toEqual({ tour: 1, joueurId: 'j5', parDestin: true })
  })

  // req: F-011
  it('la cible du Vengeur emporte son lié, puis la victoire est testée', () => {
    const depart = auVote([
      ['civil', 'vengeur'],
      ['civil', 'cupidon'],
      ['civil'],
      ['civil'],
      ['undercover', 'cupidon'],
      ['mrWhite'],
    ])
    const lie = jouer(depart, interdit, eliminer('j1'), continuer, venger('j2'), continuer)
    expect(lie.etat).toEqual({ nom: 'elimination', joueurId: 'j5' })
    expect(lie.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j2', parVengeur: true },
      { tour: 1, joueurId: 'j5', parDestin: true },
    ])
    const suite = jouer(lie, interdit, continuer)
    // Voisin de gauche du Vengeur (j1), éliminé au vote : j3.
    expect(suite.etat).toEqual({ nom: 'discussion', premier: 2 })
  })
})
