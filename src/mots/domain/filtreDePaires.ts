import type { PaireDeMots } from './paireDeMots'
import { fusionnerCandidates } from './pairesPerso'

/** F-016 Req-1, ADR 004 : identifiants communs FR / EN, dans l'ordre d'affichage. */
export const CATEGORIES = [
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
] as const
export type Categorie = (typeof CATEGORIES)[number]

export const NIVEAUX = ['facile', 'normal', 'subtil'] as const
export type Niveau = (typeof NIVEAUX)[number]

/** Catégories cochées et niveau choisi (null : tous niveaux). */
export interface FiltreDePaires {
  categories: readonly Categorie[]
  niveau: Niveau | null
}

/** Aucun filtre : toutes les catégories cochées et tous niveaux (F-016 Req-2). */
export const FILTRE_AUCUN: FiltreDePaires = { categories: CATEGORIES, niveau: null }

/** Source du tirage choisie à la préparation (F-016, F-017). */
export interface ReglagesDuTirage {
  filtre: FiltreDePaires
  seulementMesPaires: boolean
}

export const TIRAGE_PAR_DEFAUT: ReglagesDuTirage = {
  filtre: FILTRE_AUCUN,
  seulementMesPaires: false,
}

const estNiveau = (valeur: unknown): valeur is Niveau =>
  (NIVEAUX as readonly unknown[]).includes(valeur)

export function estFiltreActif({ categories, niveau }: FiltreDePaires): boolean {
  return niveau !== null || CATEGORIES.some((categorie) => !categories.includes(categorie))
}

/** Paires de la catégorie cochée et du niveau choisi ; une paire non classée ne passe aucun filtre actif. */
export function filtrerPaires(
  paires: readonly PaireDeMots[],
  filtre: FiltreDePaires,
): PaireDeMots[] {
  if (!estFiltreActif(filtre)) return [...paires]
  return paires.filter(
    ({ categorie, niveau }) =>
      categorie !== undefined &&
      filtre.categories.includes(categorie) &&
      (filtre.niveau === null || niveau === filtre.niveau),
  )
}

/**
 * Candidates du tirage (ADR 004) : paires perso seules (F-017) ; sinon banque filtrée sous filtre
 * actif (paires perso non classées, exclues) ; sinon banque + paires perso (F-002 Req-3).
 */
export function candidatesDuTirage(
  banque: readonly PaireDeMots[],
  perso: readonly PaireDeMots[],
  { filtre, seulementMesPaires }: ReglagesDuTirage,
): PaireDeMots[] {
  if (seulementMesPaires) return [...perso]
  if (estFiltreActif(filtre)) return filtrerPaires(banque, filtre)
  return fusionnerCandidates(banque, perso)
}

export type RaisonTirageImpossible = 'categoriesAucune' | 'filtreSansPaire'

/** Seul un filtre sans paire bloque « Lancer » (F-016 Req-3) ; jamais avec F-017 (filtres ignorés). */
export function raisonTirageImpossible(
  { filtre, seulementMesPaires }: ReglagesDuTirage,
  nbDisponibles: number,
): RaisonTirageImpossible | null {
  if (seulementMesPaires || !estFiltreActif(filtre)) return null
  if (filtre.categories.length === 0) return 'categoriesAucune'
  return nbDisponibles === 0 ? 'filtreSansPaire' : null
}

/** F-017 Req-2 : toutes les paires perso sont parmi les récentes (elles vont revenir). */
export function toutesJoueesRecemment(
  perso: readonly PaireDeMots[],
  idsRecents: readonly string[],
): boolean {
  const recentes = new Set(idsRecents)
  return perso.length > 0 && perso.every((paire) => recentes.has(paire.id))
}

/**
 * Lecture tolérante des réglages mémorisés (F-016 Req-4) : catégorie inconnue ignorée, niveau
 * inconnu = tous ; aucune catégorie connue = toutes.
 */
export function lireFiltre(categories: unknown, niveau: unknown): FiltreDePaires {
  const connues = Array.isArray(categories)
    ? CATEGORIES.filter((categorie) => categories.includes(categorie))
    : []
  return {
    categories: connues.length > 0 ? connues : CATEGORIES,
    niveau: estNiveau(niveau) ? niveau : null,
  }
}
