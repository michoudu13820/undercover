import { useMemo } from 'react'
import { calculerClassement } from '../../classement'
import type { Historique } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'
import { pluriel } from '../pluriel'

interface Props {
  historique: Historique
  surRetour: () => void
}

/** Classement cumulé (F-004), dérivé de l'historique. */
export function Classement({ historique, surRetour }: Props) {
  const { t, lang } = useI18n()
  const lignes = useMemo(() => calculerClassement(historique), [historique])
  return (
    <main className="ecran ecran--classement">
      <h1 className="ecran__titre">{t('classement.titre')}</h1>
      {lignes.length === 0 ? (
        <p className="ecran__vide">{t('historique.vide')}</p>
      ) : (
        <ol className="classement__lignes" aria-label={t('classement.liste')}>
          {lignes.map(({ rang, nom, points, parties, victoires }) => (
            <li
              key={nom}
              className={`carte-classement${rang === 1 ? ' carte-classement--premier' : ''}`}
            >
              <span className="carte-classement__rang">{rang}</span>
              <span className="carte-classement__nom">{nom}</span>
              <span className="carte-classement__points">
                {t('fin.points', { points: String(points) })}
              </span>
              <span className="carte-classement__detail">
                {t('classement.detail', {
                  parties: t(`classement.parties.${pluriel(lang, parties)}`, {
                    nombre: String(parties),
                  }),
                  victoires: t(`classement.victoires.${pluriel(lang, victoires)}`, {
                    nombre: String(victoires),
                  }),
                })}
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton variante="primaire" onClick={surRetour}>
          {t('classement.retour')}
        </Bouton>
      </div>
    </main>
  )
}
