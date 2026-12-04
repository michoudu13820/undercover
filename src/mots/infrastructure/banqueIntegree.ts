import { creerPaire, type PaireDeMots } from '../domain/paireDeMots'

/** Langues des banques intégrées (mêmes codes que l'interface, NF-004). */
export type LangueBanque = 'fr' | 'en'

/**
 * Banque intégrée de la langue, chargée à la demande (import dynamique : un fichier par langue,
 * hors du bundle initial, pré-caché hors ligne).
 */
export async function chargerBanqueIntegree(langue: LangueBanque = 'fr'): Promise<PaireDeMots[]> {
  const { default: paires } =
    langue === 'en' ? await import('./banque-en.json') : await import('./banque-fr.json')
  return (paires as [string, string][]).map(([a, b]) => creerPaire(a, b))
}
