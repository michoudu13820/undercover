import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import {
  estListeDeJoueursMemorisee,
  type ListeDeJoueursMemorisee,
} from '../domain/listeDeJoueursMemorisee'
import { estReglagesMemorises, type ReglagesMemorises } from '../domain/reglagesMemorises'

const definition: DefinitionCle<ListeDeJoueursMemorisee> = {
  cle: 'joueursMemorises',
  garde: estListeDeJoueursMemorisee,
}

const definitionReglages: DefinitionCle<ReglagesMemorises> = {
  cle: 'reglagesMemorises',
  garde: estReglagesMemorises,
}

/** Port `DepotJoueursMemorises` (F-001) : écrit au lancement seulement, lu à la préparation. */
export interface DepotJoueursMemorises {
  /** Liste vide si absente ou illisible (mise de côté par le stockage versionné, Req-11). */
  lire(): ListeDeJoueursMemorisee
  /** Remplace la liste précédente ; échec typé (`quota`) si le stockage refuse l'écriture. */
  memoriser(joueurs: ListeDeJoueursMemorisee): ResultatEcriture
  /** Réglages de la dernière partie lancée ; null si absents ou illisibles. */
  lireReglages(): ReglagesMemorises | null
  /** Remplace les réglages précédents. */
  memoriserReglages(reglages: ReglagesMemorises): void
}

export function creerDepotJoueursMemorises(stockage: StockageCleValeur): DepotJoueursMemorises {
  return {
    lire() {
      const lecture = stockage.lire(definition)
      return lecture.statut === 'present' ? lecture.donnee : []
    },
    memoriser(joueurs) {
      // Un échec d'écriture est journalisé par le stockage ; il ne bloque pas le lancement.
      return stockage.ecrire(definition, [...joueurs])
    },
    lireReglages() {
      const lecture = stockage.lire(definitionReglages)
      return lecture.statut === 'present' ? lecture.donnee : null
    },
    memoriserReglages(reglages) {
      stockage.ecrire(definitionReglages, reglages)
    },
  }
}
