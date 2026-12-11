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

describe('ordre de distribution (F-010)', () => {
  // req: F-010
  it('restitue l’ordre de distribution tiré', () => {
    const { depot } = creer()
    const partie: Partie = { ...PARTIE, ordreDistribution: [2, 0, 1] }
    depot.enregistrer(partie)
    expect(depot.lire()).toEqual(partie)
  })

  // req: F-010
  it.each([
    ['avec un doublon', [0, 0, 1]],
    ['trop court', [0, 1]],
    ['hors liste', [0, 1, 3]],
    ['non entier', [0, 1, 1.5]],
    ['qui n’est pas une liste', '012'],
  ])('met de côté un ordre de distribution %s', (_cas, ordreDistribution) => {
    const { depot } = creer()
    stocker({ ...PARTIE, ordreDistribution })
    expect(depot.lire()).toBeNull()
  })
})

describe('partie en cours avec rôles spéciaux (F-007)', () => {
  const AVEC_ROLES: Partie = {
    ...PARTIE,
    cartes: [
      { role: 'civil', joueurId: 'j1', roleSpecial: 'vengeur' },
      { role: 'mrWhite', joueurId: 'j2', roleSpecial: 'fantome' },
      { role: 'undercover', joueurId: 'j3', roleSpecial: 'justicier' },
    ],
    rolesSpeciaux: ['fantome', 'vengeur', 'justicier'],
    justicierRevele: true,
    eliminations: [
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j2', parVengeur: true },
    ],
  }

  // req: F-007.Req-10
  it.each([
    ['choix du Justicier', { nom: 'vote', tirage: null, exAequo: ['j1', 'j3'] }],
    ['vengeance', { nom: 'vengeance', vengeurId: 'j1' }],
  ] as const)('restitue à l’identique une partie au %s', (_cas, etat) => {
    const { depot } = creer()
    const partie: Partie = { ...AVEC_ROLES, etat }

    depot.enregistrer(partie)

    expect(depot.lire()).toEqual(partie)
  })

  // req: F-011
  it('restitue à l’identique une partie avec Cupidon, à l’élimination d’un lié emporté', () => {
    const { depot } = creer()
    const partie: Partie = {
      ...AVEC_ROLES,
      cartes: [
        { role: 'civil', joueurId: 'j1', roleSpecial: 'cupidon' },
        { role: 'mrWhite', joueurId: 'j2', roleSpecial: 'cupidon' },
        { role: 'undercover', joueurId: 'j3' },
      ],
      rolesSpeciaux: ['cupidon'],
      eliminations: [
        { tour: 1, joueurId: 'j1' },
        { tour: 1, joueurId: 'j2', parDestin: true },
      ],
      etat: { nom: 'elimination', joueurId: 'j2' },
    }

    depot.enregistrer(partie)

    expect(depot.lire()).toEqual(partie)
  })

  // req: F-012
  it('restitue à l’identique une partie aux rôles cumulés', () => {
    const { depot } = creer()
    const partie: Partie = {
      ...AVEC_ROLES,
      cartes: [
        { role: 'civil', joueurId: 'j1', roleSpecial: 'vengeur', autresRolesSpeciaux: ['cupidon'] },
        { role: 'mrWhite', joueurId: 'j2', roleSpecial: 'cupidon' },
        { role: 'undercover', joueurId: 'j3' },
      ],
      cumulRolesSpeciaux: true,
    }

    depot.enregistrer(partie)

    expect(depot.lire()).toEqual(partie)
  })

  // req: F-007.Req-10
  it('lit une partie enregistrée avant F-007, sans rôle spécial', () => {
    const { depot } = creer()
    stocker(PARTIE)

    expect(depot.lire()).toEqual(PARTIE)
  })

  // req: F-007.Req-10
  it.each([
    [
      'rôle spécial inconnu',
      {
        ...AVEC_ROLES,
        cartes: [
          { role: 'civil', joueurId: 'j1', roleSpecial: 'sorcier' },
          ...AVEC_ROLES.cartes.slice(1),
        ],
      },
    ],
    ['rôles retenus invalides', { ...AVEC_ROLES, rolesSpeciaux: ['sorcier'] }],
    ['Justicier révélé invalide', { ...AVEC_ROLES, justicierRevele: 'oui' }],
    [
      'marque du Vengeur invalide',
      { ...AVEC_ROLES, eliminations: [{ tour: 1, joueurId: 'j1', parVengeur: 1 }] },
    ],
    [
      'rôle cumulé inconnu',
      {
        ...AVEC_ROLES,
        cartes: [
          { role: 'civil', joueurId: 'j1', autresRolesSpeciaux: ['sorcier'] },
          ...AVEC_ROLES.cartes.slice(1),
        ],
      },
    ],
    ['option de cumul invalide', { ...AVEC_ROLES, cumulRolesSpeciaux: false }],
    [
      'marque du destin invalide',
      { ...AVEC_ROLES, eliminations: [{ tour: 1, joueurId: 'j1', parDestin: 'oui' }] },
    ],
    ['ex aequo invalides', { ...AVEC_ROLES, etat: { nom: 'vote', tirage: null, exAequo: 'j1' } }],
    ['vengeance sans Vengeur', { ...AVEC_ROLES, etat: { nom: 'vengeance' } }],
  ])('met de côté une partie illisible (%s)', (_cas, donnee) => {
    const { depot } = creer()
    stocker(donnee)

    expect(depot.lire()).toBeNull()
  })
})

describe('partie en cours avec le revote entre les ex aequo (F-019)', () => {
  const AU_REVOTE: Partie = {
    ...PARTIE,
    revoteExAequo: true,
    etat: { nom: 'vote', tirage: null, revote: ['j1', 'j3'] },
  }

  // req: F-019.Req-2
  it('restitue à l’identique une partie au revote, mêmes ex aequo', () => {
    const { depot } = creer()

    depot.enregistrer(AU_REVOTE)

    expect(depot.lire()).toEqual(AU_REVOTE)
  })

  // req: F-019.Req-1
  it('lit une partie enregistrée avant F-019, sans l’option', () => {
    const { depot } = creer()
    stocker(PARTIE)

    expect(depot.lire()).not.toHaveProperty('revoteExAequo')
  })

  // req: F-019.Req-2
  it.each([
    ['option invalide', { ...AU_REVOTE, revoteExAequo: false }],
    ['ex aequo du revote non listés', { ...AU_REVOTE, etat: { ...AU_REVOTE.etat, revote: 'j1' } }],
    [
      'ex aequo du revote inconnu',
      { ...AU_REVOTE, etat: { nom: 'vote', tirage: null, revote: ['j1', 'j9'] } },
    ],
    [
      'ex aequo du revote éliminé',
      {
        ...AU_REVOTE,
        joueurs: AU_REVOTE.joueurs.map((j) => (j.id === 'j1' ? { ...j, elimine: true } : j)),
      },
    ],
    [
      'revote d’un seul ex aequo',
      { ...AU_REVOTE, etat: { nom: 'vote', tirage: null, revote: ['j1'] } },
    ],
    [
      'revote et tirage à la fois',
      { ...AU_REVOTE, etat: { nom: 'vote', tirage: 'j1', revote: ['j1', 'j3'] } },
    ],
    [
      'revote et choix du Justicier à la fois',
      { ...AU_REVOTE, etat: { nom: 'vote', tirage: null, exAequo: ['j1'], revote: ['j1', 'j3'] } },
    ],
  ])('met de côté une partie illisible (%s)', (_cas, donnee) => {
    const { depot } = creer()
    stocker(donnee)

    expect(depot.lire()).toBeNull()
  })
})
