import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Journal } from '../../partage/journal'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { creerPaire } from '../domain/paireDeMots'
import { creerDepotPairesPerso } from './depotPairesPerso'

let journal: Journal

beforeEach(() => {
  journal = { erreur: vi.fn() }
})

const creer = () =>
  creerDepotPairesPerso(
    creerStockageVersionne({
      stockage: localStorage,
      horloge: { maintenant: () => '2026-12-04T10:00:00.000Z' },
      journal,
    }),
  )

describe('dépôt des paires perso (undercover:pairesPerso)', () => {
  // req: F-002.Req-1
  it('vide au départ ; enregistre et relit d’une instance à l’autre', () => {
    expect(creer().lire()).toEqual([])
    const paires = [creerPaire('pizza', 'quiche')]

    expect(creer().enregistrer(paires)).toEqual({ ok: true })
    expect(creer().lire()).toEqual(paires)
  })

  // req: F-002.Req-1
  it('valeur corrompue : liste vide, erreur journalisée', () => {
    localStorage.setItem(
      'undercover:pairesPerso',
      JSON.stringify({ schemaVersion: 1, donnee: [1] }),
    )

    expect(creer().lire()).toEqual([])
    expect(journal.erreur).toHaveBeenCalledTimes(1)
  })
})
