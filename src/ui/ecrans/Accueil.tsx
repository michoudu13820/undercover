import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'

/** Accueil hors partie. « Nouvelle partie » ouvrira la préparation (livrée par F-001-1). */
export function Accueil() {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--accueil">
      <h1 className="ecran__titre">{t('accueil.titre')}</h1>
      <div className="ecran__actions">
        <Bouton variante="primaire">{t('accueil.nouvellePartie')}</Bouton>
      </div>
    </main>
  )
}
