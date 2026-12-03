import { useEffect, useRef, useState, type RefObject } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { motDe, type ActionPartie, type Joueur, type MotsDeLaPartie } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { Confirmation } from '../composants/Confirmation'

interface Props {
  joueurs: readonly Joueur[]
  paire: MotsDeLaPartie
  /** Index du joueur dont c'est le tour. */
  joueur: number
  revele: boolean
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Distribution` (F-001 Req-4) : chaque joueur, dans l'ordre de la liste, confirme son
 * identité puis découvre son mot. Le mot n'est rendu (donc présent dans le DOM) qu'à l'état
 * révélé ; la page passée en arrière-plan masque la carte (TM-02).
 */
export function Distribution({ joueurs, paire, joueur, revele, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const [confirmer, setConfirmer] = useState(false)
  const carteActive = useRef<HTMLButtonElement>(null)
  const boutonMasquer = useRef<HTMLButtonElement>(null)
  const courant = joueurs[joueur]

  useEffect(() => {
    ;(revele ? boutonMasquer : carteActive).current?.focus()
  }, [joueur, revele])

  useEffect(() => {
    if (!revele) return
    const masquerSiCache = () => {
      if (document.visibilityState === 'hidden') surAction({ type: 'masquerAutomatiquement' })
    }
    document.addEventListener('visibilitychange', masquerSiCache)
    return () => document.removeEventListener('visibilitychange', masquerSiCache)
  }, [revele, surAction])

  return (
    <main className="ecran ecran--distribution">
      <h1 className="ecran__titre">{t('distribution.titre')}</h1>

      {revele ? (
        <Revelation
          nom={courant.nom}
          mot={motDe(courant.role, paire)}
          refMasquer={boutonMasquer}
          surMasquer={() => surAction({ type: 'masquer' })}
        />
      ) : (
        <>
          <p className="distribution__consigne">
            {t('distribution.consigne', { nom: courant.nom })}
          </p>
          <ol className="cartes" aria-label={t('distribution.cartes.libelle')}>
            {joueurs.map(({ id, nom }, index) => (
              <li key={id}>
                <button
                  ref={index === joueur ? carteActive : undefined}
                  type="button"
                  className="carte"
                  disabled={index !== joueur}
                  aria-current={index === joueur ? 'step' : undefined}
                  onClick={() => setConfirmer(true)}
                >
                  {nom}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="ecran__actions">
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>

      {confirmer && !revele && (
        <Confirmation
          question={t('distribution.confirmation', { nom: courant.nom })}
          surOui={() => {
            setConfirmer(false)
            surAction({ type: 'reveler', joueur })
          }}
          surNon={() => setConfirmer(false)}
        />
      )}
    </main>
  )
}

interface PropsRevelation {
  nom: string
  /** null pour Mr. White. */
  mot: string | null
  refMasquer: RefObject<HTMLButtonElement | null>
  surMasquer: () => void
}

function Revelation({ nom, mot, refMasquer, surMasquer }: PropsRevelation) {
  const { t } = useI18n()
  return (
    <section className="revelation">
      {mot === null ? (
        <>
          <p className="revelation__mot" data-testid="mot-revele">
            {t('distribution.mrWhite')}
          </p>
          <p className="revelation__aide">{t('distribution.mrWhite.aide')}</p>
        </>
      ) : (
        <>
          <p className="revelation__libelle">{t('distribution.tonMot', { nom })}</p>
          <p className="revelation__mot" data-testid="mot-revele">
            {mot}
          </p>
        </>
      )}
      <Bouton ref={refMasquer} variante="primaire" onClick={surMasquer}>
        {t('distribution.masquer')}
      </Bouton>
    </section>
  )
}
