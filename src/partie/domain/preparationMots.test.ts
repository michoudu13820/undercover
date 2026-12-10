import { describe, expect, it } from 'vitest'
import { CATEGORIES, FILTRE_AUCUN, TIRAGE_PAR_DEFAUT } from '../../mots'
import {
  creerPreparation,
  estModifiee,
  reduirePreparation,
  type ActionPreparation,
  type EtatPreparation,
} from './preparation'

const appliquer = (etat: EtatPreparation, ...actions: ActionPreparation[]) =>
  actions.reduce(reduirePreparation, etat)
const TROIS = ['Alice', 'Bruno', 'Chloé']
const MEMORISES = {
  configuration: { undercover: 1, mrWhite: 0 },
  rolesSpeciaux: null,
  mots: { filtre: { categories: ['animaux'], niveau: 'facile' }, seulementMesPaires: true },
} as const

describe('section « Mots » de la préparation (F-016, F-017)', () => {
  // req: F-016.Req-2
  // req: F-017.Req-1
  it('par défaut : aucun filtre, option « Seulement mes paires » décochée', () => {
    expect(creerPreparation(TROIS).mots).toEqual(TIRAGE_PAR_DEFAUT)
  })

  // req: F-017.Req-3
  // req: F-016.Req-4
  it('reprend l’option et les filtres de la dernière partie lancée', () => {
    expect(creerPreparation(TROIS, MEMORISES).mots).toEqual(MEMORISES.mots)
  })

  // req: F-017.Req-1
  it('la case « Seulement mes paires » se coche et se décoche', () => {
    const cochee = appliquer(creerPreparation(TROIS), { type: 'basculerSeulementMesPaires' })

    expect(cochee.mots.seulementMesPaires).toBe(true)
    expect(appliquer(cochee, { type: 'basculerSeulementMesPaires' }).mots.seulementMesPaires).toBe(
      false,
    )
  })

  // req: F-016.Req-2
  it('une catégorie se décoche et se recoche, ordre d’affichage conservé', () => {
    const sansAnimaux = appliquer(creerPreparation(TROIS), {
      type: 'basculerCategorie',
      categorie: 'animaux',
    })

    expect(sansAnimaux.mots.filtre.categories).toEqual(CATEGORIES.slice(1))
    expect(
      appliquer(sansAnimaux, { type: 'basculerCategorie', categorie: 'animaux' }).mots.filtre
        .categories,
    ).toEqual(CATEGORIES)
  })

  // req: F-016.Req-2
  it('« Tout décocher » puis « Tout cocher »', () => {
    const aucune = appliquer(creerPreparation(TROIS), { type: 'toutesCategories', cochees: false })

    expect(aucune.mots.filtre.categories).toEqual([])
    expect(
      appliquer(aucune, { type: 'toutesCategories', cochees: true }).mots.filtre.categories,
    ).toEqual(CATEGORIES)
  })

  // req: F-016.Req-2
  it('le niveau se choisit, « Tous niveaux » le retire', () => {
    const facile = appliquer(creerPreparation(TROIS), { type: 'choisirNiveau', niveau: 'facile' })

    expect(facile.mots.filtre.niveau).toBe('facile')
    expect(appliquer(facile, { type: 'choisirNiveau', niveau: null }).mots.filtre).toEqual(
      FILTRE_AUCUN,
    )
  })

  // req: F-017.Req-4
  it('cocher l’option conserve les filtres', () => {
    const etat = appliquer(
      creerPreparation(TROIS),
      { type: 'choisirNiveau', niveau: 'subtil' },
      { type: 'basculerSeulementMesPaires' },
      { type: 'basculerSeulementMesPaires' },
    )

    expect(etat.mots.filtre.niveau).toBe('subtil')
  })

  it('les choix de mots survivent à un changement de la liste de joueurs', () => {
    const etat = appliquer(
      creerPreparation(TROIS),
      { type: 'choisirNiveau', niveau: 'normal' },
      { type: 'ajouter', nom: 'David' },
      { type: 'retirer', index: 0 },
    )

    expect(etat.mots.filtre.niveau).toBe('normal')
  })

  it('un choix de mots compte comme une modification (confirmation de « Retour »)', () => {
    const initiale = creerPreparation(TROIS)

    expect(estModifiee(initiale, appliquer(initiale, { type: 'basculerSeulementMesPaires' }))).toBe(
      true,
    )
    expect(
      estModifiee(initiale, appliquer(initiale, { type: 'choisirNiveau', niveau: 'facile' })),
    ).toBe(true)
    expect(
      estModifiee(
        initiale,
        appliquer(initiale, { type: 'basculerCategorie', categorie: 'divers' }),
      ),
    ).toBe(true)
  })
})
