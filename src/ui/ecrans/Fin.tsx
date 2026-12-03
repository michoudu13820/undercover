import { useI18n } from '../../i18n/useI18n'
import { motDe, roleDe, type Camp, type Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'

interface Props {
  partie: Partie
  vainqueur: Camp
  /** Provisoire jusqu'à F-001-5 (résultat enregistré, « Rejouer ») : efface la partie. */
  surAccueil: () => void
}

/**
 * État `Terminee` (F-001 Req-8) : camp gagnant, rôle et mot de chaque joueur, les deux mots.
 * Pas d'abandon ici (Req-12) ; les points arrivent avec F-001-5.
 */
export function Fin({ partie, vainqueur, surAccueil }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--fin">
      <h1 className="ecran__titre">{t(`fin.titre.${vainqueur}`)}</h1>
      <ul className="fin__joueurs" aria-label={t('fin.joueurs')}>
        {partie.joueurs.map(({ id, nom, elimine }) => {
          const role = roleDe(partie, id)
          const mot = role ? motDe(role, partie.paire) : null
          return (
            <li key={id} className={elimine ? 'fin__joueur fin__joueur--elimine' : 'fin__joueur'}>
              {[nom, role ? t(`role.${role}`) : '', mot ?? t('fin.aucunMot')].join(' · ')}
            </li>
          )
        })}
      </ul>
      <p>{t('fin.motCivils', { mot: partie.paire.motCivils })}</p>
      <p>{t('fin.motUndercover', { mot: partie.paire.motUndercover })}</p>
      <div className="ecran__actions">
        <Bouton variante="primaire" onClick={surAccueil}>
          {t('fin.accueil')}
        </Bouton>
      </div>
    </main>
  )
}
