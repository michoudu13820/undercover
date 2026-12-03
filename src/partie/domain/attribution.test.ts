import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import { attribuerMots, attribuerRoles, motDe } from './attribution'

const NOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']

/** Aléatoire simulé : rejoue une suite de valeurs en boucle. */
function aleatoireSimule(...valeurs: number[]): Aleatoire {
  let i = 0
  return { suivant: () => valeurs[i++ % valeurs.length] }
}

describe('attribution des rôles et des mots', () => {
  // req: F-001.Req-2
  it('attribue les rôles selon la répartition, aux joueurs dans l’ordre de la liste', () => {
    const joueurs = attribuerRoles(NOMS, { undercover: 1, mrWhite: 1 }, aleatoireSimule(0.99))

    expect(joueurs).toEqual([
      { id: 'j1', nom: 'Alice', role: 'civil', elimine: false },
      { id: 'j2', nom: 'Bruno', role: 'civil', elimine: false },
      { id: 'j3', nom: 'Chloé', role: 'civil', elimine: false },
      { id: 'j4', nom: 'David', role: 'undercover', elimine: false },
      { id: 'j5', nom: 'Emma', role: 'mrWhite', elimine: false },
    ])
  })

  // req: F-001.Req-2
  it('mélange les rôles avec l’aléatoire injecté (Fisher-Yates)', () => {
    const joueurs = attribuerRoles(NOMS, { undercover: 1, mrWhite: 1 }, aleatoireSimule(0))

    expect(joueurs.map((joueur) => joueur.role)).toEqual([
      'civil',
      'civil',
      'undercover',
      'mrWhite',
      'civil',
    ])
  })

  // req: F-001.Req-2
  it('respecte toujours la répartition, quel que soit le tirage', () => {
    for (const valeur of [0, 0.13, 0.42, 0.5, 0.77, 0.99]) {
      const joueurs = attribuerRoles(
        Array.from({ length: 16 }, (_, i) => `J${i}`),
        { undercover: 4, mrWhite: 2 },
        aleatoireSimule(valeur, 0.3, 0.8),
      )
      const compte = (role: string) => joueurs.filter((joueur) => joueur.role === role).length

      expect([compte('civil'), compte('undercover'), compte('mrWhite')]).toEqual([10, 4, 2])
    }
  })

  // req: F-001.Req-3
  it('donne aux Civils le mot désigné par l’aléatoire, l’autre aux Undercover', () => {
    expect(attribuerMots(['chat', 'tigre'], aleatoireSimule(0.7))).toEqual({
      motCivils: 'tigre',
      motUndercover: 'chat',
    })
    expect(attribuerMots(['chat', 'tigre'], aleatoireSimule(0.2))).toEqual({
      motCivils: 'chat',
      motUndercover: 'tigre',
    })
  })

  // req: F-001.Req-3
  it('chaque Civil a le mot des Civils, chaque Undercover l’autre, Mr. White aucun', () => {
    const paire = { motCivils: 'tigre', motUndercover: 'chat' }

    expect(motDe('civil', paire)).toBe('tigre')
    expect(motDe('undercover', paire)).toBe('chat')
    expect(motDe('mrWhite', paire)).toBeNull()
  })
})
