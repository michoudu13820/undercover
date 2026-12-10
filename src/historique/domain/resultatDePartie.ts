/** Rôles et camps du contrat publié par `partie` (mêmes valeurs que son domaine). */
export type RoleJoueur = 'civil' | 'undercover' | 'mrWhite'
export type CampGagnant = 'civils' | 'infiltres' | 'mrWhite'
/** Rôle spécial (F-007, Cupidon F-011), en plus du camp. */
export type RoleSpecialJoueur = 'fantome' | 'vengeur' | 'justicier' | 'cupidon'

export interface JoueurDuResultat {
  id: string
  nom: string
  role: RoleJoueur
  /** null : survivant. */
  elimineAuTour: number | null
  /** Absent : aucun rôle spécial (résultat d'avant F-007 compris). */
  roleSpecial?: RoleSpecialJoueur
  /** Rôles suivants, avec l'option de cumul seulement (F-012). */
  autresRolesSpeciaux?: readonly RoleSpecialJoueur[]
}

/**
 * Contrat `ResultatDePartie` (F-001 Req-10), publié par `partie` en fin de partie. Les points n'y
 * figurent pas : le barème de `classement` les recalcule à l'affichage.
 */
export interface ResultatDePartie {
  /** Id de la partie : un même résultat n'est jamais enregistré deux fois. */
  id: string
  /** ISO 8601 UTC. */
  date: string
  joueurs: readonly JoueurDuResultat[]
  paire: { motCivils: string; motUndercover: string }
  campGagnant: CampGagnant
  /** parVengeur : par le Vengeur (F-007 Req-7) ; parDestin : lié emporté (Cupidon, F-011). */
  eliminations: readonly { tour: number; joueurId: string; parVengeur?: true; parDestin?: true }[]
  /** Présent seulement en victoire de Mr. White (devinette juste). */
  gagnantMrWhiteId?: string
  /** Option de cumul des rôles spéciaux (F-012), reprise par « Rejouer ». */
  cumulRolesSpeciaux?: true
}

export type Historique = readonly ResultatDePartie[]

/** Les plus anciennes au-delà sont supprimées (F-001 Req-10, TM-12). */
export const MAX_PARTIES_HISTORIQUE = 200

/** Ajoute en fin (du plus ancien au plus récent), sans doublon d'id, en gardant les 200 derniers. */
export function ajouterAHistorique(historique: Historique, resultat: ResultatDePartie): Historique {
  if (historique.some((r) => r.id === resultat.id)) return historique
  return [...historique, resultat].slice(-MAX_PARTIES_HISTORIQUE)
}

/** Ordre d'affichage (F-003 Req-1) : la plus récente d'abord ; l'historique n'est pas modifié. */
export function plusRecentesDAbord(historique: Historique): Historique {
  return [...historique].reverse()
}

type Objet = Record<string, unknown>
const estObjet = (v: unknown): v is Objet =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const estTexte = (v: unknown): v is string => typeof v === 'string'
const estTour = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1
const ROLES: readonly unknown[] = ['civil', 'undercover', 'mrWhite']
const CAMPS: readonly unknown[] = ['civils', 'infiltres', 'mrWhite']
const ROLES_SPECIAUX: readonly unknown[] = ['fantome', 'vengeur', 'justicier', 'cupidon']

const estJoueur = (v: unknown): v is JoueurDuResultat =>
  estObjet(v) &&
  estTexte(v.id) &&
  estTexte(v.nom) &&
  ROLES.includes(v.role) &&
  (v.elimineAuTour === null || estTour(v.elimineAuTour)) &&
  (v.roleSpecial === undefined || ROLES_SPECIAUX.includes(v.roleSpecial)) &&
  (v.autresRolesSpeciaux === undefined ||
    (Array.isArray(v.autresRolesSpeciaux) &&
      v.autresRolesSpeciaux.every((role) => ROLES_SPECIAUX.includes(role))))

function estResultat(v: unknown): v is ResultatDePartie {
  if (!estObjet(v)) return false
  const { joueurs, paire, eliminations } = v
  return (
    estTexte(v.id) &&
    estTexte(v.date) &&
    Array.isArray(joueurs) &&
    joueurs.every(estJoueur) &&
    estObjet(paire) &&
    estTexte(paire.motCivils) &&
    estTexte(paire.motUndercover) &&
    CAMPS.includes(v.campGagnant) &&
    Array.isArray(eliminations) &&
    eliminations.every(
      (e) =>
        estObjet(e) &&
        estTour(e.tour) &&
        estTexte(e.joueurId) &&
        (e.parVengeur === undefined || e.parVengeur === true) &&
        (e.parDestin === undefined || e.parDestin === true),
    ) &&
    (v.campGagnant === 'mrWhite' ? estTexte(v.gagnantMrWhiteId) : true) &&
    (v.cumulRolesSpeciaux === undefined || v.cumulRolesSpeciaux === true)
  )
}

/** Garde écrite à la main (ARCHITECTURE.md, « Validation du stockage »). */
export function estHistorique(valeur: unknown): valeur is Historique {
  return Array.isArray(valeur) && valeur.every(estResultat)
}
