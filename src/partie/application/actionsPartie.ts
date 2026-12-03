import type { Aleatoire } from '../../partage/aleatoire'
import type { Journal } from '../../partage/journal'
import { aLaReprise, transition, type ActionPartie, type Partie } from '../domain/partie'
import type { DepotPartieEnCours } from '../infrastructure/depotPartieEnCours'

export interface DependancesAction {
  depot: Pick<DepotPartieEnCours, 'enregistrer'>
  journal: Journal
  /** Premier à parler, tirage d'égalité. */
  aleatoire: Aleatoire
}

/**
 * Flux d'une partie (ARCHITECTURE.md) : action → transition pure → état enregistré → rendu.
 * Une transition invalide (double tap, carte d'un autre joueur) est refusée et journalisée ;
 * la partie est rendue inchangée.
 */
export function appliquerAction(
  partie: Partie,
  action: ActionPartie,
  { depot, journal, aleatoire }: DependancesAction,
): Partie {
  const resultat = transition(partie, action, aleatoire)
  if (!resultat.ok) {
    journal.erreur({
      operation: 'partie.transition',
      objet: action.type,
      cause: new Error(`transition refusée : ${resultat.raison} (état ${partie.etat.nom})`),
      correlation: partie.id,
    })
    return partie
  }
  // Un échec d'écriture est journalisé par le stockage ; la partie continue en mémoire.
  depot.enregistrer(resultat.partie)
  return resultat.partie
}

/** Reprise à l'ouverture (F-001 Req-11) : la carte éventuellement révélée est masquée et enregistrée. */
export function reprendrePartie(depot: Pick<DepotPartieEnCours, 'lire' | 'enregistrer'>) {
  const enregistree = depot.lire()
  if (!enregistree) return null
  const reprise = aLaReprise(enregistree)
  if (reprise !== enregistree) depot.enregistrer(reprise)
  return reprise
}

/** Abandon (F-001 Req-12) : la partie est effacée, aucun résultat n'est enregistré. */
export function abandonner(depot: Pick<DepotPartieEnCours, 'effacer'>): void {
  depot.effacer()
}
