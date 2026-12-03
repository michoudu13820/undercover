import { describe, expect, it, vi } from 'vitest'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { nouvellePartie, type Partie } from '../domain/partie'
import { creerDepotPartieEnCours } from './depotPartieEnCours'

const HORODATAGE = '2026-12-02T10:15:30.000Z'
const CLE = 'undercover:partieEnCours'

function creer() {
  const journal = { erreur: vi.fn() }
  const stockage = creerStockageVersionne({
    stockage: localStorage,
    horloge: { maintenant: () => HORODATAGE },
    journal,
  })
  return { depot: creerDepotPartieEnCours(stockage), journal }
}

const PARTIE: Partie = nouvellePartie(
  'p1',
  [
    { id: 'j1', nom: 'Alice', role: 'civil', elimine: false },
    { id: 'j2', nom: 'Bruno', role: 'mrWhite', elimine: false },
    { id: 'j3', nom: 'Chloé', role: 'undercover', elimine: false },
  ],
  { motCivils: 'chat', motUndercover: 'tigre' },
)

/** Écrit une donnée brute sous la clé, enveloppée au schemaVersion 1. */
const stocker = (donnee: unknown) =>
  localStorage.setItem(CLE, JSON.stringify({ schemaVersion: 1, donnee }))

describe('dépôt de la partie en cours (undercover:partieEnCours)', () => {
  // req: F-001.Req-11
  it('restitue la partie enregistrée, à l’identique', () => {
    const { depot } = creer()
    const discussion: Partie = { ...PARTIE, etat: { nom: 'discussion' } }

    expect(depot.enregistrer(PARTIE)).toEqual({ ok: true })
    expect(depot.lire()).toEqual(PARTIE)
    depot.enregistrer(discussion)
    expect(depot.lire()).toEqual(discussion)
  })

  // req: F-001.Req-11
  it('rend null sans erreur quand aucune partie n’est en cours', () => {
    const { depot, journal } = creer()

    expect(depot.lire()).toBeNull()
    expect(journal.erreur).not.toHaveBeenCalled()
  })

  // req: F-001.Req-12
  it('efface la partie en cours', () => {
    const { depot } = creer()
    depot.enregistrer(PARTIE)

    depot.effacer()

    expect(depot.lire()).toBeNull()
    expect(localStorage.getItem(CLE)).toBeNull()
  })

  // req: F-001.Req-11
  it.each([
    ['sans identifiant', { ...PARTIE, id: 3 }],
    ['sans paire', { ...PARTIE, paire: undefined }],
    ['avec un mot non textuel', { ...PARTIE, paire: { motCivils: 'chat', motUndercover: 1 } }],
    ['avec un rôle inconnu', { ...PARTIE, joueurs: [{ ...PARTIE.joueurs[0], role: 'espion' }] }],
    ['avec un joueur sans nom', { ...PARTIE, joueurs: [{ ...PARTIE.joueurs[0], nom: null }] }],
    ['avec un état inconnu', { ...PARTIE, etat: { nom: 'pause' } }],
    [
      'avec un joueur courant hors liste',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 3, revele: false } },
    ],
    [
      'avec un joueur courant non entier',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 0.5, revele: false } },
    ],
    [
      'avec revele non booléen',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 0, revele: 'oui' } },
    ],
    ['avec un tour invalide', { ...PARTIE, tour: 0 }],
    ['avec des éliminations invalides', { ...PARTIE, eliminations: [{ tour: 1 }] }],
    ['qui n’est pas un objet', 'partie'],
  ])('met de côté une partie %s, journalise et rend null', (_cas, donnee) => {
    const { depot, journal } = creer()
    stocker(donnee)

    expect(depot.lire()).toBeNull()
    expect(localStorage.getItem(CLE)).toBeNull()
    expect(localStorage.getItem(`undercover:corrompu:partieEnCours:${HORODATAGE}`)).not.toBeNull()
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'partieEnCours' }),
    )
  })

  // req: F-001.Req-11
  it('accepte une partie aux éliminations valides', () => {
    const { depot } = creer()
    const avecElimination = { ...PARTIE, tour: 2, eliminations: [{ tour: 1, joueurId: 'j3' }] }
    stocker(avecElimination)

    expect(depot.lire()).toEqual(avecElimination)
  })
})
