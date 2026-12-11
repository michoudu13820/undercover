import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Bouton } from './Bouton'
import { usePiegeDuFocus } from './usePiegeDuFocus'

interface Props {
  question: string
  /** Conséquence de OUI, lue avec la question (ex. « Le résultat sera perdu »). */
  detail?: string
  surOui: () => void
  surNon: () => void
  /** Troisième action qui laisse la fenêtre ouverte (ex. « Exporter d'abord », F-024 Req-5). */
  autreAction?: { libelle: string; surAction: () => void }
}

/**
 * Fenêtre de confirmation OUI / NON (modale de référence de la famille « confirmations ») :
 * focalisée sur NON à l'ouverture, Échap = NON (F-001, exigences d'accessibilité). Le focus y
 * reste piégé (A11Y-001) et revient à son déclencheur à la fermeture, s'il existe encore (A11Y-002).
 */
export function Confirmation({ question, detail, surOui, surNon, autreAction }: Props) {
  const { t } = useI18n()
  const idQuestion = useId()
  const idDetail = useId()
  const boutonNon = useRef<HTMLButtonElement>(null)
  const fenetre = useRef<HTMLDivElement>(null)
  usePiegeDuFocus(fenetre, surNon)

  useEffect(() => {
    const declencheur = document.activeElement
    boutonNon.current?.focus()
    return () => {
      if (declencheur instanceof HTMLElement && declencheur.isConnected) declencheur.focus()
    }
  }, [])

  return (
    <div className="confirmation__fond">
      <div
        ref={fenetre}
        className="confirmation"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idQuestion}
        aria-describedby={detail ? idDetail : undefined}
      >
        <p id={idQuestion} className="confirmation__question">
          {question}
        </p>
        {detail && <p id={idDetail}>{detail}</p>}
        {autreAction && (
          <Bouton className="confirmation__autre" onClick={autreAction.surAction}>
            {autreAction.libelle}
          </Bouton>
        )}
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
