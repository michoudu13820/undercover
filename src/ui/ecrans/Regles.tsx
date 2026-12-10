import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'

interface Props {
  surRetour: () => void
}

/**
 * Sections des règles, dans l'ordre de lecture (clés `regles.<section>.titre` / `.texte`) : le jeu
 * de base d'abord, points compris, puis les rôles spéciaux en option (audit 2026-12-07, constat 9).
 */
const SECTIONS = ['roles', 'parole', 'vote', 'mrWhite', 'points', 'rolesSpeciaux'] as const

/** Sous-sections de « Rôles spéciaux » (F-007 Req-11, F-011) : toujours affichées. */
const ROLES_SPECIAUX = ['fantome', 'vengeur', 'justicier', 'cupidon'] as const

/** Règles du jeu (UX-006), courtes, pour un groupe qui découvre Undercover. */
export function Regles({ surRetour }: Props) {
  const { t } = useI18n()
  return (
    <main className="ecran ecran--regles">
      <h1 className="ecran__titre">{t('regles.titre')}</h1>
      {SECTIONS.map((section) => (
        <section key={section} className="regles__section">
          <h2 className="regles__titre">{t(`regles.${section}.titre`)}</h2>
          <p>{t(`regles.${section}.texte`)}</p>
          {section === 'rolesSpeciaux' &&
            ROLES_SPECIAUX.map((role) => (
              <section key={role} className="regles__sous-section">
                <h3 className="regles__sous-titre">{t(`regles.${role}.titre`)}</h3>
                <p>{t(`regles.${role}.texte`)}</p>
              </section>
            ))}
        </section>
      ))}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton variante="primaire" onClick={surRetour}>
          {t('regles.retour')}
        </Bouton>
      </div>
    </main>
  )
}
