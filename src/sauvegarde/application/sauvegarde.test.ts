import { describe, expect, it, vi } from 'vitest'
import type { ResultatDePartie } from '../../historique'
import type { PaireDeMots } from '../../mots'
import { creerPaire } from '../../mots/domain/paireDeMots'
import type { ResultatEcriture } from '../../partage/stockage/stockageVersionne'
import { unResultat } from '../../test/resultats'
import { exporterDonnees, importerDonnees } from './sauvegarde'

function depots(
  historique: ResultatDePartie[] = [],
  paires: PaireDeMots[] = [],
  ecriture: ResultatEcriture = { ok: true },
) {
  return {
    historique: {
      lire: () => historique,
      enregistrer: vi.fn((): ResultatEcriture => ecriture),
    },
    pairesPerso: { lire: () => paires, enregistrer: vi.fn((): ResultatEcriture => ecriture) },
  }
}

describe('exporter et importer', () => {
  // req: NF-005.Req-1
  it('exporte un fichier daté contenant historique et paires perso', () => {
    const d = depots([unResultat()], [creerPaire('pizza', 'quiche')])

    const fichier = exporterDonnees({
      ...d,
      horloge: { maintenant: () => '2026-12-04T09:00:00.000Z' },
    })

    expect(fichier.nom).toBe('undercover-sauvegarde-2026-12-04.json')
    expect(JSON.parse(fichier.contenu)).toMatchObject({
      format: 'undercover-sauvegarde',
      version: 1,
      historique: [{ id: 'p1' }],
      pairesPerso: [{ id: 'pizza|quiche' }],
    })
  })

  // req: NF-005.Req-2
  it('importe : fusionne puis enregistre les deux dépôts, rend le nombre d’ajouts', () => {
    const source = depots(
      [unResultat({ id: 'x', date: '2026-12-01T10:00:00.000Z' })],
      [creerPaire('pizza', 'quiche')],
    )
    const texte = exporterDonnees({
      ...source,
      horloge: { maintenant: () => '2026-12-04T09:00:00.000Z' },
    }).contenu
    const cible = depots([unResultat({ id: 'y' })])

    expect(importerDonnees(texte, cible)).toEqual({ ok: true, parties: 1, paires: 1 })
    expect(cible.historique.enregistrer).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'x' }),
      expect.objectContaining({ id: 'y' }),
    ])
    expect(cible.pairesPerso.enregistrer).toHaveBeenCalledWith([creerPaire('pizza', 'quiche')])
  })

  // req: NF-005.Req-2
  it('fichier invalide : refus « invalide », rien n’est écrit', () => {
    const cible = depots()

    expect(importerDonnees('{}', cible)).toEqual({ ok: false, raison: 'invalide' })
    expect(cible.historique.enregistrer).not.toHaveBeenCalled()
    expect(cible.pairesPerso.enregistrer).not.toHaveBeenCalled()
  })

  // req: NF-005.Req-2
  it('écriture refusée : la raison du stockage est rendue', () => {
    const texte = exporterDonnees({
      ...depots([unResultat()]),
      horloge: { maintenant: () => '2026-12-04T09:00:00.000Z' },
    }).contenu
    const cible = depots([], [], { ok: false, raison: 'quota', cause: new Error('plein') })

    expect(importerDonnees(texte, cible)).toEqual({ ok: false, raison: 'quota' })
  })
})
