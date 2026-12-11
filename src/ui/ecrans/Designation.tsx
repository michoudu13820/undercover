import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import {
  rolesSpeciauxReveles,
  type ActionPartie,
  type OrigineDesignation,
  type Partie,
} from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'

interface Props {
  partie: Partie
  joueurId: string
  origine: OrigineDesignation
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/** Mention de l'origine (F-015 Req-4) : seulement après un tirage ou un choix du Justicier. */
const MENTIONS = {
  tirage: 'designation.origine.tirage',
  justicier: 'designation.origine.justicier',
} as const

/**
 * État `Designation` (F-015) : l'éliminé du vote est désigné sur une grande carte face cachée ; son
 * rôle n'est pas dans la page. « Révéler son rôle » l'élimine (écran d'élimination) ; « Annuler »,
 * Échap ou le retour du système reviennent au vote (ou au revote), sans aucun effet.
 */
export function Designation({ partie, joueurId, origine, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const idCarte = useId()
  const reveler = useRef<HTMLButtonElement>(null)
  const nom = partie.joueurs.find((joueur) => joueur.id === joueurId)?.nom ?? ''
  // Seul un rôle spécial déjà révélé (Justicier qui a tranché) est affiché, comme au vote.
  const reveles = rolesSpeciauxReveles(partie, joueurId)
  const mention = origine === 'tirage' || origine === 'justicier' ? MENTIONS[origine] : null

  const annuler = () => surAction({ type: 'annulerDesignation' })
  const annulerCourant = useRef(annuler)
  useEffect(() => {
    annulerCourant.current = annuler
  })

  useEffect(() => {
    reveler.current?.focus()
    // Échap = Annuler, sauf confirmation d'abandon ouverte (qui a son propre Échap, A11Y-001).
    const surTouche = (evenement: KeyboardEvent) => {
      const confirmationOuverte = document.querySelector('[role="alertdialog"]') !== null
      if (evenement.key === 'Escape' && !confirmationOuverte) annulerCourant.current()
    }
    document.addEventListener('keydown', surTouche)
    return () => document.removeEventListener('keydown', surTouche)
  }, [])

  return (
    <main className="ecran ecran--designation">
      <h1 className="ecran__titre">{t('vote.titre')}</h1>
      {/* Même gabarit que la carte d'élimination (UX-005), face cachée. */}
      <section className="carte carte--annonce carte--designee" aria-labelledby={idCarte}>
        <p id={idCarte} className="elimination__annonce">
          {t('designation.carte', { nom })}
        </p>
        {reveles.length > 0 && (
          <p className="designation__role">
            {reveles.map((role) => t(`roleSpecial.${role}`)).join(', ')}
          </p>
        )}
      </section>
      {mention && <p className="designation__origine">{t(mention)}</p>}
      <div className="ecran__actions">
        <Bouton
          ref={reveler}
          variante="primaire"
          // A11Y-009 : au focus, le nom du joueur désigné est lu.
          aria-describedby={idCarte}
          onClick={(evenement) => {
            // 2e appui d'un double tap arrivé ici depuis la carte du vote : ignoré.
            if (evenement.detail <= 1) surAction({ type: 'reveler' })
          }}
        >
          {t('designation.reveler')}
        </Bouton>
        <Bouton
          onClick={(evenement) => {
            if (evenement.detail <= 1) annuler()
          }}
        >
          {t('designation.annuler')}
        </Bouton>
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>
    </main>
  )
}
