import { useI18n } from '../../i18n/useI18n'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'

interface Props {
  surAbandon: () => void
}

/** État `Discussion` : écran d'attente jusqu'à F-001-3 (tour de parole) ; l'abandon permet d'en sortir. */
export function Discussion({ surAbandon }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--discussion">
      <h1 className="ecran__titre">{t('discussion.titre')}</h1>
      <p>{t('discussion.aVenir')}</p>
      <div className="ecran__actions">
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>
    </main>
  )
}
