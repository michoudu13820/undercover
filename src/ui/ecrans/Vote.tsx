import { useId, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { ActionPartie, Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { Confirmation } from '../composants/Confirmation'
import { remonterEnHaut } from '../defilement'

interface Props {
  partie: Partie
  /** Joueur tiré au sort après « Égalité », en attente de confirmation (enregistré). */
  tirage: string | null
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Vote` (F-001 Req-6) : le groupe vote à voix haute, puis on désigne l'éliminé, confirmé par
 * « Éliminer <nom> ? » ; « Égalité » tire l'éliminé au sort parmi au moins 2 ex aequo. Une carte
 * par joueur en vie ; pas de tuiles pour revoir son mot ici (choix utilisateur du 2026-12-03).
 */
export function Vote({ partie, tirage, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const [designe, setDesigne] = useState<string | null>(null)
  const [egalite, setEgalite] = useState(false)
  const [exAequo, setExAequo] = useState<readonly string[]>([])
  const idRaison = useId()
  const vivants = partie.joueurs.filter((joueur) => !joueur.elimine)
  const nomDe = (id: string) => partie.joueurs.find((joueur) => joueur.id === id)?.nom ?? ''
  const tirageImpossible = exAequo.length < 2

  const basculer = (id: string) =>
    setExAequo((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  return (
    <main className="ecran ecran--vote">
      <h1 className="ecran__titre">{t('vote.titre')}</h1>
      <p className="distribution__consigne">{t('vote.consigne')}</p>

      {egalite ? (
        <fieldset className="egalite">
          <legend className="egalite__legende">{t('vote.egalite.legende')}</legend>
          <p className="egalite__consigne">{t('vote.egalite.consigne')}</p>
          <ul className="cibles">
            {vivants.map(({ id, nom }) => {
              const choisi = exAequo.includes(id)
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`carte cible${choisi ? ' cible--choisie' : ''}`}
                    aria-pressed={choisi}
                    onClick={() => basculer(id)}
                  >
                    {choisi && (
                      <span className="cible__coche" aria-hidden="true">
                        ✓
                      </span>
                    )}
                    {nom}
                  </button>
                </li>
              )
            })}
          </ul>
          {tirageImpossible && (
            <p id={idRaison} className="raison">
              {t('vote.egalite.raison')}
            </p>
          )}
          <div className="ecran__actions">
            <Bouton
              variante="primaire"
              disabled={tirageImpossible}
              aria-describedby={tirageImpossible ? idRaison : undefined}
              onClick={() => {
                surAction({ type: 'tirerEgalite', joueurIds: exAequo })
                setEgalite(false)
                setExAequo([])
              }}
            >
              {t('vote.egalite.tirer')}
            </Bouton>
            <Bouton onClick={() => setEgalite(false)}>{t('vote.egalite.annuler')}</Bouton>
          </div>
        </fieldset>
      ) : (
        <>
          <ul className="cibles" aria-label={t('vote.liste')}>
            {vivants.map(({ id, nom }) => (
              <li key={id}>
                <button type="button" className="carte cible" onClick={() => setDesigne(id)}>
                  {nom}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="carte carte--egalite"
            onClick={() => {
              setEgalite(true)
              // UX-009 : l'égalité s'ouvre en haut (titre et consigne visibles).
              remonterEnHaut()
            }}
          >
            {t('vote.egalite')}
          </button>
        </>
      )}

      {tirage !== null && (
        <p className="vote__tirage" role="status">
          {t('vote.tirage', { nom: nomDe(tirage) })}
        </p>
      )}

      <div className="ecran__actions">
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>

      {tirage !== null ? (
        <Confirmation
          question={t('vote.confirmation', { nom: nomDe(tirage) })}
          surOui={() => surAction({ type: 'eliminer', joueurId: tirage })}
          surNon={() => surAction({ type: 'annulerTirage' })}
        />
      ) : (
        designe !== null && (
          <Confirmation
            question={t('vote.confirmation', { nom: nomDe(designe) })}
            surOui={() => {
              setDesigne(null)
              surAction({ type: 'eliminer', joueurId: designe })
            }}
            surNon={() => setDesigne(null)}
          />
        )
      )}
    </main>
  )
}
