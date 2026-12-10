import type { Historique } from '../../historique'
import { pointsDe } from './bareme'
import { calculerClassement, cleDuJoueur, type LigneClassement } from './classement'

/** Fait marquant de la soirée (F-020 Req-4) : joueurs ex aequo et leur nombre. */
export interface FaitMarquant {
  type: 'meilleurInfiltre' | 'plusLongueSerie' | 'mrWhiteDevin'
  /** Dans l'ordre du classement de la soirée, orthographe de leur partie la plus récente. */
  noms: string[]
  nombre: number
}

/** Seuils d'affichage : en deçà, le fait n'a pas de donnée. */
const SEUILS: Record<FaitMarquant['type'], number> = {
  meilleurInfiltre: 1,
  plusLongueSerie: 2,
  mrWhiteDevin: 1,
}

/**
 * Au plus 3 faits, dans un ordre fixe, dérivés des victoires (parties à points, barème RG-8) ;
 * les rôles spéciaux n'y entrent pas. `parties` : celles de la soirée, dans l'ordre des dates ;
 * `classement` : le leur, qui ordonne les ex aequo.
 */
export function faitsMarquants(
  parties: Historique,
  classement: readonly LigneClassement[] = calculerClassement(parties),
): FaitMarquant[] {
  const infiltre = new Map<string, number>()
  const devin = new Map<string, number>()
  const serieEnCours = new Map<string, number>()
  const serie = new Map<string, number>()
  const ajouter = (compte: Map<string, number>, cle: string) =>
    compte.set(cle, (compte.get(cle) ?? 0) + 1)
  for (const resultat of parties) {
    for (const joueur of resultat.joueurs) {
      const cle = cleDuJoueur(joueur.nom)
      const gagne = pointsDe(resultat, joueur.id) > 0
      if (gagne && joueur.role !== 'civil') ajouter(infiltre, cle)
      if (resultat.campGagnant === 'mrWhite' && resultat.gagnantMrWhiteId === joueur.id)
        ajouter(devin, cle)
      const longueur = gagne ? (serieEnCours.get(cle) ?? 0) + 1 : 0
      serieEnCours.set(cle, longueur)
      serie.set(cle, Math.max(serie.get(cle) ?? 0, longueur))
    }
  }
  const fait = (type: FaitMarquant['type'], compte: Map<string, number>): FaitMarquant[] => {
    const nombre = Math.max(0, ...compte.values())
    if (nombre < SEUILS[type]) return []
    const noms = classement
      .filter((ligne) => compte.get(cleDuJoueur(ligne.nom)) === nombre)
      .map((ligne) => ligne.nom)
    return [{ type, noms, nombre }]
  }
  return [
    ...fait('meilleurInfiltre', infiltre),
    ...fait('plusLongueSerie', serie),
    ...fait('mrWhiteDevin', devin),
  ]
}
