import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Bouton } from './Bouton'
import { usePiegeDuFocus } from './usePiegeDuFocus'

interface Props {
  nom: string
  surConfirmer: () => void
}

/**
 * Pop-up « C'est ton tour » de la distribution (UX-011) : le prénom du joueur en grand. Seul
 * « C'est moi » la ferme (ni Échap ni le retour du système) : le téléphone a bien changé de main.
 * Le focus y reste piégé (A11Y-001).
 */
export function AnnonceJoueur({ nom, surConfirmer }: Props) {
  const { t } = useI18n()
  const idNom = useId()
  const idLigne = useId()
  const bouton = useRef<HTMLButtonElement>(null)
  const fenetre = useRef<HTMLDivElement>(null)
  usePiegeDuFocus(fenetre)

  useEffect(() => {
    bouton.current?.focus()
  }, [])

  return (
    <div className="confirmation__fond">
      <div
        ref={fenetre}
        className="confirmation annonce-joueur"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idNom}
        aria-describedby={idLigne}
      >
        <p id={idLigne} className="annonce-joueur__ligne">
          {t('distribution.annonce.ligne')}
        </p>
        <p id={idNom} className="annonce-joueur__nom" data-testid="annonce-nom">
          {nom}
        </p>
        <Bouton ref={bouton} variante="primaire" onClick={surConfirmer}>
          {t('distribution.annonce.cestMoi')}
        </Bouton>
      </div>
    </div>
  )
}
