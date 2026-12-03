import { useI18n } from '../../i18n/useI18n'

interface Props {
  /** null pour Mr. White. */
  mot: string | null
}

/** Face visible d'une carte ou d'une tuile : le mot, ou « Tu es Mr. White » sans mot (F-001 Req-4). */
export function FaceCarte({ mot }: Props) {
  const { t } = useI18n()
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
      <span className="carte__aide">{t('carte.recacher')}</span>
    </>
  )
}
