import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Journal } from '../../partage/journal'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { creerDepotPairesRecentes, MAX_PAIRES_RECENTES } from './depotPairesRecentes'

let journal: Journal

beforeEach(() => {
  journal = { erreur: vi.fn() }
})

const creer = () =>
  creerDepotPairesRecentes(
    creerStockageVersionne({
      stockage: localStorage,
      horloge: { maintenant: () => '2026-12-02T10:00:00.000Z' },
      journal,
    }),
  )

describe('dépôt des paires jouées récemment (undercover:pairesRecentes)', () => {
  // req: F-001.Req-3
  it('rend une liste vide quand rien n’a été joué', () => {
    expect(creer().lire()).toEqual([])
  })

  // req: F-001.Req-3
  it('mémorise les paires jouées, de la plus ancienne à la plus récente, d’une instance à l’autre', () => {
    creer().ajouter('chat|tigre')
    creer().ajouter('mer|ocean')

    expect(creer().lire()).toEqual(['chat|tigre', 'mer|ocean'])
  })

  // req: F-001.Req-3
  it(`garde au plus les ${MAX_PAIRES_RECENTES} plus récentes : la 51e fait sortir la plus ancienne`, () => {
    const depot = creer()
    for (let i = 1; i <= 51; i++) depot.ajouter(`paire-${i}`)

    const recentes = creer().lire()

    expect(MAX_PAIRES_RECENTES).toBe(50)
    expect(recentes).toHaveLength(50)
    expect(recentes[0]).toBe('paire-2')
    expect(recentes.at(-1)).toBe('paire-51')
  })

  // req: F-001.Req-3
  it('rejouer une paire déjà récente la replace en dernière position sans doublon', () => {
    const depot = creer()
    depot.ajouter('a|b')
    depot.ajouter('c|d')
    depot.ajouter('a|b')

    expect(creer().lire()).toEqual(['c|d', 'a|b'])
  })

  // req: F-001.Req-11
  it('rend une liste vide si la valeur stockée est corrompue (lecture tolérante)', () => {
    localStorage.setItem(
      'undercover:pairesRecentes',
      JSON.stringify({ schemaVersion: 1, donnee: [42] }),
    )

    expect(creer().lire()).toEqual([])
    expect(journal.erreur).toHaveBeenCalledTimes(1)
  })
})
