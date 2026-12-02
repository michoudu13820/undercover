import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Bouton } from './Bouton'

interface Props {
  question: string
  surOui: () => void
  surNon: () => void
}

/**
 * Fenêtre de confirmation OUI / NON (modale de référence de la famille « confirmations ») :
 * focalisée sur NON à l'ouverture, Échap = NON (F-001, exigences d'accessibilité).
 */
export function Confirmation({ question, surOui, surNon }: Props) {
  const { t } = useI18n()
  const idQuestion = useId()
  const boutonNon = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    boutonNon.current?.focus()
  }, [])

  return (
    <div className="confirmation__fond">
      <div
        className="confirmation"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idQuestion}
        onKeyDown={(evenement) => {
          if (evenement.key === 'Escape') surNon()
        }}
      >
        <p id={idQuestion} className="confirmation__question">
          {question}
        </p>
        <div className="confirmation__actions">
          <Bouton ref={boutonNon} onClick={surNon}>
            {t('commun.non')}
          </Bouton>
          <Bouton variante="primaire" onClick={surOui}>
            {t('commun.oui')}
          </Bouton>
        </div>
      </div>
    </div>
  )
}
