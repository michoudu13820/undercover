import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Journal } from '../../partage/journal'
import { creerStockageVersionne } from '../../partage/stockage/stockageVersionne'
import { creerDepotJoueursMemorises } from './depotJoueursMemorises'

const HORODATAGE = '2026-12-02T10:00:00.000Z'
let journal: Journal

beforeEach(() => {
  journal = { erreur: vi.fn() }
})

const creer = () =>
  creerDepotJoueursMemorises(
    creerStockageVersionne({
      stockage: localStorage,
      horloge: { maintenant: () => HORODATAGE },
      journal,
    }),
  )

describe('dépôt de la liste de joueurs mémorisée (undercover:joueursMemorises)', () => {
  // req: F-001.Req-1
  it('rend une liste vide quand aucune partie n’a été lancée', () => {
    expect(creer().lire()).toEqual([])
    expect(journal.erreur).not.toHaveBeenCalled()
  })

  // req: F-001.Req-1
  it('mémorise la liste dans son ordre, d’une instance à l’autre, versionnée', () => {
    creer().memoriser(['Alice', 'Bruno', 'Chloé'])

    expect(creer().lire()).toEqual(['Alice', 'Bruno', 'Chloé'])
    expect(JSON.parse(localStorage.getItem('undercover:joueursMemorises')!)).toEqual({
      schemaVersion: 1,
      donnee: ['Alice', 'Bruno', 'Chloé'],
    })
  })

  // req: F-001.Req-1
  it('remplace la liste précédente', () => {
    creer().memoriser(['Alice', 'Bruno', 'Chloé'])
    creer().memoriser(['David', 'Emma', 'Farid'])

    expect(creer().lire()).toEqual(['David', 'Emma', 'Farid'])
  })

  // req: F-023.Req-4
  it('rend l’issue de l’écriture : succès, ou échec typé quand le stockage refuse', () => {
    expect(creer().memoriser(['Alice'])).toEqual({ ok: true })

    const plein = new DOMException('plein', 'QuotaExceededError')
    const ecrire = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw plein
    })
    try {
      expect(creer().memoriser(['Bruno'])).toEqual({ ok: false, raison: 'quota', cause: plein })
    } finally {
      ecrire.mockRestore()
    }
    expect(creer().lire()).toEqual(['Alice'])
  })

  // req: F-001.Req-1
  // req: F-001.Req-11
  it.each([
    ['JSON illisible', '{corrompu'],
    ['pas une liste', JSON.stringify({ schemaVersion: 1, donnee: 'Alice' })],
    ['élément non textuel', JSON.stringify({ schemaVersion: 1, donnee: ['Alice', 42] })],
  ])('rend une liste vide et met la valeur de côté si elle est corrompue (%s)', (_cas, brut) => {
    localStorage.setItem('undercover:joueursMemorises', brut)

    expect(creer().lire()).toEqual([])
    expect(localStorage.getItem(`undercover:corrompu:joueursMemorises:${HORODATAGE}`)).toBe(brut)
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'joueursMemorises' }),
    )
  })
})

