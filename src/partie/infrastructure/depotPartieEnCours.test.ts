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
    { id: 'j1', nom: 'Alice', elimine: false },
    { id: 'j2', nom: 'Bruno', elimine: false },
    { id: 'j3', nom: 'Chloé', elimine: false },
  ],
  [
    { role: 'civil', joueurId: 'j1' },
    { role: 'mrWhite', joueurId: null },
    { role: 'undercover', joueurId: null },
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
    const discussion: Partie = { ...PARTIE, etat: { nom: 'discussion', premier: 1 } }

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
    ['sans cartes', { ...PARTIE, cartes: undefined }],
    ['avec un rôle inconnu', { ...PARTIE, cartes: [{ role: 'espion', joueurId: null }] }],
    [
      'avec un propriétaire de carte invalide',
      { ...PARTIE, cartes: [{ role: 'civil', joueurId: 1 }] },
    ],
    ['avec moins de cartes que de joueurs', { ...PARTIE, cartes: PARTIE.cartes.slice(1) }],
    ['avec un joueur sans nom', { ...PARTIE, joueurs: [{ ...PARTIE.joueurs[0], nom: null }] }],
    ['avec un état inconnu', { ...PARTIE, etat: { nom: 'pause' } }],
    ['avec un premier à parler hors liste', { ...PARTIE, etat: { nom: 'discussion', premier: 3 } }],
    ['avec un tirage non textuel', { ...PARTIE, etat: { nom: 'vote', tirage: 2 } }],
    ['avec un éliminé non textuel', { ...PARTIE, etat: { nom: 'elimination', joueurId: null } }],
    ['avec un vainqueur inconnu', { ...PARTIE, etat: { nom: 'terminee', vainqueur: 'personne' } }],
    [
      'avec un Mr. White gagnant sans identifiant',
      { ...PARTIE, etat: { nom: 'terminee', vainqueur: 'mrWhite' } },
    ],
    ['avec une devinette sans joueur', { ...PARTIE, etat: { nom: 'devinette' } }],
    [
      'avec un joueur courant hors liste',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 3, carte: null, retournee: false } },
    ],
    [
      'avec un joueur courant non entier',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 0.5, carte: null, retournee: false } },
    ],
    [
      'avec retournee non booléen',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 0, carte: 0, retournee: 'oui' } },
    ],
    [
      'avec une carte courante hors du paquet',
      { ...PARTIE, etat: { nom: 'distribution', joueur: 0, carte: 3, retournee: true } },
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
  it('accepte une carte retournée et une partie aux éliminations valides', () => {
    const { depot } = creer()
    const retournee: Partie = {
      ...PARTIE,
      etat: { nom: 'distribution', joueur: 0, carte: 0, retournee: true },
    }
    depot.enregistrer(retournee)
    expect(depot.lire()).toEqual(retournee)
  })

  // req: F-001.Req-11
  it.each<[string, Partie['etat']]>([
    ['vote sans tirage', { nom: 'vote', tirage: null }],
    ['vote avec tirage', { nom: 'vote', tirage: 'j2' }],
    ['élimination', { nom: 'elimination', joueurId: 'j3' }],
    ['fin', { nom: 'terminee', vainqueur: 'infiltres' }],
    ['devinette', { nom: 'devinette', joueurId: 'j2' }],
    ['fin par Mr. White', { nom: 'terminee', vainqueur: 'mrWhite', gagnantId: 'j2' }],
  ])('restitue une partie à l’état %s', (_cas, etat) => {
    const { depot } = creer()
    const partie: Partie = { ...PARTIE, etat }
    depot.enregistrer(partie)
    expect(depot.lire()).toEqual(partie)
  })

  // req: F-001.Req-11
  it('accepte une partie aux éliminations valides', () => {
    const { depot } = creer()
    const avecElimination = { ...PARTIE, tour: 2, eliminations: [{ tour: 1, joueurId: 'j3' }] }
    stocker(avecElimination)

    expect(depot.lire()).toEqual(avecElimination)
  })
})
