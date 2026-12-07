import type { ResultatDePartie } from '../../historique'
import type { PartieTerminee } from './partie'
import { roleDe } from './regles'
import type { ConfigurationRoles } from './repartition'
import { ROLES_SPECIAUX, rolesSpeciauxDe, type RoleSpecial } from './roleSpecial'

/**
 * « Rejouer avec les mêmes joueurs » (choix utilisateur du 2026-12-03) : même liste, même ordre,
 * même répartition des rôles, mêmes rôles spéciaux (F-007 Req-9) et même option de cumul (F-012),
 * déduits du résultat.
 */
export function pourRejouer(resultat: ResultatDePartie): {
  noms: string[]
  configuration: ConfigurationRoles
  rolesSpeciaux: RoleSpecial[]
  cumul: boolean
} {
  const nombre = (role: string) => resultat.joueurs.filter((joueur) => joueur.role === role).length
  return {
    noms: resultat.joueurs.map((joueur) => joueur.nom),
    configuration: { undercover: nombre('undercover'), mrWhite: nombre('mrWhite') },
    rolesSpeciaux: ROLES_SPECIAUX.filter((r) =>
      resultat.joueurs.some((j) => j.roleSpecial === r || j.autresRolesSpeciaux?.includes(r)),
    ),
    cumul: resultat.cumulRolesSpeciaux === true,
  }
}

/**
 * `ResultatDePartie` publié en fin de partie (F-001 Req-10). La date vient du port `Horloge` de
 * l'appelant (domaine pur).
 */
export function resultatDe(partie: PartieTerminee, date: string): ResultatDePartie {
  const { etat } = partie
  return {
    id: partie.id,
    date,
    joueurs: partie.joueurs.map(({ id, nom }) => {
      const [roleSpecial, ...autresRolesSpeciaux] = rolesSpeciauxDe(partie, id)
      return {
        id,
        nom,
        // Toutes les cartes sont choisies dès la fin de la distribution.
        role: roleDe(partie, id) ?? 'civil',
        elimineAuTour: partie.eliminations.find((e) => e.joueurId === id)?.tour ?? null,
        ...(roleSpecial ? { roleSpecial } : {}),
        ...(autresRolesSpeciaux.length > 0 ? { autresRolesSpeciaux } : {}),
      }
    }),
    paire: { motCivils: partie.paire.motCivils, motUndercover: partie.paire.motUndercover },
    campGagnant: etat.vainqueur,
    eliminations: partie.eliminations.map(({ tour, joueurId, parVengeur, parDestin }) => ({
      tour,
      joueurId,
      ...(parVengeur ? { parVengeur } : {}),
      ...(parDestin ? { parDestin } : {}),
    })),
    ...(etat.vainqueur === 'mrWhite' ? { gagnantMrWhiteId: etat.gagnantId } : {}),
    ...(partie.cumulRolesSpeciaux ? { cumulRolesSpeciaux: true as const } : {}),
  }
}
