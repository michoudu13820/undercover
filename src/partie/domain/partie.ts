import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte, MotsDeLaPartie } from './attribution'
import type { Joueur } from './joueur'
import { estJuste, validerDevinette } from './devinette'
import { roleDe, tirerParmi, tirerPremier, vainqueur, type Camp } from './regles'

/**
 * États persistés d'une partie lancée (F-001, « Workflow ») ; `Preparation` vit dans l'interface,
 * non persistée. Le test de victoire n'est pas un état : il se calcule en sortant de l'élimination.
 * - distribution : `carte` = carte choisie par le joueur courant (null avant son choix) ;
 * - discussion : `premier` = index du premier à parler (tiré au début du tour) ;
 * - vote : `tirage` = joueur tiré au sort après « Égalité », en attente de confirmation ;
 * - elimination : rôle de l'éliminé révélé à tous ;
 * - devinette : le Mr. White éliminé tente de deviner le mot des Civils (Req-7) ;
 * - terminee : camp gagnant, ou Mr. White seul (`gagnantId`) après une devinette juste.
 */
export type EtatPartie =
  | { nom: 'distribution'; joueur: number; carte: number | null; retournee: boolean }
  | { nom: 'discussion'; premier: number }
  | { nom: 'vote'; tirage: string | null }
  | { nom: 'elimination'; joueurId: string }
  | { nom: 'devinette'; joueurId: string }
  | { nom: 'terminee'; vainqueur: Camp }
  | { nom: 'terminee'; vainqueur: 'mrWhite'; gagnantId: string }

export interface Elimination {
  tour: number
  joueurId: string
}

export interface Partie {
  /** Identifiant de corrélation du journal (ARCHITECTURE.md, « Journal »). */
  id: string
  /** Dans l'ordre de la liste, qui est l'ordre de parole. */
  joueurs: readonly Joueur[]
  /** Une par joueur ; le rôle d'un joueur est celui de la carte qu'il a choisie. */
  cartes: readonly Carte[]
  paire: MotsDeLaPartie
  etat: EtatPartie
  tour: number
  eliminations: readonly Elimination[]
}

/** Partie à l'état `terminee` : celle dont on publie le résultat. */
export type PartieTerminee = Partie & { etat: Extract<EtatPartie, { nom: 'terminee' }> }
/** Partie encore jouée : tout état sauf `terminee`. */
export type PartieEnJeu = Partie & { etat: Exclude<EtatPartie, { nom: 'terminee' }> }

export type ActionPartie =
  /** Choisir une carte libre, ou retourner à nouveau la sienne après un masquage automatique. */
  | { type: 'choisirCarte'; carte: number }
  /** Recacher la carte retournée : elle est grisée, au joueur suivant. */
  | { type: 'recacher' }
  /** Page passée en arrière-plan (TM-02) : recacher sans changer de joueur. */
  | { type: 'masquerAutomatiquement' }
  | { type: 'passerAuVote' }
  /** « Égalité » : l'éliminé est tiré au sort parmi au moins 2 joueurs en vie. */
  | { type: 'tirerEgalite'; joueurIds: readonly string[] }
  /** NON à la confirmation après un tirage d'égalité : retour au vote. */
  | { type: 'annulerTirage' }
  /** Élimination confirmée par OUI. */
  | { type: 'eliminer'; joueurId: string }
  /** Après l'annonce de l'élimination : devinette (Mr. White) ou test de victoire. */
  | { type: 'continuer' }
  /** Réponse du Mr. White éliminé (Req-7). */
  | { type: 'deviner'; reponse: string }

export type RaisonRefus =
  | 'etatIncompatible'
  | 'carteIndisponible'
  | 'joueurIndisponible'
  | 'egaliteInvalide'
  | 'devinetteInvalide'

export type ResultatTransition = { ok: true; partie: Partie } | { ok: false; raison: RaisonRefus }

export function nouvellePartie(
  id: string,
  joueurs: readonly Joueur[],
  cartes: readonly Carte[],
  paire: MotsDeLaPartie,
): Partie {
  return {
    id,
    joueurs,
    cartes,
    paire,
    etat: { nom: 'distribution', joueur: 0, carte: null, retournee: false },
    tour: 1,
    eliminations: [],
  }
}

/** L'abandon est possible dans tous les états sauf la fin (F-001 Req-12). */
export function peutAbandonner(partie: Partie): boolean {
  return partie.etat.nom !== 'terminee'
}

const refus = (raison: RaisonRefus): ResultatTransition => ({ ok: false, raison })
const vers = (partie: Partie, etat: EtatPartie): ResultatTransition => ({
  ok: true,
  partie: { ...partie, etat },
})

const enVie = (partie: Partie, joueurId: string) =>
  partie.joueurs.some((joueur) => joueur.id === joueurId && !joueur.elimine)

/**
 * Transition pure `(partie, action) → partie` ; l'aléatoire (premier à parler, égalité) est un
 * port injecté. Une transition invalide est refusée.
 */
