import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'

interface Props {
  /** Ouvre la préparation, préremplie par la liste mémorisée (F-001-1). */
  surNouvellePartie: () => void
  /** Historique des parties (F-003). */
  surHistorique: () => void
  /** Classement cumulé (F-004). */
  surClassement: () => void
  /** Paires de mots perso (F-002). */
  surMesPaires: () => void
  /** Export / import des données (NF-005). */
  surSauvegarde: () => void
  /** Ouvre les règles du jeu (UX-006). */
  surRegles: () => void
}

/** Accueil hors partie. */
export function Accueil({
  surNouvellePartie,
  surHistorique,
  surClassement,
  surMesPaires,
  surSauvegarde,
  surRegles,
}: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--accueil">
      <h1 className="ecran__titre">{t('accueil.titre')}</h1>
      <div className="ecran__actions">
        <Bouton variante="primaire" onClick={surNouvellePartie}>
          {t('accueil.nouvellePartie')}
        </Bouton>
        {/* Constat 27 : les secondaires sur deux colonnes, les règles d'abord (groupe qui découvre). */}
        <div className="accueil__secondaires">
          <Bouton onClick={surRegles}>{t('accueil.regles')}</Bouton>
          <Bouton onClick={surHistorique}>{t('accueil.historique')}</Bouton>
          <Bouton onClick={surClassement}>{t('accueil.classement')}</Bouton>
          <Bouton onClick={surMesPaires}>{t('accueil.mesPaires')}</Bouton>
          <Bouton onClick={surSauvegarde}>{t('accueil.sauvegarde')}</Bouton>
        </div>
      </div>
    </main>
  )
}
