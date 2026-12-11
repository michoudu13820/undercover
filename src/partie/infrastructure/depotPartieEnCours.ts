import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import type { Carte } from '../domain/attribution'
import { ROLES, type Joueur, type Role } from '../domain/joueur'
import type { Elimination, EtatPartie, OrigineDesignation, Partie } from '../domain/partie'
import { ROLES_SPECIAUX, type RoleSpecial } from '../domain/roleSpecial'

type Objet = Record<string, unknown>

const estObjet = (valeur: unknown): valeur is Objet =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur)

const estTexte = (valeur: unknown): valeur is string => typeof valeur === 'string'

const estEntier = (valeur: unknown, minimum: number): valeur is number =>
  Number.isInteger(valeur) && (valeur as number) >= minimum

const estJoueur = (valeur: unknown): valeur is Joueur =>
  estObjet(valeur) &&
  estTexte(valeur.id) &&
  estTexte(valeur.nom) &&
  typeof valeur.elimine === 'boolean'

/** Rôle spécial facultatif (F-007, ADR 002) : absent, ou une valeur connue. */
const estRoleSpecial = (valeur: unknown): valeur is RoleSpecial =>
  ROLES_SPECIAUX.includes(valeur as RoleSpecial)

const estCarte = (valeur: unknown): valeur is Carte =>
  estObjet(valeur) &&
  ROLES.includes(valeur.role as Role) &&
  (valeur.joueurId === null || estTexte(valeur.joueurId)) &&
  (valeur.roleSpecial === undefined || estRoleSpecial(valeur.roleSpecial)) &&
  (valeur.autresRolesSpeciaux === undefined ||
    (Array.isArray(valeur.autresRolesSpeciaux) && valeur.autresRolesSpeciaux.every(estRoleSpecial)))

const estElimination = (valeur: unknown): valeur is Elimination =>
  estObjet(valeur) &&
  estEntier(valeur.tour, 1) &&
  estTexte(valeur.joueurId) &&
  (valeur.parVengeur === undefined || valeur.parVengeur === true) &&
  (valeur.parDestin === undefined || valeur.parDestin === true)

const enVie = (joueurs: readonly Joueur[], id: unknown) =>
  joueurs.some((joueur) => joueur.id === id && !joueur.elimine)

/** Ex aequo d'un revote (F-019) : au moins 2 joueurs en vie distincts. */
const estListeDuRevote = (revote: unknown, joueurs: readonly Joueur[]): revote is string[] =>
  Array.isArray(revote) &&
  revote.length >= 2 &&
  new Set(revote).size === revote.length &&
  revote.every((id) => enVie(joueurs, id))

/**
 * Ex aequo d'un revote en cours (F-019) : absents, ou valides, sans tirage (d'avant F-015) ni choix
 * du Justicier en attente.
 */
function estRevote(valeur: Objet, joueurs: readonly Joueur[]): boolean {
  const { revote } = valeur
  if (revote === undefined) return true
  return (
    estListeDuRevote(revote, joueurs) &&
    (valeur.tirage === undefined || valeur.tirage === null) &&
    valeur.exAequo === undefined
  )
}

const ORIGINES: readonly unknown[] = [
  'vote',
  'revote',
  'tirage',
  'justicier',
] satisfies readonly OrigineDesignation[]

/**
 * Désignation (F-015) : un joueur en vie, une origine connue ; les ex aequo du revote seulement
 * pour l'origine `revote`, désigné compris.
 */
function estDesignation(valeur: Objet, joueurs: readonly Joueur[]): boolean {
  const { joueurId, origine, revote } = valeur
  if (!estTexte(joueurId) || !enVie(joueurs, joueurId) || !ORIGINES.includes(origine)) return false
  return origine === 'revote'
    ? estListeDuRevote(revote, joueurs) && revote.includes(joueurId)
    : revote === undefined
}

