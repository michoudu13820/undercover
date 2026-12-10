import { useState } from 'react'
import type { ResultatDePartie } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import type { ResultatFin } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { Confirmation } from '../composants/Confirmation'
import { DetailResultat } from '../composants/DetailResultat'

interface Props {
  resultat: ResultatDePartie
  /** Issue de l'enregistrement dans l'historique (F-001 Req-10). */
  enregistrement: ResultatFin
  surReessayer: () => void
  /** Après confirmation : partie effacée, résultat perdu, retour à l'accueil. */
  surContinuerSansEnregistrer: () => void
  surRejouer: () => void
  surAccueil: () => void
  /** Raccourci « Bilan de la soirée » (F-020 Req-6) ; absent sans soirée en cours. */
  surBilan?: () => void
  /** Vrai pendant un lancement (« Rejouer ») : le raccourci est inactif. */
  bilanInactif?: boolean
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
  surBilan,
  bilanInactif = false,
}: Props) {
  const { t } = useI18n()
  const [confirmer, setConfirmer] = useState(false)
  return (
    <main className="ecran ecran--fin">
      <DetailResultat resultat={resultat} />
      {enregistrement.ok ? (
        <div className="ecran__actions ecran__actions--fixes">
          <Bouton variante="primaire" onClick={surRejouer}>
            {t('fin.rejouer')}
          </Bouton>
          {surBilan && (
            <Bouton disabled={bilanInactif} onClick={surBilan}>
              {t('bilan.ouvrir')}
            </Bouton>
          )}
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
