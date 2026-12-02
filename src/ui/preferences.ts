import { LANGUES, type Langue } from '../i18n/catalogues'
import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../partage/stockage/stockageVersionne'

export type Theme = 'clair' | 'sombre'

export interface Preferences {
  langue: Langue
  theme: Theme
}

function estPreferences(valeur: unknown): valeur is Preferences {
  if (typeof valeur !== 'object' || valeur === null) return false
  const { langue, theme } = valeur as { langue?: unknown; theme?: unknown }
  return LANGUES.includes(langue as Langue) && (theme === 'clair' || theme === 'sombre')
}

const definitionPreferences: DefinitionCle<Preferences> = {
  cle: 'preferences',
  garde: estPreferences,
}

export function lirePreferences(stockage: StockageCleValeur, parDefaut: Preferences): Preferences {
  const lecture = stockage.lire(definitionPreferences)
  return lecture.statut === 'present' ? lecture.donnee : parDefaut
}

export function ecrirePreferences(
  stockage: StockageCleValeur,
  preferences: Preferences,
): ResultatEcriture {
  return stockage.ecrire(definitionPreferences, preferences)
}
