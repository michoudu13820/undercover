import { useI18n } from '../../i18n/useI18n'
import { ordreDeParole, type ActionPartie, type Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { TuilesJoueurs } from '../composants/TuilesJoueurs'

interface Props {
  partie: Partie
  /** Index du premier à parler, tiré au début du tour. */
  premier: number
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Discussion` (F-001 Req-5) : ordre de parole depuis le premier tiré, sans aucun rôle ;
 * chacun peut revoir son mot (Req-13) ; « Passer au vote » mène au vote.
 */
export function Discussion({ partie, premier, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--discussion">
      <h1 className="ecran__titre">{t('discussion.titre')}</h1>
      <p className="ecran__surtitre">{t('discussion.tour', { numero: String(partie.tour) })}</p>
      <ol className="ordre-parole" aria-label={t('discussion.ordre')}>
        {ordreDeParole(partie, premier).map((i) => (
          <li key={partie.joueurs[i].id} className="ordre-parole__joueur">
            {partie.joueurs[i].nom}
          </li>
        ))}
      </ol>
      <section className="revoir" aria-label={t('vote.revoir')}>
        <p className="distribution__consigne">{t('discussion.revoir')}</p>
        <TuilesJoueurs partie={partie} />
      </section>
      <div className="ecran__actions">
        <Bouton
          variante="primaire"
          onClick={(evenement) => {
            // 2e appui d'un double tap commencé sur « Continuer » (même emplacement) : ignoré.
            if (evenement.detail <= 1) surAction({ type: 'passerAuVote' })
          }}
        >
          {t('discussion.passerAuVote')}
        </Bouton>
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>
    </main>
  )
}
