import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Journal } from '../../partage/journal'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { enregistrerResultat } from '../application/enregistrerResultat'
import { MAX_PARTIES_HISTORIQUE, type ResultatDePartie } from '../domain/resultatDePartie'
import { creerDepotHistorique } from './depotHistorique'

const HORODATAGE = '2026-12-03T10:00:00.000Z'
let journal: Journal

beforeEach(() => {
  journal = { erreur: vi.fn() }
})

const creer = (stockage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage) =>
  creerDepotHistorique(
    creerStockageVersionne({ stockage, horloge: { maintenant: () => HORODATAGE }, journal }),
  )

const resultat = (id: string): ResultatDePartie => ({
  id,
  date: HORODATAGE,
  joueurs: [
    { id: 'j1', nom: 'Alice', role: 'civil', elimineAuTour: null },
    { id: 'j2', nom: 'Bruno', role: 'undercover', elimineAuTour: 1 },
  ],
  paire: { motCivils: 'chat', motUndercover: 'tigre' },
  campGagnant: 'civils',
  eliminations: [{ tour: 1, joueurId: 'j2' }],
})

describe('dépôt de l’historique (undercover:historique)', () => {
  // req: F-001.Req-10
  it('historique vide au départ ; un résultat enregistré est relu, versionné', () => {
    expect(creer().lire()).toEqual([])

    expect(enregistrerResultat(resultat('p1'), creer())).toEqual({ ok: true })

    expect(creer().lire()).toEqual([resultat('p1')])
    expect(JSON.parse(localStorage.getItem('undercover:historique')!)).toEqual({
      schemaVersion: 1,
      donnee: [resultat('p1')],
    })
  })

  // req: F-001.Req-10
  it('à la 201e partie, la plus ancienne disparaît et la nouvelle est présente', () => {
    const depot = creer()
    for (let i = 0; i < MAX_PARTIES_HISTORIQUE; i++) enregistrerResultat(resultat(`p${i}`), depot)

    enregistrerResultat(resultat('nouvelle'), depot)

    const ids = creer()
      .lire()
      .map((r) => r.id)
    expect(ids).toHaveLength(200)
    expect(ids).not.toContain('p0')
    expect(ids.at(-1)).toBe('nouvelle')
  })

  // req: F-001.Req-10
  // req: F-001.Req-11
  it('historique stocké corrompu : mis de côté, nouvel historique avec le seul résultat', () => {
    localStorage.setItem('undercover:historique', '{corrompu')

    enregistrerResultat(resultat('p1'), creer())

    expect(localStorage.getItem(`undercover:corrompu:historique:${HORODATAGE}`)).toBe('{corrompu')
    expect(creer().lire()).toEqual([resultat('p1')])
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'historique' }),
    )
  })

  // req: F-001.Req-10
  it('quota dépassé : échec typé, rien n’est écrit', () => {
    const plein = {
      getItem: (cle: string) => localStorage.getItem(cle),
      removeItem: (cle: string) => localStorage.removeItem(cle),
      setItem: () => {
        throw new DOMException('plein', 'QuotaExceededError')
      },
    }

    expect(enregistrerResultat(resultat('p1'), creer(plein))).toMatchObject({
      ok: false,
      raison: 'quota',
    })
    expect(localStorage.getItem('undercover:historique')).toBeNull()
  })

  // req: F-001.Req-10
  it('un résultat déjà présent n’est pas réécrit', () => {
    const depot = creer()
    enregistrerResultat(resultat('p1'), depot)
    const ecrire = vi.spyOn(Storage.prototype, 'setItem')

    expect(enregistrerResultat(resultat('p1'), depot)).toEqual({ ok: true })

    expect(ecrire).not.toHaveBeenCalled()
    ecrire.mockRestore()
  })
})
