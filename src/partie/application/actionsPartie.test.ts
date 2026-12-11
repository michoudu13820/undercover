import { describe, expect, it, vi } from 'vitest'
import type { EntreeJournal } from '../../partage/journal'
import { nouvellePartie, type Partie } from '../domain/partie'
import { abandonner, appliquerAction, reprendrePartie } from './actionsPartie'

const PARTIE = nouvellePartie(
  'p-42',
  [
    { id: 'j1', nom: 'Alice', elimine: false },
    { id: 'j2', nom: 'Bruno', elimine: false },
    { id: 'j3', nom: 'Chloé', elimine: false },
  ],
  [
    { role: 'civil', joueurId: null },
    { role: 'mrWhite', joueurId: null },
    { role: 'undercover', joueurId: null },
  ],
  { motCivils: 'chat', motUndercover: 'tigre' },
)

function depotEnMemoire(initiale: Partie | null = null) {
  let courante = initiale
  return {
    lire: vi.fn(() => courante),
    enregistrer: vi.fn((partie: Partie) => {
      courante = partie
      return { ok: true as const }
    }),
    effacer: vi.fn(() => {
      courante = null
    }),
  }
}

const journal = () => ({ erreur: vi.fn<(entree: EntreeJournal) => void>() })

describe('actions sur la partie en cours', () => {
  // req: F-001.Req-4
  // req: F-001.Req-11
  it('applique une transition valide et l’enregistre avant de la rendre', () => {
    const depot = depotEnMemoire(PARTIE)

    const suivante = appliquerAction(
      PARTIE,
      { type: 'choisirCarte', carte: 0 },
      {
        depot,
        journal: journal(),
        aleatoire: { suivant: () => 0 },
      },
    )

    expect(suivante.etat).toEqual({ nom: 'distribution', joueur: 0, carte: 0, retournee: true })
    expect(depot.enregistrer).toHaveBeenCalledWith(suivante)
  })

  // req: F-001.Req-4
  it('refuse une transition invalide : partie inchangée, rien enregistré, refus journalisé', () => {
    const depot = depotEnMemoire(PARTIE)
    const trace = journal()

    const resultat = appliquerAction(
      PARTIE,
      { type: 'recacher' },
      {
        depot,
        journal: trace,
        aleatoire: { suivant: () => 0 },
      },
    )

    expect(resultat).toBe(PARTIE)
    expect(depot.enregistrer).not.toHaveBeenCalled()
    expect(trace.erreur).toHaveBeenCalledTimes(1)
    const [entree] = trace.erreur.mock.calls[0]
    expect(entree).toMatchObject({
      operation: 'partie.transition',
      objet: 'recacher',
      correlation: 'p-42',
    })
    expect(entree.cause).toBeInstanceOf(Error)
    expect(String((entree.cause as Error).message)).toContain('etatIncompatible')
    // Aucune donnée personnelle ni mot dans la trace.
    expect(JSON.stringify(entree) + (entree.cause as Error).message).not.toMatch(/Alice|chat|tigre/)
  })

  // req: F-001.Req-6
  it('transmet l’aléatoire injecté aux transitions (tirage d’égalité)', () => {
    const vote: Partie = { ...PARTIE, etat: { nom: 'vote' } }
    const depot = depotEnMemoire(vote)

    const tiree = appliquerAction(
      vote,
      { type: 'tirerEgalite', joueurIds: ['j1', 'j3'] },
      { depot, journal: journal(), aleatoire: { suivant: () => 0.9 } },
    )

    expect(tiree.etat).toEqual({ nom: 'designation', joueurId: 'j3', origine: 'tirage' })
  })

  // req: F-001.Req-11
  it('reprend la partie enregistrée, carte masquée, et enregistre ce masquage', () => {
    const revelee: Partie = {
      ...PARTIE,
      etat: { nom: 'distribution', joueur: 1, carte: 2, retournee: true },
    }
    const depot = depotEnMemoire(revelee)

    const reprise = reprendrePartie(depot)

    expect(reprise?.etat).toEqual({ nom: 'distribution', joueur: 1, carte: 2, retournee: false })
    expect(depot.enregistrer).toHaveBeenCalledWith(reprise)
  })

  // req: F-001.Req-11
  it('reprend sans réécrire une partie déjà masquée, et rend null sans partie en cours', () => {
    const depot = depotEnMemoire(PARTIE)

    expect(reprendrePartie(depot)).toBe(PARTIE)
    expect(depot.enregistrer).not.toHaveBeenCalled()
    expect(reprendrePartie(depotEnMemoire())).toBeNull()
  })

  // req: F-001.Req-12
  it('abandonner efface la partie en cours', () => {
    const depot = depotEnMemoire(PARTIE)

    abandonner(depot)

    expect(depot.effacer).toHaveBeenCalled()
    expect(depot.lire()).toBeNull()
  })
})
