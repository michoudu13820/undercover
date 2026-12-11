import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { lieDe, roleDe, rolesSpeciauxDe, type ActionPartie, type Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'

interface Props {
  partie: Partie
  joueurId: string
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Elimination` (F-001 Req-6) : le rôle de l'éliminé est révélé à tous, avec son éventuel rôle
 * spécial (F-007 Req-4) ; sans rôle spécial, rien n'en est dit.
 */
export function Elimination({ partie, joueurId, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const nom = partie.joueurs.find((joueur) => joueur.id === joueurId)?.nom ?? ''
  const role = roleDe(partie, joueurId)
  const rolesSpeciaux = rolesSpeciauxDe(partie, joueurId)
  // F-011 : emporté par le destin, l'écran dit à qui il était lié.
  const parDestin = partie.eliminations.some((e) => e.joueurId === joueurId && e.parDestin)
  const nomDuLie = partie.joueurs.find((joueur) => joueur.id === lieDe(partie, joueurId))?.nom
  const idAnnonce = useId()
  const idRole = useId()
  const idDestin = useId()
  const idSpeciaux = useId()
  // A11Y-004 : le focus va sur la carte, lue avec son rôle (une région live montée avec son
  // contenu n'est pas annoncée de façon fiable).
  const carte = useRef<HTMLElement>(null)
  useEffect(() => {
    carte.current?.focus()
  }, [])
  const description = [
    role && idRole,
    parDestin && nomDuLie && idDestin,
    rolesSpeciaux.length > 0 && idSpeciaux,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <main className="ecran ecran--elimination">
      <h1 className="ecran__titre">{t('elimination.titre')}</h1>
      {/* UX-005 : le moment que tout le groupe regarde, sur une grande carte. */}
      {/* F-015 Req-2 : l'annonce du rôle révélé est lue par les lecteurs d'écran. */}
      <section
        ref={carte}
        tabIndex={-1}
        className="carte carte--annonce"
        aria-labelledby={idAnnonce}
        aria-describedby={description || undefined}
        aria-live="polite"
      >
        <p id={idAnnonce} className="elimination__annonce">
          {t('elimination.annonce', { nom })}
        </p>
        {role && (
          <p id={idRole} className="elimination__role">
            {t('elimination.role', { role: t(`role.${role}`) })}
          </p>
        )}
        {/* Audit 2026-12-07, constat 2 : le lien en contexte, sous le camp qui décide de la suite. */}
        {parDestin && nomDuLie && (
          <p id={idDestin} className="elimination__destin">
            {t('elimination.parDestin', { nom: nomDuLie })}
          </p>
        )}
        {/* F-012, audit 2026-12-07 constat 3 : tous ses rôles spéciaux, sur une seule ligne. */}
        {rolesSpeciaux.length > 0 && (
          <p id={idSpeciaux} className="elimination__role elimination__role--special">
            {t(rolesSpeciaux.length > 1 ? 'elimination.rolesSpeciaux' : 'elimination.roleSpecial', {
              role: rolesSpeciaux.map((r) => t(`roleSpecial.${r}`)).join(', '),
            })}
          </p>
        )}
      </section>
      <div className="ecran__actions">
        <Bouton
          variante="primaire"
          onClick={(evenement) => {
            // 2e appui d'un double tap arrivé ici après « Éliminer ? » OUI : ignoré.
            if (evenement.detail <= 1) surAction({ type: 'continuer' })
          }}
        >
          {t('elimination.continuer')}
        </Bouton>
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>
    </main>
  )
}
