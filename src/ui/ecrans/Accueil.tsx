import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'

interface Props {
  /** Ouvre la préparation, préremplie par la liste mémorisée (F-001-1). */
  surNouvellePartie: () => void
  /** Ouvre les règles du jeu (UX-006). */
  surRegles: () => void
}

/** Accueil hors partie. */
export function Accueil({ surNouvellePartie, surRegles }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--accueil">
      <h1 className="ecran__titre">{t('accueil.titre')}</h1>
      <div className="ecran__actions">
        <Bouton variante="primaire" onClick={surNouvellePartie}>
          {t('accueil.nouvellePartie')}
        </Bouton>
        <Bouton onClick={surRegles}>{t('accueil.regles')}</Bouton>
      </div>
    </main>
  )
}
