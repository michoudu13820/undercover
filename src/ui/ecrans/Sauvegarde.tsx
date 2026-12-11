import { useEffect, useState, type ChangeEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import type { Installation } from '../../partage/installation'
import type { StockagePersistant } from '../../partage/stockagePersistant'
import { importerDonnees, type DepotsSauvegarde, type ResultatImport } from '../../sauvegarde'
import { Bouton } from '../composants/Bouton'
import { BoutonInstaller } from '../composants/BoutonInstaller'
import { pluriel } from '../pluriel'
import { useEtatInstallation } from '../useEtatInstallation'

/** Au-delà, le fichier est refusé sans être lu (donnée non fiable, NF-005 Req-2). */
export const TAILLE_MAX_SAUVEGARDE = 1_000_000

interface Props extends DepotsSauvegarde {
  /** Export de NF-005, date mémorisée (F-024) ; rend le nom du fichier téléchargé. */
  surExporter: () => string
  /** Date du dernier export (ISO 8601), absente si jamais fait sur cet appareil. */
  dernierExport: string | undefined
  installation: Installation
  persistance: StockagePersistant
  surRetour: () => void
}

/**
 * Sauvegarde (NF-005) : export en fichier JSON, import fusionné avec les données présentes ;
 * état de protection factuel, sans verdict (F-024 Req-4).
 */
export function Sauvegarde({
  historique,
  pairesPerso,
  surExporter,
  dernierExport,
  installation,
  persistance,
  surRetour,
}: Props) {
  const { t, lang } = useI18n()
  const [issue, setIssue] = useState<ResultatImport | null>(null)
  // Audit UX du 2026-12-10, constat 10 : le téléchargement est souvent discret, l'écran le dit.
  const [fichierExporte, setFichierExporte] = useState<string | null>(null)
  const installee = useEtatInstallation(installation) === 'installee'
  // `undefined` tant que le navigateur n'a pas répondu : la ligne attend sa réponse.
  const [persistant, setPersistant] = useState<boolean | null | undefined>(undefined)
  useEffect(() => {
    let actif = true
    void persistance.estPersistant().then((reponse) => {
      if (actif) setPersistant(reponse)
    })
    return () => {
      actif = false
    }
  }, [persistance])
  const formatDate = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' })

  const importer = async (evenement: ChangeEvent<HTMLInputElement>) => {
    const champ = evenement.currentTarget
    const fichier = champ.files?.[0]
    if (!fichier) return
    const texte = fichier.size > TAILLE_MAX_SAUVEGARDE ? '' : await fichier.text()
    setFichierExporte(null)
    setIssue(importerDonnees(texte, { historique, pairesPerso }))
    champ.value = ''
  }

  return (
    <main className="ecran ecran--sauvegarde">
      <h1 className="ecran__titre">{t('sauvegarde.titre')}</h1>
      <p className="ecran__texte">{t('sauvegarde.explication')}</p>
      <ul className="sauvegarde__protection" aria-label={t('sauvegarde.protection.liste')}>
        <li>
          {dernierExport
            ? t('sauvegarde.protection.dernierExport', {
                date: formatDate.format(new Date(dernierExport)),
              })
            : t('sauvegarde.protection.aucunExport')}
        </li>
        <li className="sauvegarde__installation">
          <span>{t(`sauvegarde.protection.installee.${installee ? 'oui' : 'non'}`)}</span>
          <BoutonInstaller installation={installation} />
        </li>
        {persistant !== undefined && (
          <li>
            {t(
              `sauvegarde.protection.persistant.${persistant === null ? 'inconnu' : persistant ? 'oui' : 'non'}`,
            )}
          </li>
        )}
      </ul>
      <div className="sauvegarde__actions">
        <Bouton
          variante="primaire"
          onClick={() => {
            setIssue(null)
            setFichierExporte(surExporter())
          }}
        >
          {t('sauvegarde.exporter')}
        </Bouton>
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
      {fichierExporte && (
        <p className="sauvegarde__succes" role="status">
          {t('sauvegarde.exporte', { nom: fichierExporte })}
        </p>
      )}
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
        <Bouton onClick={surRetour}>{t('sauvegarde.retour')}</Bouton>
      </div>
    </main>
  )
}
