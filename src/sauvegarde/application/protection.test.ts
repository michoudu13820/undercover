import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EntreeJournal } from '../../partage/journal'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { creerDepotProtection } from '../infrastructure/depotProtection'
import { memoriserExport, reporterRappel } from './protection'

const MAINTENANT = '2026-12-09T21:15:00.000Z'
const horloge = { maintenant: () => MAINTENANT }
let journal: { erreur: ReturnType<typeof vi.fn<(entree: EntreeJournal) => void>> }

beforeEach(() => {
  journal = { erreur: vi.fn<(entree: EntreeJournal) => void>() }
})

const depot = (stockage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage) =>
  creerDepotProtection(creerStockageVersionne({ stockage, horloge, journal }))

describe('protection des données (undercover:protection)', () => {
  // req: F-024.Req-3
  it('rien de mémorisé : jamais exporté, jamais reporté', () => {
    expect(depot().lire()).toEqual({})
  })

  // req: F-024.Req-3
  it('l’export mémorise sa date, gardée d’une instance à l’autre ; le report garde la date d’export', () => {
    const apresExport = memoriserExport(depot(), horloge, journal)
    const apresReport = reporterRappel(
      depot(),
      { maintenant: () => '2026-12-10T08:00:00.000Z' },
      journal,
    )

    expect(apresExport).toEqual({ dernierExport: MAINTENANT })
    expect(apresReport).toEqual({
      dernierExport: MAINTENANT,
      rappelReporteLe: '2026-12-10T08:00:00.000Z',
    })
    expect(depot().lire()).toEqual(apresReport)
    expect(journal.erreur).not.toHaveBeenCalled()
  })

  // req: F-024.Req-3
  it('date mémorisée illisible : mise de côté, traitée comme « jamais exporté »', () => {
    localStorage.setItem(
      'undercover:protection',
      JSON.stringify({ schemaVersion: 1, donnee: { dernierExport: 'hier' } }),
    )

    expect(depot().lire()).toEqual({})
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'protection' }),
    )
  })

  // req: F-024.Req-3
  it('écriture refusée (quota) : date rendue quand même, erreur « protection.memoriser » journalisée', () => {
    const plein = {
      getItem: () => null,
      removeItem: () => {},
      setItem: () => {
        throw new DOMException('plein', 'QuotaExceededError')
      },
    }

    const protection = memoriserExport(depot(plein), horloge, journal)

    expect(protection).toEqual({ dernierExport: MAINTENANT })
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'protection.memoriser',
      objet: 'protection',
      cause: expect.any(DOMException),
      correlation: 'app',
    })
  })
})
