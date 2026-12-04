import { describe, expect, it, vi } from 'vitest'
import { unResultat } from '../../test/resultats'
import { plusRecentesDAbord } from '../domain/resultatDePartie'
import { effacerHistorique } from './effacerHistorique'

describe('effacerHistorique', () => {
  // req: F-003.Req-3
  it('enregistre un historique vide et rend l’issue de l’écriture', () => {
    const depot = { lire: () => [unResultat()], enregistrer: vi.fn(() => ({ ok: true }) as const) }

    expect(effacerHistorique(depot)).toEqual({ ok: true })
    expect(depot.enregistrer).toHaveBeenCalledWith([])
  })

  // req: F-003.Req-1
  it('plusRecentesDAbord inverse l’ordre de stockage (du plus ancien au plus récent) sans le modifier', () => {
    const historique = [unResultat({ id: 'a' }), unResultat({ id: 'b' })]

    expect(plusRecentesDAbord(historique).map((r) => r.id)).toEqual(['b', 'a'])
    expect(historique.map((r) => r.id)).toEqual(['a', 'b'])
  })
})