/** Une carte par joueur : leur nombre borne à la fois le joueur courant et la carte courante. */
function estEtat(valeur: unknown, joueurs: readonly Joueur[]): valeur is EtatPartie {
  if (!estObjet(valeur)) return false
  const nb = joueurs.length
  const indice = (v: unknown) => estEntier(v, 0) && v < nb
  switch (valeur.nom) {
    case 'distribution':
      return (
        indice(valeur.joueur) &&
        (valeur.carte === null || indice(valeur.carte)) &&
        typeof valeur.retournee === 'boolean'
      )
    case 'discussion':
      return indice(valeur.premier)
    case 'vote':
      // `tirage` : partie d'avant F-015 (null, ou tiré au sort en attente : un joueur en vie).
      return (
        (valeur.tirage === undefined ||
          valeur.tirage === null ||
          (estTexte(valeur.tirage) && enVie(joueurs, valeur.tirage))) &&
        (valeur.exAequo === undefined ||
          (Array.isArray(valeur.exAequo) && valeur.exAequo.every(estTexte))) &&
        estRevote(valeur, joueurs)
      )
    case 'designation':
      return estDesignation(valeur, joueurs)
    case 'vengeance':
      return estTexte(valeur.vengeurId)
    case 'elimination':
    case 'devinette':
      return estTexte(valeur.joueurId)
    case 'terminee':
      return (
        valeur.vainqueur === 'civils' ||
        valeur.vainqueur === 'infiltres' ||
        (valeur.vainqueur === 'mrWhite' && estTexte(valeur.gagnantId))
      )
    default:
      return false
  }
}

/** Garde écrite à la main (ARCHITECTURE.md, « Validation du stockage »). */
function estPartie(valeur: unknown): valeur is Partie {
  if (!estObjet(valeur) || !estTexte(valeur.id)) return false
  const { joueurs, cartes, paire, eliminations } = valeur
  return (
    Array.isArray(joueurs) &&
    joueurs.every(estJoueur) &&
    Array.isArray(cartes) &&
    cartes.length === joueurs.length &&
    cartes.every(estCarte) &&
    estObjet(paire) &&
    estTexte(paire.motCivils) &&
    estTexte(paire.motUndercover) &&
    estEtat(valeur.etat, joueurs) &&
    estEntier(valeur.tour, 1) &&
    Array.isArray(eliminations) &&
    eliminations.every(estElimination) &&
    (valeur.rolesSpeciaux === undefined ||
      (Array.isArray(valeur.rolesSpeciaux) && valeur.rolesSpeciaux.every(estRoleSpecial))) &&
    (valeur.justicierRevele === undefined || typeof valeur.justicierRevele === 'boolean') &&
    (valeur.ordreDistribution === undefined ||
      estPermutation(valeur.ordreDistribution, joueurs.length)) &&
    (valeur.cumulRolesSpeciaux === undefined || valeur.cumulRolesSpeciaux === true) &&
    (valeur.revoteExAequo === undefined || valeur.revoteExAequo === true)
  )
}

/** Ordre de distribution (F-010) : chaque indice de joueur, une seule fois. */
function estPermutation(valeur: unknown, nb: number): boolean {
  return (
    Array.isArray(valeur) &&
    valeur.length === nb &&
    valeur.every((v) => estEntier(v, 0) && v < nb) &&
    new Set(valeur).size === nb
  )
}

const definition: DefinitionCle<Partie> = { cle: 'partieEnCours', garde: estPartie }

/**
 * Lecture tolérante d'une partie d'avant F-015 : le vote portait `tirage` (null, ou tiré au sort en
 * attente de confirmation). Le tiré au sort est repris sur sa désignation (origine `tirage`).
 */
function aLaVersionCourante(partie: Partie): Partie {
  const { etat } = partie
  if (etat.nom !== 'vote' || !('tirage' in etat)) return partie
  const { tirage, ...vote } = etat as typeof etat & { tirage: string | null }
  return {
    ...partie,
    etat: tirage === null ? vote : { nom: 'designation', joueurId: tirage, origine: 'tirage' },
  }
}

/** Port `DepotPartieEnCours` (F-001 Req-11) : écriture synchrone à chaque transition. */
export interface DepotPartieEnCours {
  /** null si aucune partie, ou donnée illisible (mise de côté par le stockage versionné). */
  lire(): Partie | null
  enregistrer(partie: Partie): ResultatEcriture
  effacer(): void
}

export function creerDepotPartieEnCours(stockage: StockageCleValeur): DepotPartieEnCours {
  return {
    lire() {
      const lecture = stockage.lire(definition)
      return lecture.statut === 'present' ? aLaVersionCourante(lecture.donnee) : null
    },
    enregistrer: (partie) => stockage.ecrire(definition, partie),
    effacer: () => stockage.effacer(definition),
  }
}
