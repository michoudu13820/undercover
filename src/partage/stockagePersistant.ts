import { CORRELATION_HORS_PARTIE, type Journal } from './journal'

/**
 * Port `StockagePersistant` (NF-003) : demande au navigateur de ne pas effacer le stockage local
 * de lui-même. Adaptateur sur `navigator.storage`, câblé dans main.tsx ; inerte en test.
 */
export interface StockagePersistant {
  /** Ne rejette jamais : un refus ou une erreur laisse le jeu continuer. */
  demander(): Promise<void>
  /**
   * Stockage déjà protégé par le navigateur (F-024 Req-4) ; `null` = inconnu (API absente ou
   * erreur, journalisée). Ne rejette jamais.
   */
  estPersistant(): Promise<boolean | null>
}

export const stockagePersistantInerte: StockagePersistant = {
  demander: async () => {},
  estPersistant: async () => null,
}

/** Sous-ensemble de `StorageManager` utilisé ; méthodes absentes sur les navigateurs anciens. */
export interface ApiStockage {
  persisted?: () => Promise<boolean>
  persist?: () => Promise<boolean>
}

export function creerStockagePersistant(
  storage: ApiStockage | undefined,
  journal: Journal,
): StockagePersistant {
  return {
    async demander() {
      if (!storage?.persist || !storage.persisted) return
      try {
        if (!(await storage.persisted())) await storage.persist()
      } catch (cause) {
        journal.erreur({
          operation: 'stockage.persister',
          objet: 'stockage',
          cause,
          correlation: CORRELATION_HORS_PARTIE,
        })
      }
    },
    async estPersistant() {
      if (!storage?.persisted) return null
      try {
        return await storage.persisted()
      } catch (cause) {
        journal.erreur({
          operation: 'stockage.lirePersistance',
          objet: 'stockage',
          cause,
          correlation: CORRELATION_HORS_PARTIE,
        })
        return null
      }
    },
  }
}
