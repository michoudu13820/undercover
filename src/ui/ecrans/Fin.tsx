import { pointsDe } from '../../classement'
import type { ResultatDePartie } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import { motDe, type ResultatFin } from '../../partie'
import { Bouton } from '../composants/Bouton'

interface Props {
  resultat: ResultatDePartie
  /** Issue de l'enregistrement dans l'historique (F-001 Req-10). */
  enregistrement: ResultatFin
  surReessayer: () => void
  surRejouer: () => void
  surAccueil: () => void
}

/**
 * État `Terminee` (F-001 Req-8) : camp gagnant, rôle, mot et points de chaque joueur (barème de
 * `classement`, calculé à l'affichage), les deux mots. Pas d'abandon ici (Req-12). Tant que le
 * résultat n'est pas enregistré, seul « Réessayer » est proposé : quitter le perdrait.
 */
export function Fin({ resultat, enregistrement, surReessayer, surRejouer, surAccueil }: Props) {
  const { t } = useI18n()
  const gagnant = resultat.joueurs.find((joueur) => joueur.id === resultat.gagnantMrWhiteId)?.nom
  return (
    <main className="ecran ecran--fin">
      <h1 className="ecran__titre">{t(`fin.titre.${resultat.campGagnant}`)}</h1>
      {gagnant !== undefined && (
        <p className="fin__gagnant">{t('fin.mrWhite.gagnant', { nom: gagnant })}</p>
      )}
      <ul className="fin__joueurs" aria-label={t('fin.joueurs')}>
        {resultat.joueurs.map(({ id, nom, role, elimineAuTour }) => (
          <li
            key={id}
            className={elimineAuTour === null ? 'fin__joueur' : 'fin__joueur fin__joueur--elimine'}
          >
            {[
              nom,
              t(`role.${role}`),
              motDe(role, resultat.paire) ?? t('fin.aucunMot'),
              t('fin.points', { points: String(pointsDe(resultat, id)) }),
            ].join(' · ')}
          </li>
        ))}
      </ul>
      <p>{t('fin.motCivils', { mot: resultat.paire.motCivils })}</p>
      <p>{t('fin.motUndercover', { mot: resultat.paire.motUndercover })}</p>
      {enregistrement.ok ? (
        <div className="ecran__actions">
          <Bouton variante="primaire" onClick={surRejouer}>
            {t('fin.rejouer')}
          </Bouton>
          <Bouton onClick={surAccueil}>{t('fin.accueil')}</Bouton>
        </div>
      ) : (
        <>
          <p className="champ__erreur" role="alert">
            {t(`fin.erreur.${enregistrement.raison}`)}
          </p>
          <div className="ecran__actions">
            <Bouton variante="primaire" onClick={surReessayer}>
              {t('fin.reessayer')}
            </Bouton>
          </div>
        </>
      )}
    </main>
  )
}
