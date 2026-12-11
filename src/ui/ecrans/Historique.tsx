import { useState } from 'react'
import {
  effacerHistorique,
  plusRecentesDAbord,
  type DepotHistorique,
  type Historique as ListeDesParties,
} from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import type { ResultatEcriture } from '../../partage/stockage/stockageVersionne'
import { Bouton } from '../composants/Bouton'
import { Confirmation } from '../composants/Confirmation'
import { DetailResultat } from '../composants/DetailResultat'
import { remonterEnHaut } from '../defilement'
import { pluriel } from '../pluriel'

interface Props {
  historique: DepotHistorique
  /** Export de NF-005 proposé avant l'effacement (F-024 Req-5). */
  surExporter: () => void
  surRetour: () => void
}

/** Historique des parties (F-003) : liste, détail d'une partie, effacement confirmé. */
export function Historique({ historique, surExporter, surRetour }: Props) {
  const { t, lang } = useI18n()
  const [parties, setParties] = useState<ListeDesParties>(() =>
    plusRecentesDAbord(historique.lire()),
  )
  const [ouverteId, setOuverteId] = useState<string | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const [echec, setEchec] = useState<Extract<ResultatEcriture, { ok: false }> | null>(null)
  const ouverte = parties.find((partie) => partie.id === ouverteId)

  const ouvrir = (id: string | null) => {
    setOuverteId(id)
    remonterEnHaut()
  }

  const formatDate = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' })
  if (ouverte) {
    return (
      <main className="ecran ecran--fin">
        {/* Le détail rappelle quand la partie a été jouée (constat 19). */}
        <p className="historique__date">{formatDate.format(new Date(ouverte.date))}</p>
        <DetailResultat resultat={ouverte} />
        <div className="ecran__actions ecran__actions--fixes">
          <Bouton variante="primaire" onClick={() => ouvrir(null)}>
            {t('historique.retour')}
          </Bouton>
        </div>
      </main>
    )
  }

  const effacer = () => {
    setConfirmer(false)
    const issue = effacerHistorique(historique)
    if (issue.ok) {
      setParties([])
      setEchec(null)
    } else {
      setEchec(issue)
    }
  }

  return (
    <main className="ecran ecran--historique">
      <h1 className="ecran__titre">{t('historique.titre')}</h1>
      {parties.length === 0 ? (
        <p className="ecran__vide">{t('historique.vide')}</p>
      ) : (
        <ul className="historique__parties" aria-label={t('historique.liste')}>
          {parties.map((partie) => (
            <li key={partie.id}>
              <button type="button" className="carte-historique" onClick={() => ouvrir(partie.id)}>
                <span className="carte-historique__date">
                  {formatDate.format(new Date(partie.date))}
                </span>
                <span className="carte-historique__camp">
                  {t(`fin.titre.${partie.campGagnant}`)}
                </span>
                <span className="carte-historique__mots">
                  {t('historique.mots', {
                    motCivils: partie.paire.motCivils,
                    motUndercover: partie.paire.motUndercover,
                  })}
                </span>
                <span className="carte-historique__joueurs">
                  {t(`historique.joueurs.${pluriel(lang, partie.joueurs.length)}`, {
                    nombre: String(partie.joueurs.length),
                  })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {echec && (
        <p className="champ__erreur" role="alert">
          {t(`historique.erreur.${echec.raison}`)}
        </p>
      )}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton variante="primaire" onClick={surRetour}>
          {t('historique.retour')}
        </Bouton>
        {parties.length > 0 && (
          <Bouton variante="danger" onClick={() => setConfirmer(true)}>
            {t('historique.effacer')}
          </Bouton>
        )}
      </div>
      {confirmer && (
        <Confirmation
          question={t('historique.effacer.question')}
          detail={t('historique.effacer.detail')}
          surOui={effacer}
          surNon={() => setConfirmer(false)}
          autreAction={{ libelle: t('historique.effacer.exporter'), surAction: surExporter }}
        />
      )}
    </main>
  )
}
