import { useEffect, useState, type MouseEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { motDe, roleDe, type Partie } from '../../partie'
import { Confirmation } from './Confirmation'
import { FaceCarte } from './FaceCarte'

interface Props {
  partie: Partie
}

/**
 * Tuiles des joueurs pendant la partie (F-001 Req-13) : chacun revoit son mot après
 * « Je confirme, je suis bien <nom> ». La tuile retournée n'existe que dans l'interface (jamais
 * enregistrée) et se recache si la page passe en arrière-plan.
 */
export function TuilesJoueurs({ partie }: Props) {
  const { t } = useI18n()
  const [aConfirmer, setAConfirmer] = useState<string | null>(null)
  const [retournee, setRetournee] = useState<string | null>(null)

  useEffect(() => {
    if (retournee === null) return
    const masquerSiCache = () => {
      if (document.visibilityState === 'hidden') setRetournee(null)
    }
    document.addEventListener('visibilitychange', masquerSiCache)
    return () => document.removeEventListener('visibilitychange', masquerSiCache)
  }, [retournee])

  const toucher = (joueurId: string, evenement: MouseEvent) => {
    if (retournee === joueurId) {
      if (evenement.detail <= 1) setRetournee(null)
    } else {
      setAConfirmer(joueurId)
    }
  }

  const nomAConfirmer = partie.joueurs.find(({ id }) => id === aConfirmer)?.nom

  return (
    <>
      <ol className="tuiles" aria-label={t('tuiles.libelle')}>
        {partie.joueurs.map(({ id, nom, elimine }) => {
          const visible = retournee === id
          const role = roleDe(partie, id)
          return (
            <li key={id} className={visible ? 'cartes__retournee' : undefined}>
              <button
                type="button"
                className={`carte tuile${visible ? ' carte--retournee' : ''}${elimine ? ' tuile--eliminee' : ''}`}
                disabled={elimine || (retournee !== null && !visible)}
                onClick={(evenement) => toucher(id, evenement)}
              >
                <span className="tuile__nom">{nom}</span>
                {/* Éliminé : rôle révélé à tous (Req-6), sans confirmation (Req-13). */}
                {elimine && role && <span className="carte__aide">{t(`role.${role}`)}</span>}
                {visible && role && <FaceCarte mot={motDe(role, partie.paire)} />}
              </button>
            </li>
          )
        })}
      </ol>
      {aConfirmer !== null && nomAConfirmer !== undefined && (
        <Confirmation
          question={t('tuiles.confirmation', { nom: nomAConfirmer })}
          surOui={() => {
            setRetournee(aConfirmer)
            setAConfirmer(null)
          }}
          surNon={() => setAConfirmer(null)}
        />
      )}
    </>
  )
}
