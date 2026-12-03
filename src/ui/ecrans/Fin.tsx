import { useState } from 'react'
import { pointsDe } from '../../classement'
import type { ResultatDePartie } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import type { ResultatFin } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { Confirmation } from '../composants/Confirmation'

interface Props {
  resultat: ResultatDePartie
  /** Issue de l'enregistrement dans l'historique (F-001 Req-10). */
  enregistrement: ResultatFin
  surReessayer: () => void
  /** Après confirmation : partie effacée, résultat perdu, retour à l'accueil. */
  surContinuerSansEnregistrer: () => void
  surRejouer: () => void
  surAccueil: () => void
}

/**
 * État `Terminee` (F-001 Req-8) : camp gagnant, rôle, mot et points de chaque joueur (barème de
 * `classement`, calculé à l'affichage), les deux mots. Pas d'abandon ici (Req-12). Tant que le
 * résultat n'est pas enregistré : « Réessayer », ou « Continuer sans enregistrer » confirmé.
 */
export function Fin({
  resultat,
  enregistrement,
  surReessayer,
  surContinuerSansEnregistrer,
  surRejouer,
  surAccueil,
}: Props) {
  const { t } = useI18n()
  const [confirmer, setConfirmer] = useState(false)
  const gagnant = resultat.joueurs.find((joueur) => joueur.id === resultat.gagnantMrWhiteId)?.nom
  // UX-001 : ceux qui ont marqué des points d'abord (tri stable : ordre de la liste sinon).
  const joueurs = resultat.joueurs
    .map((joueur) => ({ ...joueur, points: pointsDe(resultat, joueur.id) }))
    .sort((a, b) => b.points - a.points)
  return (
    <main className="ecran ecran--fin">
      <h1 className="ecran__titre">{t(`fin.titre.${resultat.campGagnant}`)}</h1>
      {gagnant !== undefined && (
        <p className="fin__gagnant">{t('fin.mrWhite.gagnant', { nom: gagnant })}</p>
      )}
      {/* UX-010 : les deux mots une seule fois, en haut. */}
      <section className="fin__mots" aria-label={t('fin.mots')}>
        <p>{t('fin.motCivils', { mot: resultat.paire.motCivils })}</p>
        <p>{t('fin.motUndercover', { mot: resultat.paire.motUndercover })}</p>
      </section>
      <ul className="fin__joueurs" aria-label={t('fin.joueurs')}>
        {joueurs.map(({ id, nom, role, elimineAuTour, points }) => (
          <li
            key={id}
            className={`carte-fin${points > 0 ? ' carte-fin--gagnant' : ''}${elimineAuTour === null ? '' : ' carte-fin--elimine'}`}
          >
            <span className="carte-fin__nom">{nom}</span>
            <span className="carte-fin__points">{t('fin.points', { points: String(points) })}</span>
            <span className="carte-fin__role">{t(`role.${role}`)}</span>
            {points > 0 && <span className="carte-fin__badge">{t('fin.gagnant')}</span>}
          </li>
        ))}
      </ul>
      {enregistrement.ok ? (
        <div className="ecran__actions ecran__actions--fixes">
          <Bouton variante="primaire" onClick={surRejouer}>
            {t('fin.rejouer')}
          </Bouton>
          <Bouton onClick={surAccueil}>{t('fin.accueil')}</Bouton>
        </div>
      ) : (
        <>
          <p className="champ__erreur" role="alert">
            {t(`fin.erreur.${enregistrement.raison}`)}
          </p>
          <div className="ecran__actions ecran__actions--fixes">
            <Bouton variante="primaire" onClick={surReessayer}>
              {t('fin.reessayer')}
            </Bouton>
            <Bouton onClick={() => setConfirmer(true)}>{t('fin.sansEnregistrer')}</Bouton>
          </div>
          {confirmer && (
            <Confirmation
              question={t('fin.sansEnregistrer.question')}
              detail={t('fin.sansEnregistrer.detail')}
              surOui={surContinuerSansEnregistrer}
              surNon={() => setConfirmer(false)}
            />
          )}
        </>
      )}
    </main>
  )
}
