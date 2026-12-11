import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import { choisirPaire } from './banqueDeMots'
import { creerPaire } from './paireDeMots'

const aleatoireFixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })

const chatTigre = creerPaire('chat', 'tigre')
const merOcean = creerPaire('mer', 'océan')
const pommePoire = creerPaire('pomme', 'poire')
const candidates = [chatTigre, merOcean, pommePoire]

describe('choisirPaire', () => {
  // req: F-001.Req-3
  it('choisit la paire via le port Aleatoire parmi les candidates', () => {
    expect(choisirPaire(candidates, [], aleatoireFixe(0))).toEqual({ ok: true, paire: chatTigre })
    expect(choisirPaire(candidates, [], aleatoireFixe(0.99))).toEqual({
      ok: true,
      paire: pommePoire,
    })
  })

  // req: F-001.Req-3
  it('ne tire jamais une paire jouée récemment tant que d’autres restent disponibles', () => {
    const recentes = [chatTigre.id, pommePoire.id]

    for (const valeur of [0, 0.5, 0.99]) {
      expect(choisirPaire(candidates, recentes, aleatoireFixe(valeur))).toEqual({
        ok: true,
        paire: merOcean,
      })
    }
  })

  // req: F-001.Req-3
  it('tire parmi toutes les paires quand toutes ont été jouées récemment', () => {
    const recentes = candidates.map((p) => p.id)

    expect(choisirPaire(candidates, recentes, aleatoireFixe(0.99))).toEqual({
      ok: true,
      paire: pommePoire,
    })
  })

  // req: F-001.Req-3
  it('échoue sous une forme typée quand aucune paire n’est candidate', () => {
    expect(choisirPaire([], [], aleatoireFixe(0))).toEqual({ ok: false, raison: 'aucune-paire' })
  })
})