export function transition(
  partie: Partie,
  action: ActionPartie,
  aleatoire: Aleatoire,
): ResultatTransition {
  const { etat } = partie
  switch (etat.nom) {
    case 'distribution':
      return transitionDistribution(partie, etat, action, aleatoire)
    case 'discussion':
      return action.type === 'passerAuVote'
        ? vers(partie, { nom: 'vote', tirage: null })
        : refus('etatIncompatible')
    case 'vote':
      return transitionVote(partie, etat, action, aleatoire)
    case 'elimination':
      if (action.type !== 'continuer') return refus('etatIncompatible')
      if (roleDe(partie, etat.joueurId) === 'mrWhite') {
        return vers(partie, { nom: 'devinette', joueurId: etat.joueurId })
      }
      return testerVictoire(partie, aleatoire)
    case 'devinette': {
      if (action.type !== 'deviner') return refus('etatIncompatible')
      const devinette = validerDevinette(action.reponse)
      if (!devinette.ok) return refus('devinetteInvalide')
      if (estJuste(devinette.reponse, partie.paire.motCivils)) {
        return vers(partie, { nom: 'terminee', vainqueur: 'mrWhite', gagnantId: etat.joueurId })
      }
      return testerVictoire(partie, aleatoire)
    }
    case 'terminee':
      return refus('etatIncompatible')
  }
}

/** Test de victoire (Req-8) : fin de partie, ou nouveau tour de parole (tour + 1). */
function testerVictoire(partie: Partie, aleatoire: Aleatoire): ResultatTransition {
  const camp = vainqueur(partie)
  if (camp) return vers(partie, { nom: 'terminee', vainqueur: camp })
  return {
    ok: true,
    partie: {
      ...partie,
      tour: partie.tour + 1,
      etat: { nom: 'discussion', premier: tirerPremier(partie, aleatoire) },
    },
  }
}

function transitionDistribution(
  partie: Partie,
  etat: Extract<EtatPartie, { nom: 'distribution' }>,
  action: ActionPartie,
  aleatoire: Aleatoire,
): ResultatTransition {
  switch (action.type) {
    case 'choisirCarte': {
      if (etat.retournee) return refus('etatIncompatible')
      if (etat.carte !== null) {
        // Après un masquage automatique : seule sa propre carte peut être retournée.
        if (action.carte !== etat.carte) return refus('carteIndisponible')
        return vers(partie, { ...etat, retournee: true })
      }
      const choisie = partie.cartes[action.carte]
      if (!choisie || choisie.joueurId !== null) return refus('carteIndisponible')
      const joueurId = partie.joueurs[etat.joueur].id
      return {
        ok: true,
        partie: {
          ...partie,
          cartes: partie.cartes.map((carte, i) =>
            i === action.carte ? { ...carte, joueurId } : carte,
          ),
          etat: { ...etat, carte: action.carte, retournee: true },
        },
      }
    }
    case 'recacher': {
      if (!etat.retournee) return refus('etatIncompatible')
      const suivant = etat.joueur + 1
      return suivant < partie.joueurs.length
        ? vers(partie, { nom: 'distribution', joueur: suivant, carte: null, retournee: false })
        : vers(partie, { nom: 'discussion', premier: tirerPremier(partie, aleatoire) })
    }
    case 'masquerAutomatiquement':
      if (!etat.retournee) return refus('etatIncompatible')
      return vers(partie, { ...etat, retournee: false })
    default:
      return refus('etatIncompatible')
  }
}

function transitionVote(
  partie: Partie,
  etat: Extract<EtatPartie, { nom: 'vote' }>,
  action: ActionPartie,
  aleatoire: Aleatoire,
): ResultatTransition {
  switch (action.type) {
    case 'tirerEgalite': {
      if (etat.tirage !== null) return refus('etatIncompatible')
      const ids = action.joueurIds
      const valide =
        ids.length >= 2 && new Set(ids).size === ids.length && ids.every((id) => enVie(partie, id))
      if (!valide) return refus('egaliteInvalide')
      return vers(partie, { nom: 'vote', tirage: tirerParmi(ids, aleatoire) })
    }
    case 'annulerTirage':
      if (etat.tirage === null) return refus('etatIncompatible')
      return vers(partie, { nom: 'vote', tirage: null })
    case 'eliminer': {
      const { joueurId } = action
      if (!enVie(partie, joueurId)) return refus('joueurIndisponible')
      if (etat.tirage !== null && etat.tirage !== joueurId) return refus('joueurIndisponible')
      return {
        ok: true,
        partie: {
          ...partie,
          joueurs: partie.joueurs.map((joueur) =>
            joueur.id === joueurId ? { ...joueur, elimine: true } : joueur,
          ),
          eliminations: [...partie.eliminations, { tour: partie.tour, joueurId }],
          etat: { nom: 'elimination', joueurId },
        },
      }
    }
    default:
      return refus('etatIncompatible')
  }
}

/** Reprise à l'ouverture : même état, carte éventuelle recachée (F-001 Req-4, Req-11 ; TM-01). */
export function aLaReprise(partie: Partie): Partie {
  const { etat } = partie
  return etat.nom === 'distribution' && etat.retournee
    ? { ...partie, etat: { ...etat, retournee: false } }
    : partie
}
