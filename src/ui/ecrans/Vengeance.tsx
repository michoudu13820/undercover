import { useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { ActionPartie, Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { Confirmation } from '../composants/Confirmation'

interface Props {
  partie: Partie
  vengeurId: string
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Vengeance` (F-007 Req-7) : le Vengeur éliminé peut éliminer un joueur en vie, confirmé par
 * « Éliminer <nom> ? » ; « Ne pas se venger », confirmé, passe au test de victoire.
 */
export function Vengeance({ partie, vengeurId, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const [cible, setCible] = useState<string | null>(null)
  const [renoncer, setRenoncer] = useState(false)
  const nomDe = (id: string | null) => partie.joueurs.find((joueur) => joueur.id === id)?.nom ?? ''
  const vivants = partie.joueurs.filter((joueur) => !joueur.elimine)

  return (
    <main className="ecran ecran--vengeance">
      <h1 className="ecran__titre">{t('vengeance.titre')}</h1>
      <p className="distribution__consigne">{t('vengeance.annonce', { nom: nomDe(vengeurId) })}</p>
      <ul className="cibles" aria-label={t('vengeance.liste')}>
        {vivants.map(({ id, nom }) => (
          <li key={id}>
            <button type="button" className="carte cible" onClick={() => setCible(id)}>
              {nom}
            </button>
          </li>
        ))}
      </ul>
      {/* Audit 2026-12-07, constat 10 : « Ne pas se venger » à portée, même à 10 joueurs et plus. */}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton onClick={() => setRenoncer(true)}>{t('vengeance.renoncer')}</Bouton>
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>

      {cible !== null && (
        <Confirmation
          question={t('vengeance.confirmation', { nom: nomDe(cible) })}
          surOui={() => {
            setCible(null)
            surAction({ type: 'eliminer', joueurId: cible })
          }}
          surNon={() => setCible(null)}
        />
      )}
      {renoncer && (
        <Confirmation
          question={t('vengeance.renoncer.question')}
          surOui={() => {
            setRenoncer(false)
            surAction({ type: 'renoncerVengeance' })
          }}
          surNon={() => setRenoncer(false)}
        />
      )}
    </main>
  )
}
