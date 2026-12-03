import { useI18n } from '../../i18n/useI18n'
import { motDe, roleDe, type EtatPartie, type Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'

interface Props {
  partie: Partie
  etat: Extract<EtatPartie, { nom: 'terminee' }>
  /** Provisoire jusqu'à F-001-5 (résultat enregistré, « Rejouer ») : efface la partie. */
  surAccueil: () => void
}

/**
 * État `Terminee` (F-001 Req-8) : camp gagnant, rôle et mot de chaque joueur, les deux mots.
 * Victoire de Mr. White seul après une devinette juste (Req-7). Pas d'abandon ici (Req-12) ;
 * les points arrivent avec F-001-5.
 */
export function Fin({ partie, etat, surAccueil }: Props) {
  const { t } = useI18n()
  const gagnant =
    etat.vainqueur === 'mrWhite'
      ? partie.joueurs.find((joueur) => joueur.id === etat.gagnantId)?.nom
      : undefined
  return (
    <main className="ecran ecran--fin">
      <h1 className="ecran__titre">{t(`fin.titre.${etat.vainqueur}`)}</h1>
      {gagnant !== undefined && (
        <p className="fin__gagnant">{t('fin.mrWhite.gagnant', { nom: gagnant })}</p>
      )}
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
