import { describe, expect, it } from 'vitest'
import { creerPaire, type PaireDeMots } from './paireDeMots'
import {
  CATEGORIES,
  candidatesDuTirage,
  estFiltreActif,
  FILTRE_AUCUN,
  filtrerPaires,
  lireFiltre,
  NIVEAUX,
  raisonTirageImpossible,
  toutesJoueesRecemment,
  type Categorie,
  type Niveau,
} from './filtreDePaires'

const paire = (a: string, b: string, categorie: Categorie, niveau: Niveau): PaireDeMots => ({
  ...creerPaire(a, b),
  categorie,
  niveau,
})

const chatTigre = paire('chat', 'tigre', 'animaux', 'facile')
const hibouChouette = paire('hibou', 'chouette', 'animaux', 'subtil')
const pommePoire = paire('pomme', 'poire', 'nourriture', 'facile')
const lacEtang = paire('lac', 'étang', 'lieux', 'normal')
const banque = [chatTigre, hibouChouette, pommePoire, lacEtang]
const pizza = creerPaire('pizza', 'quiche')
const tata = creerPaire('Tata Jeanne', 'Tonton Paul')
const perso = [pizza, tata]

describe('catégories et niveaux (ADR 004)', () => {
  // req: F-016.Req-1
  it('11 catégories et 3 niveaux, dans l’ordre d’affichage', () => {
    expect(CATEGORIES).toEqual([
      'animaux',
      'nourriture',
      'objets',
      'vetements',
      'transports',
      'lieux',
      'personnages',
      'imaginaire',
      'loisirs',
      'nature',
      'divers',
    ])
    expect(NIVEAUX).toEqual(['facile', 'normal', 'subtil'])
  })
})

describe('filtrerPaires', () => {
  // req: F-016.Req-3
  it('aucun filtre : toutes les paires', () => {
    expect(estFiltreActif(FILTRE_AUCUN)).toBe(false)
    expect(filtrerPaires(banque, FILTRE_AUCUN)).toEqual(banque)
  })

  // req: F-016.Req-3
  it.each([
    ['catégories', { categories: ['animaux'], niveau: null }, [chatTigre, hibouChouette]],
    ['niveau', { categories: CATEGORIES, niveau: 'facile' }, [chatTigre, pommePoire]],
    ['intersection', { categories: ['animaux', 'lieux'], niveau: 'subtil' }, [hibouChouette]],
    ['0 paire', { categories: ['lieux'], niveau: 'facile' }, []],
    ['aucune catégorie', { categories: [], niveau: null }, []],
  ] as const)('filtre actif (%s)', (_cas, filtre, attendues) => {
    expect(estFiltreActif(filtre)).toBe(true)
    expect(filtrerPaires(banque, filtre)).toEqual(attendues)
  })

  // req: F-016.Req-3
  it('une paire sans catégorie ni niveau (perso) ne passe aucun filtre actif', () => {
    expect(filtrerPaires(perso, { categories: CATEGORIES, niveau: 'facile' })).toEqual([])
    expect(filtrerPaires(perso, { categories: ['animaux'], niveau: null })).toEqual([])
  })
})

describe('candidatesDuTirage', () => {
  // req: F-016.Req-3
  // req: F-002.Req-3
  it('aucun filtre : banque puis paires perso, sans doublon', () => {
    const doublon = creerPaire('Tigre', 'Chat')
    const reglages = { filtre: FILTRE_AUCUN, seulementMesPaires: false }

    expect(candidatesDuTirage(banque, [doublon, ...perso], reglages)).toEqual([
      ...banque,
      pizza,
      tata,
    ])
  })

  // req: F-016.Req-3
  it('filtre actif : banque filtrée seule, paires perso exclues', () => {
    const reglages = {
      filtre: { categories: CATEGORIES, niveau: 'subtil' as const },
      seulementMesPaires: false,
    }

    expect(candidatesDuTirage(banque, perso, reglages)).toEqual([hibouChouette])
  })

  // req: F-017.Req-1
  // req: F-017.Req-4
  it('seulement mes paires : paires perso seules, filtre ignoré, même identifiant qu’une paire de la banque', () => {
    const doublon = creerPaire('Tigre', 'Chat')
    const reglages = {
      filtre: { categories: [], niveau: 'subtil' as const },
      seulementMesPaires: true,
    }

    expect(candidatesDuTirage(banque, [doublon, pizza], reglages)).toEqual([doublon, pizza])
  })
})

describe('raisonTirageImpossible', () => {
  // req: F-016.Req-3
  it('aucune catégorie cochée, puis filtre sans paire ; sinon aucune raison', () => {
    const sansCategorie = { filtre: { categories: [], niveau: null }, seulementMesPaires: false }
    const filtre = {
      filtre: { categories: ['lieux'] as Categorie[], niveau: null },
      seulementMesPaires: false,
    }

    expect(raisonTirageImpossible(sansCategorie, 0)).toBe('categoriesAucune')
    expect(raisonTirageImpossible(filtre, 0)).toBe('filtreSansPaire')
    expect(raisonTirageImpossible(filtre, 1)).toBeNull()
    // Sans filtre, un tirage vide relève de F-001 Req-3 (refus au lancement), pas d'une raison.
    expect(
      raisonTirageImpossible({ filtre: FILTRE_AUCUN, seulementMesPaires: false }, 0),
    ).toBeNull()
  })

  // req: F-017.Req-4
  it('seulement mes paires : les filtres ne bloquent jamais', () => {
    expect(
      raisonTirageImpossible(
        { filtre: { categories: [], niveau: null }, seulementMesPaires: true },
        2,
      ),
    ).toBeNull()
  })
})

describe('toutesJoueesRecemment', () => {
  // req: F-017.Req-2
  it('vrai seulement si chaque paire perso est parmi les récentes', () => {
    expect(toutesJoueesRecemment(perso, [pizza.id, tata.id, 'chat|tigre'])).toBe(true)
    expect(toutesJoueesRecemment(perso, [pizza.id])).toBe(false)
    expect(toutesJoueesRecemment([], [])).toBe(false)
  })
})

describe('lireFiltre (réglages mémorisés)', () => {
  // req: F-016.Req-4
  it('champs absents : aucun filtre', () => {
    expect(lireFiltre(undefined, undefined)).toEqual(FILTRE_AUCUN)
  })

  // req: F-016.Req-4
  it('valeurs connues gardées dans l’ordre d’affichage', () => {
    expect(lireFiltre(['lieux', 'animaux'], 'facile')).toEqual({
      categories: ['animaux', 'lieux'],
      niveau: 'facile',
    })
  })

  // req: F-016.Req-4
  it('catégorie inconnue ignorée ; niveau inconnu : tous ; aucune catégorie connue : toutes', () => {
    expect(lireFiltre(['espace', 'animaux'], 'extreme')).toEqual({
      categories: ['animaux'],
      niveau: null,
    })
    expect(lireFiltre(['espace'], undefined)).toEqual(FILTRE_AUCUN)
  })
})
