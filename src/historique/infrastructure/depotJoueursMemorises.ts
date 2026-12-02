import type { DefinitionCle, StockageCleValeur } from '../../partage/stockage/stockageVersionne'
import {
  estListeDeJoueursMemorisee,
  type ListeDeJoueursMemorisee,
} from '../domain/listeDeJoueursMemorisee'

const definition: DefinitionCle<ListeDeJoueursMemorisee> = {
  cle: 'joueursMemorises',
  garde: estListeDeJoueursMemorisee,
}

/** Port `DepotJoueursMemorises` (F-001) : écrit au lancement seulement, lu à la préparation. */
export interface DepotJoueursMemorises {
  /** Liste vide si absente ou illisible (mise de côté par le stockage versionné, Req-11). */
  lire(): ListeDeJoueursMemorisee
  /** Remplace la liste précédente. */
  memoriser(joueurs: ListeDeJoueursMemorisee): void
}

export function creerDepotJoueursMemorises(stockage: StockageCleValeur): DepotJoueursMemorises {
  return {
    lire() {
      const lecture = stockage.lire(definition)
      return lecture.statut === 'present' ? lecture.donnee : []
    },
    memoriser(joueurs) {
      // Un échec d'écriture est journalisé par le stockage ; il ne bloque pas le lancement.
      stockage.ecrire(definition, [...joueurs])
    },
  }
}
