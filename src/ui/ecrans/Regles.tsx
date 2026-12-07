import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'

interface Props {
  surRetour: () => void
}

/** Sections des règles, dans l'ordre de lecture (clés `regles.<section>.titre` / `.texte`). */
const SECTIONS = [
  'roles',
  'parole',
  'vote',
  'mrWhite',
  // F-007 Req-11 : toujours affichées, que l'option soit utilisée ou non.
  'rolesSpeciaux',
  'fantome',
  'vengeur',
  'justicier',
  'cupidon',
  'points',
] as const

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
