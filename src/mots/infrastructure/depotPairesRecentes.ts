import type { DefinitionCle, StockageCleValeur } from '../../partage/stockage/stockageVersionne'

/** F-001 Req-3 : une paire jouée lors des 50 dernières parties n'est pas retirée. */
export const MAX_PAIRES_RECENTES = 50

const estListeIds = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((id) => typeof id === 'string')

const definition: DefinitionCle<string[]> = { cle: 'pairesRecentes', garde: estListeIds }

export interface DepotPairesRecentes {
  /** Identifiants des paires jouées, de la plus ancienne à la plus récente. */
  lire(): string[]
  ajouter(id: string): void
}

export function creerDepotPairesRecentes(stockage: StockageCleValeur): DepotPairesRecentes {
  const lire = (): string[] => {
    const lecture = stockage.lire(definition)
    return lecture.statut === 'present' ? lecture.donnee : []
  }
  return {
    lire,
    ajouter(id) {
      const suivantes = [...lire().filter((existant) => existant !== id), id]
      // Un échec d'écriture est déjà journalisé par le stockage ; il ne bloque pas une partie.
      stockage.ecrire(definition, suivantes.slice(-MAX_PAIRES_RECENTES))
    },
  }
}
