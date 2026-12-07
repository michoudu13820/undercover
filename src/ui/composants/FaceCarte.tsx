import { useI18n } from '../../i18n/useI18n'
import type { RoleSpecial } from '../../partie'

interface Props {
  /** null pour Mr. White. */
  mot: string | null
  /** Rôle spécial de la carte (F-007 Req-3) ; null : aucun. */
  roleSpecial?: RoleSpecial | null
  /** Rôles spéciaux en jeu : « Aucun rôle spécial » est alors dit, pour lever le doute. */
  optionRolesSpeciaux?: boolean
  /** Cupidon (F-011) : nom du lié ; null tant qu'il n'a pas choisi sa carte. */
  lie?: string | null
}

/**
 * Face visible d'une carte ou d'une tuile : le mot, ou « Tu es Mr. White » sans mot (F-001 Req-4),
 * puis le rôle spécial et son pouvoir quand la partie en compte (F-007 Req-3) ; pour Cupidon, le
 * nom du lié (F-011).
 */
export function FaceCarte({
  mot,
  roleSpecial = null,
  optionRolesSpeciaux = false,
  lie = null,
}: Props) {
  const { t } = useI18n()
  const pouvoir =
    roleSpecial === 'cupidon'
      ? lie === null
        ? t('carte.pouvoir.cupidon.inconnu')
        : t('carte.pouvoir.cupidon', { nom: lie })
      : roleSpecial && t(`carte.pouvoir.${roleSpecial}`)
  return (
    <>
      {mot === null ? (
        <>
          <span className="carte__mot" data-testid="mot-revele">
            {t('distribution.mrWhite')}
          </span>
          <span className="carte__aide">{t('distribution.mrWhite.aide')}</span>
        </>
      ) : (
        <span className="carte__mot" data-testid="mot-revele">
          {mot}
        </span>
      )}
      {roleSpecial !== null ? (
        <>
          <span className="carte__role-special">
            {t('carte.roleSpecial', { role: t(`roleSpecial.${roleSpecial}`) })}
          </span>
          <span className="carte__aide">{pouvoir}</span>
        </>
      ) : (
        optionRolesSpeciaux && <span className="carte__aide">{t('carte.roleSpecial.aucun')}</span>
      )}
      <span className="carte__aide">{t('carte.recacher')}</span>
    </>
  )
}
