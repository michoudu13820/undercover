import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Joueur, Role } from './joueur'
import {
  ordreDeParole,
  roleDe,
  tirerParmi,
  tirerPremier,
  vainqueur,
  voisinDeGauche,
  type Table,
} from './regles'

/** Table : un joueur par rôle donné, carte i au joueur i ; `elimines` = indices éliminés. */
function table(roles: Role[], elimines: number[] = []): Table {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid']
  const joueurs: Joueur[] = roles.map((_, i) => ({
    id: `j${i + 1}`,
    nom: noms[i],
    elimine: elimines.includes(i),
  }))
  const cartes: Carte[] = roles.map((role, i) => ({ role, joueurId: `j${i + 1}` }))
  return { joueurs, cartes }
}

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })
const noms = (t: Table, ordre: number[]) => ordre.map((i) => t.joueurs[i].nom)

describe('règles du tour de parole et de la victoire', () => {
  // req: F-001.Req-5
  it('ordre de parole : depuis le premier, joueurs en vie dans l’ordre de la liste, en bouclant', () => {
    const t = table(['civil', 'mrWhite', 'undercover'])

    expect(noms(t, ordreDeParole(t, 2))).toEqual(['Chloé', 'Alice', 'Bruno'])
  })

  // req: F-001.Req-5
  // req: F-001.Req-6
  it('un joueur éliminé ne parle plus', () => {
    const t = table(['civil', 'civil', 'undercover', 'civil', 'mrWhite'], [3])

    expect(noms(t, ordreDeParole(t, 2))).toEqual(['Chloé', 'Emma', 'Alice', 'Bruno'])
  })

  // req: F-001.Req-5
  it('tire le premier parmi les vivants, jamais un Mr. White, quelle que soit la valeur tirée', () => {
    const t = table(['civil', 'mrWhite', 'undercover'])

    for (const valeur of [0, 0.2, 0.49, 0.5, 0.7, 0.999]) {
      expect(t.joueurs[tirerPremier(t, fixe(valeur))].nom).not.toBe('Bruno')
    }
    expect(tirerPremier(t, fixe(0.7))).toBe(2)
    expect(tirerPremier(t, fixe(0))).toBe(0)
  })

  // req: F-001.Req-5
  it('ne tire jamais un éliminé ; seuls Civils et Undercover en vie : tirage parmi eux tous', () => {
    const t = table(['civil', 'civil', 'undercover', 'civil'], [0])

    expect([0, 0.34, 0.67, 0.99].map((v) => tirerPremier(t, fixe(v)))).toEqual([1, 2, 3, 3])
  })

  // req: F-009
  it('voisin de gauche : premier joueur en vie après l’éliminé, en bouclant, Mr. White compris', () => {
    const t = table(['civil', 'mrWhite', 'undercover', 'civil'], [2, 3])
    expect(voisinDeGauche(t, 'j1')).toBe(1)
    expect(voisinDeGauche(t, 'j3')).toBe(0)
    expect(voisinDeGauche(t, 'j4')).toBe(0)
  })

  // req: F-009
  it('voisin de gauche : aucun joueur en vie, aucun voisin', () => {
    expect(voisinDeGauche(table(['civil', 'undercover'], [0, 1]), 'j1')).toBeNull()
  })

  // req: F-001.Req-6
  it('tire un joueur parmi les ex aequo, selon l’aléatoire', () => {
    expect(tirerParmi(['j1', 'j3'], fixe(0.2))).toBe('j1')
    expect(tirerParmi(['j1', 'j3'], fixe(0.8))).toBe('j3')
  })

  // req: F-001.Req-8
  it.each<[string, Role[], number[], ReturnType<typeof vainqueur>]>([
    ['plus aucun infiltré en vie → Civils', ['civil', 'civil', 'undercover'], [2], 'civils'],
    [
      '1 seul Civil en vie → Infiltrés',
      ['civil', 'civil', 'undercover', 'mrWhite'],
      [0],
      'infiltres',
    ],
    ['aucun Civil en vie → Infiltrés', ['civil', 'undercover', 'undercover'], [0], 'infiltres'],
    [
      'partie à 3 perdue en un tour → Infiltrés',
      ['civil', 'civil', 'undercover'],
      [1],
      'infiltres',
    ],
    [
      '3 Civils, 1 U, 1 MW en vie → la partie continue',
      ['civil', 'civil', 'civil', 'civil', 'undercover', 'mrWhite'],
      [0],
      null,
    ],
    [
      'dernier infiltré Mr. White éliminé → Civils',
      ['civil', 'civil', 'civil', 'mrWhite'],
      [3],
      'civils',
    ],
  ])('%s', (_cas, roles, elimines, attendu) => {
    expect(vainqueur(table(roles, elimines))).toBe(attendu)
  })

  // req: F-001.Req-8
  it('teste les règles dans l’ordre : Civils avant Infiltrés (1 Civil et 0 infiltré en vie)', () => {
    expect(vainqueur(table(['civil', 'civil', 'undercover'], [1, 2]))).toBe('civils')
  })

  // req: F-001.Req-4
  it('rôle d’un joueur = celui de sa carte, null sans carte', () => {
    const t = table(['undercover', 'civil'])

    expect(roleDe(t, 'j1')).toBe('undercover')
    expect(roleDe({ ...t, cartes: [{ role: 'civil', joueurId: null }] }, 'j1')).toBeNull()
  })
})
