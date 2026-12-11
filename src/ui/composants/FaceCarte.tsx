import { Fragment } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { RoleSpecial } from '../../partie'

/** F-026 Req-5 : au-delà, le mot (Black Ops One, large) passe en taille réduite. */
const LONGUEUR_MOT_COURT = 12

interface Props {
  /** null pour Mr. White. */
  mot: string | null
  /** Rôles spéciaux de la carte (F-007 Req-3), plusieurs avec le cumul (F-012) ; vide : aucun. */
  rolesSpeciaux?: readonly RoleSpecial[]
  /** Rôles spéciaux en jeu : « Aucun rôle spécial » est alors dit, pour lever le doute. */
  optionRolesSpeciaux?: boolean
  /** Cupidon (F-011) : nom du lié ; null tant qu'il n'a pas choisi sa carte. */
  lie?: string | null
}

/**
 * Face visible d'une carte ou d'une tuile : le mot, ou « Tu es Mr. White » sans mot (F-001 Req-4),
 * puis chaque rôle spécial et son pouvoir quand la partie en compte (F-007 Req-3) ; pour Cupidon,
 * le nom du lié (F-011).
 */
export function FaceCarte({
  mot,
  rolesSpeciaux = [],
  optionRolesSpeciaux = false,
  lie = null,
}: Props) {
  const { t } = useI18n()
  const pouvoir = (roleSpecial: RoleSpecial) =>
    roleSpecial === 'cupidon'
      ? lie === null
        ? t('carte.pouvoir.cupidon.inconnu')
        : t('carte.pouvoir.cupidon', { nom: lie })
      : t(`carte.pouvoir.${roleSpecial}`)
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
        <span
          className={`carte__mot${[...mot].length > LONGUEUR_MOT_COURT ? ' carte__mot--long' : ''}`}
          data-testid="mot-revele"
        >
          {mot}
        </span>
      )}
      {rolesSpeciaux.map((roleSpecial) => (
        <Fragment key={roleSpecial}>
          <span className="carte__role-special">
            {t('carte.roleSpecial', { role: t(`roleSpecial.${roleSpecial}`) })}
          </span>
          <span className="carte__aide">{pouvoir(roleSpecial)}</span>
        </Fragment>
      ))}
      {rolesSpeciaux.length === 0 && optionRolesSpeciaux && (
        <span className="carte__aide">{t('carte.roleSpecial.aucun')}</span>
      )}
      <span className="carte__aide">{t('carte.recacher')}</span>
    </>
  )
}
