import { useEffect, useId, useState, type MouseEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import {
  lieDe,
  motDe,
  ordreDeParole,
  roleDe,
  rolesSpeciauxDe,
  rolesSpeciauxReveles,
  type Partie,
} from '../../partie'
import { Confirmation } from './Confirmation'
import { FaceCarte } from './FaceCarte'

interface Props {
  partie: Partie
  /** Index du premier à parler (tiré au début du tour). */
  premier: number
}

/**
 * Cartes du tour de parole (F-001 Req-5, Req-13 ; choix utilisateur du 2026-12-03) : une carte par
 * joueur en vie dans l'ordre de parole - numéro en grand, prénom dessous -, puis les éliminés
 * (sans numéro, rôle révélé). Toucher sa carte puis « Je confirme, je suis bien <nom> » montre son
 * mot, par-dessus l'écran ; la carte retournée n'existe que dans l'interface (jamais enregistrée)
 * et se recache si la page passe en arrière-plan.
 */
export function TuilesJoueurs({ partie, premier }: Props) {
  const { t } = useI18n()
  const idBase = useId()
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

  const ordre = ordreDeParole(partie, premier)
  const elimines = partie.joueurs.flatMap((joueur, i) => (joueur.elimine ? [i] : []))
  const nomAConfirmer = partie.joueurs.find(({ id }) => id === aConfirmer)?.nom

  return (
    <>
      <ol className="tuiles" aria-label={t('discussion.ordre')}>
        {[...ordre, ...elimines].map((indice, rang) => {
          const { id, nom, elimine } = partie.joueurs[indice]
          const numero = elimine ? null : String(rang + 1)
          const visible = retournee === id
          const role = roleDe(partie, id)
          // Rôle spécial connu de tous : éliminé, ou Justicier qui a tranché (F-007 Req-4).
          const reveles = rolesSpeciauxReveles(partie, id)
          const decrits = reveles.length > 0 && !visible
          // A11Y-008 : le libellé « 1. Alice » ne masque pas le rôle révélé, lu en description.
          const idReveles = `${idBase}-${id}-reveles`
          return (
            <li key={id} className={visible ? 'cartes__retournee' : undefined}>
              <button
                type="button"
                className={`carte tuile${visible ? ' carte--retournee' : ''}${elimine ? ' tuile--eliminee' : ''}`}
                disabled={elimine || (retournee !== null && !visible)}
                aria-label={
                  numero !== null && !visible ? t('discussion.carte', { numero, nom }) : undefined
                }
                aria-describedby={decrits ? idReveles : undefined}
                onClick={(evenement) => toucher(id, evenement)}
              >
                {numero !== null && !visible && (
                  <span className="tuile__numero" aria-hidden="true">
                    {numero}
                  </span>
                )}
                <span className="tuile__nom">{nom}</span>
                {/* Éliminé : rôle révélé à tous (Req-6), sans confirmation (Req-13). */}
                {elimine && role && <span className="carte__aide">{t(`role.${role}`)}</span>}
                {decrits && (
                  <span id={idReveles} className="carte__aide">
                    {reveles.map((role) => t(`roleSpecial.${role}`)).join(', ')}
                  </span>
                )}
                {visible && role && (
                  <FaceCarte
                    mot={motDe(role, partie.paire)}
                    rolesSpeciaux={rolesSpeciauxDe(partie, id)}
                    optionRolesSpeciaux={(partie.rolesSpeciaux?.length ?? 0) > 0}
                    lie={partie.joueurs.find((j) => j.id === lieDe(partie, id))?.nom ?? null}
                  />
                )}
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
