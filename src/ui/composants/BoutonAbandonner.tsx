import { useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Bouton } from './Bouton'
import { Confirmation } from './Confirmation'

interface Props {
  /** Appelé seulement après OUI ; NON ou Échap laissent tout à l'identique (F-001 Req-12). */
  surAbandon: () => void
}

/** « Abandonner », confirmé (famille « confirmations ») : jamais d'action irréversible sur simple tap. */
export function BoutonAbandonner({ surAbandon }: Props) {
  const { t } = useI18n()
  const [confirmer, setConfirmer] = useState(false)
  return (
    <>
      <Bouton variante="danger" onClick={() => setConfirmer(true)}>
        {t('partie.abandonner')}
      </Bouton>
      {confirmer && (
        <Confirmation
          question={t('partie.abandonner.question')}
          surOui={() => {
            setConfirmer(false)
            surAbandon()
          }}
          surNon={() => setConfirmer(false)}
        />
      )}
    </>
  )
}