describe('réglages de la dernière partie lancée (undercover:reglagesMemorises, audit 2026-12-04)', () => {
  it('absents : null', () => {
    expect(creer().lireReglages()).toBeNull()
  })

  // req: F-012
  it('l’option de cumul est mémorisée ; une valeur invalide est refusée', () => {
    const reglages = {
      undercover: 1,
      mrWhite: 0,
      rolesSpeciaux: ['cupidon', 'vengeur'] as const,
      cumulRolesSpeciaux: true,
    }
    creer().memoriserReglages(reglages)
    expect(creer().lireReglages()).toEqual(reglages)

    localStorage.setItem(
      'undercover:reglagesMemorises',
      JSON.stringify({ schemaVersion: 1, donnee: { ...reglages, cumulRolesSpeciaux: 'oui' } }),
    )
    expect(creer().lireReglages()).toBeNull()
  })

  // req: F-017.Req-3
  // req: F-016.Req-4
  it('l’option « Seulement mes paires », les catégories et le niveau sont mémorisés', () => {
    const reglages = {
      undercover: 1,
      mrWhite: 0,
      rolesSpeciaux: null,
      seulementMesPaires: true,
      categories: ['animaux', 'lieux'],
      niveau: 'facile',
    }
    creer().memoriserReglages(reglages)

    expect(creer().lireReglages()).toEqual(reglages)
  })

  // req: F-016.Req-4
  it('catégorie ou niveau inconnus (version future) : réglages gardés, interprétés par le contexte mots', () => {
    const reglages = {
      undercover: 1,
      mrWhite: 0,
      rolesSpeciaux: null,
      categories: ['espace'],
      niveau: 'extreme',
    }
    localStorage.setItem(
      'undercover:reglagesMemorises',
      JSON.stringify({ schemaVersion: 1, donnee: reglages }),
    )

    expect(creer().lireReglages()).toEqual(reglages)
  })

  // req: F-019.Req-6
  it('l’option « Revote entre les ex aequo » est mémorisée', () => {
    const reglages = {
      undercover: 1,
      mrWhite: 0,
      rolesSpeciaux: null,
      revoteExAequo: true as const,
    }
    creer().memoriserReglages(reglages)

    expect(creer().lireReglages()).toEqual(reglages)
  })

  // req: F-011
  it('Cupidon fait partie des rôles mémorisés', () => {
    const reglages = { undercover: 1, mrWhite: 0, rolesSpeciaux: ['cupidon'] as const }
    creer().memoriserReglages(reglages)

    expect(creer().lireReglages()).toEqual(reglages)
  })

  it('mémorisés d’une instance à l’autre, versionnés', () => {
    const reglages = { undercover: 2, mrWhite: 0, rolesSpeciaux: ['fantome', 'justicier'] as const }
    creer().memoriserReglages(reglages)

    expect(creer().lireReglages()).toEqual(reglages)
    expect(JSON.parse(localStorage.getItem('undercover:reglagesMemorises')!)).toEqual({
      schemaVersion: 1,
      donnee: reglages,
    })
    creer().memoriserReglages({ undercover: 1, mrWhite: 1, rolesSpeciaux: null })
    expect(creer().lireReglages()).toEqual({ undercover: 1, mrWhite: 1, rolesSpeciaux: null })
  })

  it.each([
    ['nombre négatif', { undercover: -1, mrWhite: 0, rolesSpeciaux: null }],
    ['nombre non entier', { undercover: 1.5, mrWhite: 0, rolesSpeciaux: null }],
    ['rôle inconnu', { undercover: 1, mrWhite: 0, rolesSpeciaux: ['sorcière'] }],
    ['rôles absents', { undercover: 1, mrWhite: 0 }],
    ['pas un objet', 'chat'],
    [
      'option « Seulement mes paires » non booléenne',
      { undercover: 1, mrWhite: 0, rolesSpeciaux: null, seulementMesPaires: 'oui' },
    ],
    [
      'catégories non textuelles',
      { undercover: 1, mrWhite: 0, rolesSpeciaux: null, categories: [1] },
    ],
    [
      'catégories pas en liste',
      { undercover: 1, mrWhite: 0, rolesSpeciaux: null, categories: 'animaux' },
    ],
    ['niveau non textuel', { undercover: 1, mrWhite: 0, rolesSpeciaux: null, niveau: 2 }],
    [
      'option de revote autre que vraie',
      { undercover: 1, mrWhite: 0, rolesSpeciaux: null, revoteExAequo: false },
    ],
  ])('corrompus (%s) : null, valeur mise de côté', (_cas, donnee) => {
    // req: F-017.Req-3 (valeur illisible : réglages mis de côté, option décochée)
    localStorage.setItem(
      'undercover:reglagesMemorises',
      JSON.stringify({ schemaVersion: 1, donnee }),
    )

    expect(creer().lireReglages()).toBeNull()
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'reglagesMemorises' }),
    )
  })
})
