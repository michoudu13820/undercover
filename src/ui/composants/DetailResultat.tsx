import { pointsDe } from '../../classement'
import type { ResultatDePartie } from '../../historique'
import { useI18n } from '../../i18n/useI18n'

interface Props {
  resultat: ResultatDePartie
}

/**
 * Résultat d'une partie, commun à l'écran de fin et au détail de l'historique (F-003 Req-2) :
 * camp gagnant, les deux mots une seule fois (UX-010), joueurs en cartes, gagnants en tête
 * (UX-001), points calculés à l'affichage par le barème de `classement`.
 */
export function DetailResultat({ resultat }: Props) {
  const { t } = useI18n()
  const gagnant = resultat.joueurs.find((joueur) => joueur.id === resultat.gagnantMrWhiteId)?.nom
  // Ceux qui ont marqué des points d'abord (tri stable : ordre de la liste sinon).
  const joueurs = resultat.joueurs
    .map((joueur) => ({ ...joueur, points: pointsDe(resultat, joueur.id) }))
    .sort((a, b) => b.points - a.points)
  const vengees = new Set(resultat.eliminations.filter((e) => e.parVengeur).map((e) => e.joueurId))
  const emportes = new Set(resultat.eliminations.filter((e) => e.parDestin).map((e) => e.joueurId))
  return (
    <>
      <h1 className="ecran__titre">{t(`fin.titre.${resultat.campGagnant}`)}</h1>
      {gagnant !== undefined && (
        <p className="fin__gagnant">{t('fin.mrWhite.gagnant', { nom: gagnant })}</p>
      )}
      <section className="fin__mots" aria-label={t('fin.mots')}>
        <p>{t('fin.motCivils', { mot: resultat.paire.motCivils })}</p>
        <p>{t('fin.motUndercover', { mot: resultat.paire.motUndercover })}</p>
      </section>
      <ul className="fin__joueurs" aria-label={t('fin.joueurs')}>
        {joueurs.map(
          ({ id, nom, role, roleSpecial, autresRolesSpeciaux, elimineAuTour, points }) => (
            <li
              key={id}
              className={`carte-fin${points > 0 ? ' carte-fin--gagnant' : ''}${elimineAuTour === null ? '' : ' carte-fin--elimine'}`}
            >
              <span className="carte-fin__nom">{nom}</span>
              <span className="carte-fin__points">
                {t('fin.points', { points: String(points) })}
              </span>
              <span className="carte-fin__role">{t(`role.${role}`)}</span>
              {/* F-007 Req-9 : rôle spécial à côté du camp, élimination par le Vengeur. */}
              {/* F-012, audit 2026-12-07 constat 4 : sur une ligne, distincts du camp. */}
              {roleSpecial && (
                <span className="carte-fin__speciaux">
                  {[roleSpecial, ...(autresRolesSpeciaux ?? [])]
                    .map((r) => t(`roleSpecial.${r}`))
                    .join(', ')}
                </span>
              )}
              {vengees.has(id) && <span className="carte-fin__detail">{t('fin.parVengeur')}</span>}
              {/* F-011 : lié emporté par le destin. */}
              {emportes.has(id) && <span className="carte-fin__detail">{t('fin.parDestin')}</span>}
              {/* A11Y-006 : l'élimination dite en texte, pas seulement par le nom barré. */}
              {elimineAuTour !== null && !vengees.has(id) && !emportes.has(id) && (
                <span className="carte-fin__detail">{t('fin.elimine')}</span>
              )}
              {points > 0 && <span className="carte-fin__badge">{t('fin.gagnant')}</span>}
            </li>
          ),
        )}
      </ul>
    </>
  )
}
