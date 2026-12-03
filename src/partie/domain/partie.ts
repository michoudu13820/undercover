import type { Carte, MotsDeLaPartie } from './attribution'
import type { Joueur, Role } from './joueur'

/**
 * États persistés d'une partie lancée (F-001, « Workflow ») ; `Preparation` vit dans l'interface,
 * non persistée. Les états suivants (vote, devinette, fin) arrivent avec F-001-3 à F-001-5.
 * Distribution : `carte` = carte choisie par le joueur courant (null avant son choix),
 * `retournee` = face visible.
 */
export type EtatPartie =
  | { nom: 'distribution'; joueur: number; carte: number | null; retournee: boolean }
  | { nom: 'discussion' }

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

export type ActionPartie =
  /** Choisir une carte libre, ou retourner à nouveau la sienne après un masquage automatique. */
  | { type: 'choisirCarte'; carte: number }
  /** Recacher la carte retournée : elle est grisée, au joueur suivant. */
  | { type: 'recacher' }
  /** Page passée en arrière-plan (TM-02) : recacher sans changer de joueur. */
  | { type: 'masquerAutomatiquement' }

export type RaisonRefus = 'etatIncompatible' | 'carteIndisponible'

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

/** Rôle d'un joueur : celui de sa carte, null s'il n'en a pas encore choisi. */
export function roleDe(partie: Partie, joueurId: string): Role | null {
  return partie.cartes.find((carte) => carte.joueurId === joueurId)?.role ?? null
}

const refus = (raison: RaisonRefus): ResultatTransition => ({ ok: false, raison })

/** Transition pure `(partie, action) → partie` ; une transition invalide est refusée. */
export function transition(partie: Partie, action: ActionPartie): ResultatTransition {
  const { etat } = partie
  if (etat.nom !== 'distribution') return refus('etatIncompatible')
  switch (action.type) {
    case 'choisirCarte': {
      if (etat.retournee) return refus('etatIncompatible')
      if (etat.carte !== null) {
        // Après un masquage automatique : seule sa propre carte peut être retournée.
        if (action.carte !== etat.carte) return refus('carteIndisponible')
        return { ok: true, partie: { ...partie, etat: { ...etat, retournee: true } } }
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
      const prochain: EtatPartie =
        suivant < partie.joueurs.length
          ? { nom: 'distribution', joueur: suivant, carte: null, retournee: false }
          : { nom: 'discussion' }
      return { ok: true, partie: { ...partie, etat: prochain } }
    }
    case 'masquerAutomatiquement':
      if (!etat.retournee) return refus('etatIncompatible')
      return { ok: true, partie: { ...partie, etat: { ...etat, retournee: false } } }
  }
}

/** Reprise à l'ouverture : même état, carte éventuelle recachée (F-001 Req-4, Req-11 ; TM-01). */
export function aLaReprise(partie: Partie): Partie {
  const { etat } = partie
  return etat.nom === 'distribution' && etat.retournee
    ? { ...partie, etat: { ...etat, retournee: false } }
    : partie
}
