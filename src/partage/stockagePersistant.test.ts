import { describe, expect, it, vi } from 'vitest'
import { creerStockagePersistant } from './stockagePersistant'

const journal = () => ({ erreur: vi.fn() })

describe('stockage persistant', () => {
  // req: NF-003.Req-1
  it('demande la persistance seulement si le stockage ne l’est pas déjà', async () => {
    const nonPersistant = { persisted: vi.fn(async () => false), persist: vi.fn(async () => true) }
    const dejaPersistant = { persisted: vi.fn(async () => true), persist: vi.fn(async () => true) }

    await creerStockagePersistant(nonPersistant, journal()).demander()
    await creerStockagePersistant(dejaPersistant, journal()).demander()

    expect(nonPersistant.persist).toHaveBeenCalledTimes(1)
    expect(dejaPersistant.persist).not.toHaveBeenCalled()
  })

  // req: NF-003.Req-1
  it('API absente : rien ne se passe, sans erreur', async () => {
    const j = journal()

    await creerStockagePersistant(undefined, j).demander()
    await creerStockagePersistant({}, j).demander()

    expect(j.erreur).not.toHaveBeenCalled()
  })

  // req: NF-003.Req-1
  it('erreur du navigateur : journalisée (opération, objet, cause, corrélation), jamais propagée', async () => {
    const cause = new Error('refus')
    const j = journal()
    const storage = { persisted: async () => false, persist: async () => Promise.reject(cause) }

    await expect(creerStockagePersistant(storage, j).demander()).resolves.toBeUndefined()

    expect(j.erreur).toHaveBeenCalledWith({
      operation: 'stockage.persister',
      objet: 'stockage',
      cause,
      correlation: 'app',
    })
  })
})
