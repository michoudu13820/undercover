import type { Historique } from '../../historique'

/** Rappel de sauvegarde (F-024 Req-3) : seuil de parties datées après le dernier export. */
export const SEUIL_RAPPEL = 10

/**
 * Protection des données (`undercover:protection`, F-024) : date du dernier export (appui sur
 * « Exporter », l'app ne sait pas si le fichier a été gardé) et date du dernier « Plus tard ».
 * ISO 8601 UTC ; hors du fichier de sauvegarde.
 */
export interface Protection {
  dernierExport?: string
  rappelReporteLe?: string
}

const DATE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

const estDateFacultative = (valeur: unknown) =>
  valeur === undefined || (typeof valeur === 'string' && DATE_ISO.test(valeur))

/** Garde écrite à la main : une date illisible rend la donnée non conforme (lecture tolérante). */
export function estProtection(valeur: unknown): valeur is Protection {
  if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) return false
  const { dernierExport, rappelReporteLe } = valeur as Record<string, unknown>
  return estDateFacultative(dernierExport) && estDateFacultative(rappelReporteLe)
}

/** Parties datées strictement après `depuis` (toutes sans date) ; dates ISO UTC comparées en texte. */
const partiesApres = (historique: Historique, depuis: string | undefined) =>
  depuis === undefined ? historique.length : historique.filter((r) => r.date > depuis).length

/**
 * Nombre de parties jouées depuis le dernier export quand le rappel est dû, sinon `null` : au moins
 * 10 parties après le dernier export (ou 10 sans export) et, après un report, 10 parties de plus.
 */
export function rappelDeSauvegarde(historique: Historique, protection: Protection): number | null {
  const depuisExport = partiesApres(historique, protection.dernierExport)
  if (depuisExport < SEUIL_RAPPEL) return null
  if (
    protection.rappelReporteLe !== undefined &&
    partiesApres(historique, protection.rappelReporteLe) < SEUIL_RAPPEL
  ) {
    return null
  }
  return depuisExport
}
