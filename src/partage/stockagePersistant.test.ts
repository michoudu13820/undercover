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

  // req: F-024.Req-4
  it.each([
    ['protégé', { persisted: async () => true }, true],
    ['non protégé', { persisted: async () => false }, false],
    ['API absente', {}, null],
    ['navigateur sans storage', undefined, null],
  ])('estPersistant : %s', async (_cas, storage, attendu) => {
    const j = journal()

    await expect(creerStockagePersistant(storage, j).estPersistant()).resolves.toBe(attendu)
    expect(j.erreur).not.toHaveBeenCalled()
  })

  // req: F-024.Req-4
  it('estPersistant en erreur : inconnu (null), erreur « stockage.lirePersistance » journalisée', async () => {
    const cause = new Error('refus')
    const j = journal()
    const storage = { persisted: async () => Promise.reject(cause) }

    await expect(creerStockagePersistant(storage, j).estPersistant()).resolves.toBeNull()

    expect(j.erreur).toHaveBeenCalledWith({
      operation: 'stockage.lirePersistance',
      objet: 'stockage',
      cause,
      correlation: 'app',
    })
  })
})
