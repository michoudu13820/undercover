import { useState, type ChangeEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { Horloge } from '../../partage/horloge'
import {
  exporterDonnees,
  importerDonnees,
  type DepotsSauvegarde,
  type ResultatImport,
} from '../../sauvegarde'
import { Bouton } from '../composants/Bouton'
import { pluriel } from '../pluriel'
import type { Telecharger } from '../telechargement'

/** Au-delà, le fichier est refusé sans être lu (donnée non fiable, NF-005 Req-2). */
export const TAILLE_MAX_SAUVEGARDE = 1_000_000

interface Props extends DepotsSauvegarde {
  horloge: Horloge
  telecharger: Telecharger
  surRetour: () => void
}

/** Sauvegarde (NF-005) : export en fichier JSON, import fusionné avec les données présentes. */
export function Sauvegarde({ historique, pairesPerso, horloge, telecharger, surRetour }: Props) {
  const { t, lang } = useI18n()
  const [issue, setIssue] = useState<ResultatImport | null>(null)

  const exporter = () => {
    const { nom, contenu } = exporterDonnees({ historique, pairesPerso, horloge })
    telecharger(nom, contenu)
  }

  const importer = async (evenement: ChangeEvent<HTMLInputElement>) => {
    const champ = evenement.currentTarget
    const fichier = champ.files?.[0]
    if (!fichier) return
    const texte = fichier.size > TAILLE_MAX_SAUVEGARDE ? '' : await fichier.text()
    setIssue(importerDonnees(texte, { historique, pairesPerso }))
    champ.value = ''
  }

  return (
    <main className="ecran ecran--sauvegarde">
      <h1 className="ecran__titre">{t('sauvegarde.titre')}</h1>
      <p className="ecran__texte">{t('sauvegarde.explication')}</p>
      <div className="sauvegarde__actions">
        <Bouton onClick={exporter}>{t('sauvegarde.exporter')}</Bouton>
        <label className="bouton bouton--secondaire sauvegarde__import">
          {t('sauvegarde.importer')}
          <input
            type="file"
            accept=".json,application/json"
            className="sauvegarde__fichier"
            onChange={(evenement) => void importer(evenement)}
          />
        </label>
      </div>
      {issue?.ok === true && (
        <p className="sauvegarde__succes" role="status">
          {t('sauvegarde.succes', {
            parties: t(`classement.parties.${pluriel(lang, issue.parties)}`, {
              nombre: String(issue.parties),
            }),
            paires: t(`sauvegarde.paires.${pluriel(lang, issue.paires)}`, {
              nombre: String(issue.paires),
            }),
          })}
        </p>
      )}
      {issue?.ok === false && (
        <p className="champ__erreur" role="alert">
          {t(`sauvegarde.erreur.${issue.raison}`)}
        </p>
      )}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton variante="primaire" onClick={surRetour}>
          {t('sauvegarde.retour')}
        </Bouton>
      </div>
    </main>
  )
}
