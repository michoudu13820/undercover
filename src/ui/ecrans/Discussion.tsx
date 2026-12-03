import { useI18n } from '../../i18n/useI18n'
import type { Partie } from '../../partie'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { TuilesJoueurs } from '../composants/TuilesJoueurs'

interface Props {
  partie: Partie
  surAbandon: () => void
}

/**
 * État `Discussion` : écran d'attente jusqu'à F-001-3 (tour de parole) ; chacun peut y revoir son
 * mot (Req-13) et l'abandon permet d'en sortir.
 */
export function Discussion({ partie, surAbandon }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--discussion">
      <h1 className="ecran__titre">{t('discussion.titre')}</h1>
      <p>{t('discussion.aVenir')}</p>
      <p className="distribution__consigne">{t('discussion.revoir')}</p>
      <TuilesJoueurs partie={partie} />
      <div className="ecran__actions">
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>
    </main>
  )
}
