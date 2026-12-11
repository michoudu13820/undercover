import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import type { Carte } from '../domain/attribution'
import { ROLES, type Joueur, type Role } from '../domain/joueur'
import type { Elimination, EtatPartie, Partie } from '../domain/partie'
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

/**
 * Ex aequo d'un revote en cours (F-019) : absents, ou au moins 2 joueurs en vie distincts, sans
 * tirage ni choix du Justicier en attente.
 */
function estRevote(valeur: Objet, joueurs: readonly Joueur[]): boolean {
  const { revote } = valeur
  if (revote === undefined) return true
  const enVie = (id: unknown) => joueurs.some((joueur) => joueur.id === id && !joueur.elimine)
  return (
    Array.isArray(revote) &&
    revote.length >= 2 &&
    new Set(revote).size === revote.length &&
    revote.every(enVie) &&
    valeur.tirage === null &&
    valeur.exAequo === undefined
  )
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
      return (
        (valeur.tirage === null || estTexte(valeur.tirage)) &&
        (valeur.exAequo === undefined ||
          (Array.isArray(valeur.exAequo) && valeur.exAequo.every(estTexte))) &&
        estRevote(valeur, joueurs)
      )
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
      return lecture.statut === 'present' ? lecture.donnee : null
    },
    enregistrer: (partie) => stockage.ecrire(definition, partie),
    effacer: () => stockage.effacer(definition),
  }
}
