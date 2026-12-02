import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Journal } from '../../partage/journal'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { creerDepotJoueursMemorises } from './depotJoueursMemorises'

const HORODATAGE = '2026-12-02T10:00:00.000Z'
let journal: Journal

beforeEach(() => {
  journal = { erreur: vi.fn() }
})

const creer = () =>
  creerDepotJoueursMemorises(
    creerStockageVersionne({
      stockage: localStorage,
      horloge: { maintenant: () => HORODATAGE },
      journal,
    }),
  )

describe('dépôt de la liste de joueurs mémorisée (undercover:joueursMemorises)', () => {
  // req: F-001.Req-1
  it('rend une liste vide quand aucune partie n’a été lancée', () => {
    expect(creer().lire()).toEqual([])
    expect(journal.erreur).not.toHaveBeenCalled()
  })

  // req: F-001.Req-1
  it('mémorise la liste dans son ordre, d’une instance à l’autre, versionnée', () => {
    creer().memoriser(['Alice', 'Bruno', 'Chloé'])

    expect(creer().lire()).toEqual(['Alice', 'Bruno', 'Chloé'])
    expect(JSON.parse(localStorage.getItem('undercover:joueursMemorises')!)).toEqual({
      schemaVersion: 1,
      donnee: ['Alice', 'Bruno', 'Chloé'],
    })
  })

  // req: F-001.Req-1
  it('remplace la liste précédente', () => {
    creer().memoriser(['Alice', 'Bruno', 'Chloé'])
    creer().memoriser(['David', 'Emma', 'Farid'])

    expect(creer().lire()).toEqual(['David', 'Emma', 'Farid'])
  })

  // req: F-001.Req-1
  // req: F-001.Req-11
  it.each([
    ['JSON illisible', '{corrompu'],
    ['pas une liste', JSON.stringify({ schemaVersion: 1, donnee: 'Alice' })],
    ['élément non textuel', JSON.stringify({ schemaVersion: 1, donnee: ['Alice', 42] })],
  ])('rend une liste vide et met la valeur de côté si elle est corrompue (%s)', (_cas, brut) => {
    localStorage.setItem('undercover:joueursMemorises', brut)

    expect(creer().lire()).toEqual([])
    expect(localStorage.getItem(`undercover:corrompu:joueursMemorises:${HORODATAGE}`)).toBe(brut)
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'joueursMemorises' }),
    )
  })
})
