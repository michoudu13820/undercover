import { creerPaire, type PaireDeMots } from '../domain/paireDeMots'

/** Banque intégrée FR, chargée à la demande (import dynamique : hors du bundle initial). */
export async function chargerBanqueIntegree(): Promise<PaireDeMots[]> {
  const { default: paires } = await import('./banque-fr.json')
  return (paires as [string, string][]).map(([a, b]) => creerPaire(a, b))
}
