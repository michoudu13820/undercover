import { useEffect, useId, useRef, type JSX } from 'react'
import type { CleI18n } from '../../i18n/catalogues'
import { useI18n } from '../../i18n/useI18n'
import type { EtatInstallation } from '../../partage/installation'
import { Bouton } from './Bouton'

export type Consigne = Extract<EtatInstallation, `consigne${string}`>

/** Icône « Partager » d'iOS (carré et flèche), dessinée ici ; décorative. */
function IconePartager() {
  return (
    <svg className="feuille-installation__icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
      <path d="M8 10H5v11h14V10h-3" />
    </svg>
  )
}

/** Icône « Sur l'écran d'accueil » (carré plus) ; décorative. */
function IconeAjouter() {
  return (
    <svg className="feuille-installation__icone" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  )
}

/** Icône du menu « ⋮ » ; décorative. */
function IconeMenu() {
  return (
    <svg className="feuille-installation__icone" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="5" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="12" cy="19" r="1.6" />
    </svg>
  )
}

interface Etape {
  Icone?: () => JSX.Element
  cle: CleI18n
}

const ETAPES: Record<Exclude<Consigne, 'consigneGenerique'>, Etape[]> = {
  consigneIos: [
    { Icone: IconePartager, cle: 'installation.ios.partager' },
    { Icone: IconeAjouter, cle: 'installation.ios.ecranAccueil' },
    { cle: 'installation.ios.ajouter' },
  ],
  consigneFirefox: [
    { Icone: IconeMenu, cle: 'installation.firefox.menu' },
    { Icone: IconeAjouter, cle: 'installation.firefox.installer' },
  ],
}

interface Props {
  consigne: Consigne
  surFermer: () => void
}

/**
 * Feuille « Installer Undercover » (F-024 Req-2) : consigne du navigateur, illustrée et écrite.
 * Dialogue modal : focus sur « Fermer », piégé ; Échap ferme.
 */
export function FeuilleInstallation({ consigne, surFermer }: Props) {
  const { t } = useI18n()
  const idTitre = useId()
  const fermer = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    fermer.current?.focus()
  }, [])

  return (
    <div className="confirmation__fond">
      <div
        className="confirmation feuille-installation"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitre}
        onKeyDown={(evenement) => {
          if (evenement.key === 'Escape') surFermer()
          if (evenement.key === 'Tab') {
            // « Fermer » est le seul élément focalisable : le focus y reste.
            evenement.preventDefault()
            fermer.current?.focus()
          }
        }}
      >
        <h2 id={idTitre} className="confirmation__question">
          {t('installation.titre')}
        </h2>
        {consigne === 'consigneGenerique' ? (
          <p>{t('installation.generique')}</p>
        ) : (
          <ol className="feuille-installation__etapes">
            {ETAPES[consigne].map(({ Icone, cle }) => (
              <li key={cle} className="feuille-installation__etape">
                {Icone && <Icone />}
                <span>{t(cle)}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="confirmation__actions">
          <Bouton ref={fermer} variante="primaire" onClick={surFermer}>
            {t('installation.fermer')}
          </Bouton>
        </div>
      </div>
    </div>
  )
}
