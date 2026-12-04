import type { DepotHistorique } from '../../historique'
import type { DepotPairesPerso } from '../../mots'
import type { Horloge } from '../../partage/horloge'
import { creerSauvegarde, fusionnerSauvegarde, lireSauvegarde } from '../domain/sauvegarde'

export interface DepotsSauvegarde {
  historique: Pick<DepotHistorique, 'lire' | 'enregistrer'>
  pairesPerso: Pick<DepotPairesPerso, 'lire' | 'enregistrer'>
}

export type ResultatImport =
  | { ok: true; parties: number; paires: number }
  | { ok: false; raison: 'invalide' | 'quota' | 'autre' }

/** Cas d'usage : fichier de sauvegarde à télécharger (NF-005 Req-1). */
export function exporterDonnees({
  historique,
  pairesPerso,
  horloge,
}: DepotsSauvegarde & { horloge: Horloge }): { nom: string; contenu: string } {
  const date = horloge.maintenant()
  const sauvegarde = creerSauvegarde(
    { historique: historique.lire(), pairesPerso: pairesPerso.lire() },
    date,
  )
  return {
    nom: `undercover-sauvegarde-${date.slice(0, 10)}.json`,
    contenu: JSON.stringify(sauvegarde, null, 2),
  }
}

/** Cas d'usage : importer un fichier, fusionné avec les données présentes (NF-005 Req-2). */
export function importerDonnees(texte: string, depots: DepotsSauvegarde): ResultatImport {
  const lecture = lireSauvegarde(texte)
  if (!lecture.ok) return { ok: false, raison: 'invalide' }
  const fusion = fusionnerSauvegarde(
    { historique: depots.historique.lire(), pairesPerso: depots.pairesPerso.lire() },
    lecture.sauvegarde,
  )
  for (const ecriture of [
    () => depots.historique.enregistrer(fusion.historique),
    () => depots.pairesPerso.enregistrer(fusion.pairesPerso),
  ]) {
    const issue = ecriture()
    if (!issue.ok) return { ok: false, raison: issue.raison }
  }
  return { ok: true, ...fusion.ajouts }
}
