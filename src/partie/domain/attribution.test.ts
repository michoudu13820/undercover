import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import { attribuerMots, creerJoueurs, melangerCartes, motDe } from './attribution'

/** Aléatoire simulé : rejoue une suite de valeurs en boucle. */
function aleatoireSimule(...valeurs: number[]): Aleatoire {
  let i = 0
  return { suivant: () => valeurs[i++ % valeurs.length] }
}

const roles = (cartes: { role: string }[]) => cartes.map((carte) => carte.role)

describe('cartes, joueurs et mots de la partie', () => {
  // req: F-001.Req-2
  it('crée les joueurs dans l’ordre de la liste, sans rôle attribué', () => {
    expect(creerJoueurs(['Alice', 'Bruno'])).toEqual([
      { id: 'j1', nom: 'Alice', elimine: false },
      { id: 'j2', nom: 'Bruno', elimine: false },
    ])
  })

  // req: F-001.Req-2
  it('dispose une carte face cachée par joueur, aux rôles de la répartition, aucune choisie', () => {
    const cartes = melangerCartes(5, { undercover: 1, mrWhite: 1 }, aleatoireSimule(0.99))

    expect(cartes).toEqual([
      { role: 'civil', joueurId: null },
      { role: 'civil', joueurId: null },
      { role: 'civil', joueurId: null },
      { role: 'undercover', joueurId: null },
      { role: 'mrWhite', joueurId: null },
    ])
  })

  // req: F-001.Req-2
  it('mélange les rôles sur les cartes avec l’aléatoire injecté (Fisher-Yates)', () => {
    const cartes = melangerCartes(5, { undercover: 1, mrWhite: 1 }, aleatoireSimule(0))

    expect(roles(cartes)).toEqual(['civil', 'civil', 'undercover', 'mrWhite', 'civil'])
  })

  // req: F-001.Req-2
  it('respecte toujours la répartition, quel que soit le tirage', () => {
    for (const valeur of [0, 0.13, 0.42, 0.5, 0.77, 0.99]) {
      const cartes = melangerCartes(
        16,
        { undercover: 4, mrWhite: 2 },
        aleatoireSimule(valeur, 0.3, 0.8),
      )
      const compte = (role: string) => cartes.filter((carte) => carte.role === role).length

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
