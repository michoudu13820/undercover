import { useRef, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { Installation } from '../../partage/installation'
import { useRetourSysteme } from '../retourSysteme'
import { useEtatInstallation } from '../useEtatInstallation'
import { Bouton } from './Bouton'
import { FeuilleInstallation, type Consigne } from './FeuilleInstallation'

interface Props {
  installation: Installation
  className?: string
}

/**
 * Bouton « Installer l'app » (F-024 Req-1, Req-2) : invite native si le navigateur l'a émise,
 * sinon feuille de consigne - jamais inerte ; absent quand l'app est installée.
 */
export function BoutonInstaller({ installation, className }: Props) {
  const { t } = useI18n()
  const etat = useEtatInstallation(installation)
  const [consigne, setConsigne] = useState<Consigne | null>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const retourSysteme = useRetourSysteme()

  if (etat === 'installee') return null

  const fermer = () => {
    setConsigne(null)
    bouton.current?.focus()
  }

  const installer = () => {
    if (etat === 'invite') {
      void installation.demanderInstallation()
      return
    }
    setConsigne(etat)
    retourSysteme.ouvrirCouche(fermer)
  }

  return (
    <>
      <Bouton ref={bouton} className={className} onClick={installer}>
        {t('accueil.installer')}
      </Bouton>
      {consigne && (
        <FeuilleInstallation
          consigne={consigne}
          surFermer={() => {
            retourSysteme.fermerCouche()
            fermer()
          }}
        />
      )}
    </>
  )
}
