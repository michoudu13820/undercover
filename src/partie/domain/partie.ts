import type { MotsDeLaPartie } from './attribution'
import type { Joueur } from './joueur'

/**
 * États persistés d'une partie lancée (F-001, « Workflow ») ; `Preparation` vit dans l'interface,
 * non persistée. Les états suivants (vote, devinette, fin) arrivent avec F-001-3 à F-001-5.
 */
export type EtatPartie =
  { nom: 'distribution'; joueur: number; revele: boolean } | { nom: 'discussion' }

export interface Elimination {
  tour: number
  joueurId: string
}

export interface Partie {
  /** Identifiant de corrélation du journal (ARCHITECTURE.md, « Journal »). */
  id: string
  /** Dans l'ordre de la liste, qui est l'ordre de parole. */
  joueurs: readonly Joueur[]
  paire: MotsDeLaPartie
  etat: EtatPartie
  tour: number
  eliminations: readonly Elimination[]
}

export type ActionPartie =
  | { type: 'reveler'; joueur: number }
  | { type: 'masquer' }
  /** Page passée en arrière-plan pendant une révélation (TM-02) : masquer sans changer de joueur. */
  | { type: 'masquerAutomatiquement' }

export type RaisonRefus = 'etatIncompatible' | 'pasSonTour'

export type ResultatTransition = { ok: true; partie: Partie } | { ok: false; raison: RaisonRefus }

export function nouvellePartie(
  id: string,
  joueurs: readonly Joueur[],
  paire: MotsDeLaPartie,
): Partie {
  return {
    id,
    joueurs,
    paire,
    etat: { nom: 'distribution', joueur: 0, revele: false },
    tour: 1,
    eliminations: [],
  }
}

const refus = (raison: RaisonRefus): ResultatTransition => ({ ok: false, raison })
const avec = (partie: Partie, etat: EtatPartie): ResultatTransition => ({
  ok: true,
  partie: { ...partie, etat },
})

/** Transition pure `(partie, action) → partie` ; une transition invalide est refusée. */
export function transition(partie: Partie, action: ActionPartie): ResultatTransition {
  const { etat } = partie
  if (etat.nom !== 'distribution') return refus('etatIncompatible')
  switch (action.type) {
    case 'reveler':
      if (etat.revele) return refus('etatIncompatible')
      if (action.joueur !== etat.joueur) return refus('pasSonTour')
      return avec(partie, { ...etat, revele: true })
    case 'masquer': {
      if (!etat.revele) return refus('etatIncompatible')
      const suivant = etat.joueur + 1
      return suivant < partie.joueurs.length
        ? avec(partie, { nom: 'distribution', joueur: suivant, revele: false })
        : avec(partie, { nom: 'discussion' })
    }
    case 'masquerAutomatiquement':
      if (!etat.revele) return refus('etatIncompatible')
      return avec(partie, { ...etat, revele: false })
  }
}

/** Reprise à l'ouverture : même état, carte éventuelle masquée (F-001 Req-4, Req-11 ; TM-01). */
export function aLaReprise(partie: Partie): Partie {
  const { etat } = partie
  return etat.nom === 'distribution' && etat.revele
    ? { ...partie, etat: { ...etat, revele: false } }
    : partie
}
