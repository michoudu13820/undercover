import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import { ROLES, type Joueur } from '../domain/joueur'
import type { Elimination, EtatPartie, Partie } from '../domain/partie'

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
  ROLES.includes(valeur.role as Joueur['role']) &&
  typeof valeur.elimine === 'boolean'

const estElimination = (valeur: unknown): valeur is Elimination =>
  estObjet(valeur) && estEntier(valeur.tour, 1) && estTexte(valeur.joueurId)

function estEtat(valeur: unknown, nbJoueurs: number): valeur is EtatPartie {
  if (!estObjet(valeur)) return false
  if (valeur.nom === 'discussion') return true
  return (
    valeur.nom === 'distribution' &&
    estEntier(valeur.joueur, 0) &&
    valeur.joueur < nbJoueurs &&
    typeof valeur.revele === 'boolean'
  )
}

/** Garde écrite à la main (ARCHITECTURE.md, « Validation du stockage »). */
function estPartie(valeur: unknown): valeur is Partie {
  if (!estObjet(valeur) || !estTexte(valeur.id)) return false
  const { joueurs, paire, eliminations } = valeur
  return (
    Array.isArray(joueurs) &&
    joueurs.every(estJoueur) &&
    estObjet(paire) &&
    estTexte(paire.motCivils) &&
    estTexte(paire.motUndercover) &&
    estEtat(valeur.etat, joueurs.length) &&
    estEntier(valeur.tour, 1) &&
    Array.isArray(eliminations) &&
    eliminations.every(estElimination)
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
