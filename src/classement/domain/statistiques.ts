import type { Historique, RoleJoueur, RoleSpecialJoueur } from '../../historique'
import { pointsDe } from './bareme'
import { cleDuJoueur } from './classement'

/** Statistiques d'un joueur depuis toujours (F-021 Req-1), calculées à l'affichage. */
export interface StatistiquesJoueur {
  parties: number
  points: number
  /** Parties où le joueur a marqué des points (définition de F-004). */
  victoires: number
  /** Pourcentage entier, arrondi au plus proche ; 0 sans partie. */
  tauxDeVictoire: number
  victoiresCivil: number
  /** Victoires en Undercover ou en Mr. White. */
  victoiresInfiltre: number
  roles: Record<RoleJoueur, number>
  /** Éliminations au tour 1, quelle qu'en soit la cause (vote, Vengeur, destin). */
  eliminationsPremierTour: number
  finiesEnVie: number
  /** Victoires de Mr. White par la devinette (`gagnantMrWhiteId`). */
  devinettes: number
  /** Rôles spéciaux tenus au moins une fois, dans l'ordre fixe de `ORDRE_ROLES_SPECIAUX`. */
  rolesSpeciaux: { role: RoleSpecialJoueur; nombre: number }[]
}

const ORDRE_ROLES_SPECIAUX: readonly RoleSpecialJoueur[] = [
  'fantome',
  'vengeur',
  'justicier',
  'cupidon',
]

type Compteurs = Omit<StatistiquesJoueur, 'tauxDeVictoire' | 'rolesSpeciaux'> & {
  rolesSpeciaux: Partial<Record<RoleSpecialJoueur, number>>
}

const compteursVides = (): Compteurs => ({
  parties: 0,
  points: 0,
  victoires: 0,
  victoiresCivil: 0,
  victoiresInfiltre: 0,
  roles: { civil: 0, undercover: 0, mrWhite: 0 },
  eliminationsPremierTour: 0,
  finiesEnVie: 0,
  devinettes: 0,
  rolesSpeciaux: {},
})

/** Compteurs de chaque joueur de l'historique, par clé de joueur (même nom sans casse ni accents). */
function compteursParJoueur(historique: Historique): Map<string, Compteurs> {
  const parJoueur = new Map<string, Compteurs>()
  for (const resultat of historique) {
    for (const joueur of resultat.joueurs) {
      const cle = cleDuJoueur(joueur.nom)
      const c = parJoueur.get(cle) ?? compteursVides()
      parJoueur.set(cle, c)
      const points = pointsDe(resultat, joueur.id)
      c.parties += 1
      c.points += points
      c.roles[joueur.role] += 1
      if (points > 0) {
        c.victoires += 1
        if (joueur.role === 'civil') c.victoiresCivil += 1
        else c.victoiresInfiltre += 1
      }
      if (joueur.elimineAuTour === 1) c.eliminationsPremierTour += 1
      if (joueur.elimineAuTour === null) c.finiesEnVie += 1
      if (resultat.campGagnant === 'mrWhite' && resultat.gagnantMrWhiteId === joueur.id)
        c.devinettes += 1
      // Champ absent (parties d'avant F-007) : aucun rôle spécial (ADR 002).
      const speciaux = [
        ...(joueur.roleSpecial ? [joueur.roleSpecial] : []),
        ...(joueur.autresRolesSpeciaux ?? []),
      ]
      for (const role of speciaux) c.rolesSpeciaux[role] = (c.rolesSpeciaux[role] ?? 0) + 1
    }
  }
  return parJoueur
}

function statistiques(c: Compteurs): StatistiquesJoueur {
  return {
    ...c,
    tauxDeVictoire: c.parties === 0 ? 0 : Math.round((c.victoires * 100) / c.parties),
    rolesSpeciaux: ORDRE_ROLES_SPECIAUX.flatMap((role) => {
      const nombre = c.rolesSpeciaux[role] ?? 0
      return nombre > 0 ? [{ role, nombre }] : []
    }),
  }
}

/** Statistiques du joueur de clé `cleJoueur` sur tout l'historique ; tout à 0 s'il en est absent. */
export function statistiquesDe(historique: Historique, cleJoueur: string): StatistiquesJoueur {
  return statistiques(compteursParJoueur(historique).get(cleJoueur) ?? compteursVides())
}

export type TypeTitre =
  'maitreInfiltration' | 'devin' | 'pilierCivils' | 'toujoursSuspecte' | 'increvable'

/** Titres (F-021 Req-2), dans l'ordre d'affichage : critère (le plus grand nombre de…), minimum. */
const REGLES_DES_TITRES: readonly {
  titre: TypeTitre
  critere: (s: Compteurs) => number
  minimum: number
}[] = [
  { titre: 'maitreInfiltration', critere: (s) => s.victoiresInfiltre, minimum: 2 },
  { titre: 'devin', critere: (s) => s.devinettes, minimum: 1 },
  { titre: 'pilierCivils', critere: (s) => s.victoiresCivil, minimum: 3 },
  { titre: 'toujoursSuspecte', critere: (s) => s.eliminationsPremierTour, minimum: 2 },
  { titre: 'increvable', critere: (s) => s.finiesEnVie, minimum: 3 },
]

/** Titre décerné : ses détenteurs (clés de joueur, ex aequo compris) et la valeur qui le leur vaut. */
export interface TitreDecerne {
  titre: TypeTitre
  cles: string[]
  nombre: number
}

/**
 * Titres de l'historique : chacun va aux joueurs à la meilleure valeur de son critère, si elle
 * atteint son minimum ; un joueur peut en cumuler plusieurs.
 */
export function titres(historique: Historique): TitreDecerne[] {
  const parJoueur = [...compteursParJoueur(historique)]
  return REGLES_DES_TITRES.flatMap(({ titre, critere, minimum }) => {
    const nombre = Math.max(0, ...parJoueur.map(([, c]) => critere(c)))
    if (nombre < minimum) return []
    const cles = parJoueur.filter(([, c]) => critere(c) === nombre).map(([cle]) => cle)
    return [{ titre, cles, nombre }]
  })
}
