import { describe, expect, it, vi } from 'vitest'
import type { ResultatEcriture } from '../../partage/stockage/stockageVersionne'
import type { EntreeJournal } from '../../partage/journal'
import { unResultat } from '../../test/resultats'
import type { Historique } from '../domain/resultatDePartie'
import type { ListeDeJoueursMemorisee } from '../domain/listeDeJoueursMemorisee'
import { appliquerRenommage } from './appliquerRenommage'

const PLEIN = new DOMException('plein', 'QuotaExceededError')
const ECHEC: ResultatEcriture = { ok: false, raison: 'quota', cause: PLEIN }

/** Dépôts en mémoire ; `echecs` : écritures refusées par le stockage. */
function depots(
  historique: Historique,
  liste: ListeDeJoueursMemorisee,
  echecs: { historique?: boolean; liste?: boolean } = {},
) {
  const etat = { historique, liste }
  const journal = { erreur: vi.fn<(entree: EntreeJournal) => void>() }
  return {
    etat,
    journal,
    deps: {
      historique: {
        lire: () => etat.historique,
        enregistrer: vi.fn((suivant: Historique): ResultatEcriture => {
          if (echecs.historique) return ECHEC
          etat.historique = suivant
          return { ok: true }
        }),
      },
      joueursMemorises: {
        lire: () => etat.liste,
        memoriser: vi.fn((suivante: ListeDeJoueursMemorisee): ResultatEcriture => {
          if (echecs.liste) return ECHEC
          etat.liste = suivante
          return { ok: true }
        }),
        lireReglages: () => null,
        memoriserReglages: () => {},
      },
      journal,
    },
  }
}

const partiesDeMax = (): Historique => [
  unResultat({
    id: 'a',
    joueurs: [
      ['Max', 'civil', null],
      ['Bruno', 'undercover', 1],
    ],
  }),
  unResultat({
    id: 'b',
    joueurs: [
      ['Maxime', 'civil', null],
      ['Bruno', 'undercover', 1],
    ],
  }),
]

describe('appliquerRenommage', () => {
  // req: F-023.Req-2
  // req: F-023.Req-3
  it('écrit l’historique réécrit en une seule écriture, puis la liste mémorisée', () => {
    const { etat, deps } = depots(partiesDeMax(), ['Max', 'Bruno', 'Maxime'])

    expect(appliquerRenommage('max', 'Maxime', deps)).toEqual({
      ok: true,
      modifiees: 1,
      listeEnregistree: true,
    })
    expect(deps.historique.enregistrer).toHaveBeenCalledTimes(1)
    expect(etat.historique.map((r) => r.joueurs[0].nom)).toEqual(['Maxime', 'Maxime'])
    expect(etat.liste).toEqual(['Bruno', 'Maxime'])
  })

  // req: F-023.Req-3
  it('refus « même partie » : rien n’est écrit', () => {
    const historique = [
      unResultat({
        id: 'a',
        date: '2026-12-08T12:00:00.000Z',
        joueurs: [
          ['Max', 'civil', null],
          ['Maxime', 'undercover', 1],
        ],
      }),
    ]
    const { deps } = depots(historique, ['Max'])

    expect(appliquerRenommage('max', 'Maxime', deps)).toEqual({
      ok: false,
      raison: 'memePartie',
      date: '2026-12-08T12:00:00.000Z',
    })
    expect(deps.historique.enregistrer).not.toHaveBeenCalled()
    expect(deps.joueursMemorises.memoriser).not.toHaveBeenCalled()
  })

  // req: F-023.Req-4
  it('historique refusé par le stockage : rien n’est modifié, erreur journalisée sans aucun nom', () => {
    const historique = partiesDeMax()
    const { etat, deps, journal } = depots(historique, ['Max'], { historique: true })

    expect(appliquerRenommage('max', 'Maxime', deps)).toEqual({ ok: false, raison: 'quota' })
    expect(etat.historique).toBe(historique)
    expect(deps.joueursMemorises.memoriser).not.toHaveBeenCalled()
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'historique.renommerJoueur',
      objet: 'historique',
      cause: PLEIN,
      correlation: 'app',
    })
    expect(JSON.stringify(journal.erreur.mock.calls)).not.toMatch(/max/i)
  })

  // req: F-023.Req-4
  it('liste mémorisée refusée : modification gardée, erreur journalisée, issue non bloquante', () => {
    const { etat, deps, journal } = depots(partiesDeMax(), ['Max'], { liste: true })

    expect(appliquerRenommage('max', 'Maxime', deps)).toEqual({
      ok: true,
      modifiees: 1,
      listeEnregistree: false,
    })
    expect(etat.historique[0].joueurs[0].nom).toBe('Maxime')
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'joueurs.renommerMemorises',
      objet: 'joueursMemorises',
      cause: PLEIN,
      correlation: 'app',
    })
    expect(JSON.stringify(journal.erreur.mock.calls)).not.toMatch(/max/i)
  })

  // req: F-023.Req-2
  it('rien à modifier : aucune écriture', () => {
    const { deps } = depots(partiesDeMax(), ['Bruno'])

    expect(appliquerRenommage('max', 'Max', deps)).toEqual({
      ok: true,
      modifiees: 0,
      listeEnregistree: true,
    })
    expect(deps.historique.enregistrer).not.toHaveBeenCalled()
    expect(deps.joueursMemorises.memoriser).not.toHaveBeenCalled()
  })
})
