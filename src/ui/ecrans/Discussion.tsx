import { useI18n } from '../../i18n/useI18n'
import type { ActionPartie, Partie } from '../../partie'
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
 * État `Discussion` (F-001 Req-5) : une carte par joueur dans l'ordre de parole depuis le premier
 * tiré, sans aucun rôle ; toucher sa carte permet de revoir son mot (Req-13) ; « Passer au vote ».
 */
export function Discussion({ partie, premier, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--discussion">
      <h1 className="ecran__titre">{t('discussion.titre')}</h1>
      <p className="ecran__surtitre">{t('discussion.tour', { numero: String(partie.tour) })}</p>
      <p className="distribution__consigne">{t('discussion.revoir')}</p>
      <TuilesJoueurs partie={partie} premier={premier} />
      <div className="ecran__actions ecran__actions--fixes">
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
