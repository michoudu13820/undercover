import { useId } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { roleDe, roleSpecialDe, type ActionPartie, type Partie } from '../../partie'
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
  const roleSpecial = roleSpecialDe(partie, joueurId)
  const idAnnonce = useId()
  return (
    <main className="ecran ecran--elimination">
      <h1 className="ecran__titre">{t('elimination.titre')}</h1>
      {/* UX-005 : le moment que tout le groupe regarde, sur une grande carte. */}
      <section className="carte carte--annonce" aria-labelledby={idAnnonce}>
        <p id={idAnnonce} className="elimination__annonce">
          {t('elimination.annonce', { nom })}
        </p>
        {role && (
          <p className="elimination__role">{t('elimination.role', { role: t(`role.${role}`) })}</p>
        )}
        {roleSpecial && (
          <p className="elimination__role elimination__role--special">
            {t('elimination.roleSpecial', { role: t(`roleSpecial.${roleSpecial}`) })}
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
