import { useId, useState, type FormEvent } from 'react'
import type { LigneClassement } from '../../classement'
import { cleDeJoueur, renommerJoueur, type Historique, type IssueRenommage } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import { normaliserNom, validerNom, type ErreurNom } from '../../partie'
import { pluriel } from '../pluriel'
import { Bouton } from './Bouton'
import { Confirmation } from './Confirmation'

interface Props {
  historique: Historique
  /** Joueur de la fiche : sa clé et son nom affiché au classement. */
  cle: string
  nom: string
  /** Classement depuis toujours, pour la liste de fusion et la détection d'un nom existant. */
  classement: readonly LigneClassement[]
  /** Message laissé par la réécriture précédente (« 3 parties mises à jour. »). */
  annonce: string | null
  surReecrire: (cleSource: string, nouveauNom: string) => IssueRenommage
  /** Export de NF-005 (« Exporter d'abord »), confirmation laissée ouverte (F-024 Req-5). */
  surExporter: () => void
  /** Réécriture faite : la fiche suit le nouveau nom, avec son message. */
  surReecrit: (nouveauNom: string, annonce: string) => void
}

/** Réécriture à confirmer : renommage, fusion choisie, ou fusion proposée par un renommage. */
interface Demande {
  type: 'renommer' | 'fusionner' | 'proposition'
  nouveauNom: string
  modifiees: number
}

type Erreur =
  { type: 'nom'; erreur: Exclude<ErreurNom, 'dejaPris'> } | { type: 'texte'; texte: string }

/**
 * Actions « Renommer » et « Fusionner avec… » de la fiche joueur (F-023, ADR 003) : saisie validée
 * comme un nom de joueur, liste des autres joueurs, refus « même partie », confirmation avec
 * « Exporter d'abord ».
 */
export function ReecritureJoueur({
  historique,
  cle,
  nom,
  classement,
  annonce,
  surReecrire,
  surExporter,
  surReecrit,
}: Props) {
  const { t, lang } = useI18n()
  const ids = { champ: useId(), erreur: useId(), aucun: useId() }
  const [mode, setMode] = useState<'aucun' | 'renommer' | 'fusionner'>('aucun')
  const [saisie, setSaisie] = useState(nom)
  const [erreur, setErreur] = useState<Erreur | null>(null)
  const [demande, setDemande] = useState<Demande | null>(null)
  const autres = classement.filter((ligne) => cleDeJoueur(ligne.nom) !== cle)
  const formatDate = new Intl.DateTimeFormat(lang, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  const ouvrir = (suivant: typeof mode) => {
    setMode(suivant)
    setSaisie(nom)
    setErreur(null)
  }

  /** Aperçu de la réécriture : refus « même partie », ou confirmation avec le nombre de parties. */
  const demander = (type: Demande['type'], nouveauNom: string) => {
    const apercu = renommerJoueur(historique, cle, nouveauNom)
    if (!apercu.ok) {
      setErreur({ type: 'texte', texte: refus(nouveauNom, apercu.date) })
      return
    }
    setErreur(null)
    setDemande({ type, nouveauNom, modifiees: apercu.modifiees })
  }

  const refus = (cible: string, date: string) =>
    t('fiche.reecriture.memePartie', {
      source: nom,
      cible,
      date: formatDate.format(new Date(date)),
    })

  const renommer = (evenement: FormEvent) => {
    evenement.preventDefault()
    const validation = validerNom(saisie, [])
    if (!validation.ok) {
      setErreur({ type: 'nom', erreur: validation.erreur as Exclude<ErreurNom, 'dejaPris'> })
      return
    }
    const existant = autres.find((ligne) => cleDeJoueur(ligne.nom) === cleDeJoueur(validation.nom))
    if (existant) demander('proposition', existant.nom)
    else demander('renommer', validation.nom)
  }

  const fermer = () => {
    setDemande(null)
    setMode('aucun')
  }

  const confirmer = (confirmee: Demande) => {
    fermer()
    const issue = surReecrire(cle, confirmee.nouveauNom)
    if (issue.ok) {
      const succes = t(`fiche.reecriture.succes.${pluriel(lang, issue.modifiees)}`, {
        nombre: String(issue.modifiees),
      })
      surReecrit(
        confirmee.nouveauNom,
        issue.listeEnregistree ? succes : `${succes} ${t('fiche.reecriture.listeNonModifiee')}`,
      )
    } else if (issue.raison === 'memePartie') {
      // Déjà refusé à l'aperçu : seul un historique changé entre-temps (autre onglet) y mène.
      setErreur({ type: 'texte', texte: refus(confirmee.nouveauNom, issue.date) })
    } else {
      setErreur({ type: 'texte', texte: t(`fiche.reecriture.erreur.${issue.raison}`) })
    }
  }

  const noms = demande ? { source: nom, cible: demande.nouveauNom } : null
  const question =
    demande &&
    noms &&
    t(
      demande.type === 'renommer'
        ? 'fiche.renommer.question'
        : demande.type === 'fusionner'
          ? 'fiche.fusionner.question'
          : 'fiche.fusionner.proposition',
      noms,
    )
  const detail =
    demande &&
    noms &&
    [
      ...(demande.type === 'renommer' ? [] : [t('fiche.fusionner.effet', noms)]),
      t(`fiche.reecriture.detail.${pluriel(lang, demande.modifiees)}`, {
        nombre: String(demande.modifiees),
      }),
    ].join(' ')

  return (
    <section className="fiche__section fiche__actions">
      {annonce && (
        <p className="fiche__annonce" role="status">
          {annonce}
        </p>
      )}
      {mode === 'renommer' ? (
        <form
          className="saisie-joueur"
          aria-label={t('fiche.renommer')}
          noValidate
          onSubmit={renommer}
        >
          <label className="champ__libelle" htmlFor={ids.champ}>
            {t('fiche.renommer.champ')}
          </label>
          <div className="saisie-joueur__ligne">
            <input
              id={ids.champ}
              className="champ__saisie"
              type="text"
              autoComplete="off"
              value={saisie}
              aria-invalid={erreur?.type === 'nom' ? true : undefined}
              aria-describedby={erreur ? ids.erreur : undefined}
              onChange={(evenement) => {
                setSaisie(evenement.target.value)
                setErreur(null)
              }}
            />
            <Bouton type="submit" variante="primaire" disabled={normaliserNom(saisie) === nom}>
              {t('fiche.renommer')}
            </Bouton>
          </div>
          <Bouton onClick={() => ouvrir('aucun')}>{t('fiche.annuler')}</Bouton>
        </form>
      ) : mode === 'fusionner' ? (
        <>
          <ul className="fiche__fusion" aria-label={t('fiche.fusionner.liste', { nom })}>
            {autres.map((ligne) => (
              <li key={ligne.nom}>
                <Bouton className="fiche__cible" onClick={() => demander('fusionner', ligne.nom)}>
                  {t('fiche.fusionner.choix', {
                    nom: ligne.nom,
                    parties: t(`classement.parties.${pluriel(lang, ligne.parties)}`, {
                      nombre: String(ligne.parties),
                    }),
                  })}
                </Bouton>
              </li>
            ))}
          </ul>
          <Bouton onClick={() => ouvrir('aucun')}>{t('fiche.annuler')}</Bouton>
        </>
      ) : (
        <div className="fiche__boutons">
          <Bouton onClick={() => ouvrir('renommer')}>{t('fiche.renommer')}</Bouton>
          <Bouton
            disabled={autres.length === 0}
            aria-describedby={autres.length === 0 ? ids.aucun : undefined}
            onClick={() => ouvrir('fusionner')}
          >
            {t('fiche.fusionner')}
          </Bouton>
          {autres.length === 0 && (
            <p id={ids.aucun} className="raison">
              {t('fiche.fusionner.aucun')}
            </p>
          )}
        </div>
      )}
      {erreur && (
        <p id={ids.erreur} className="champ__erreur" role="alert">
          {erreur.type === 'nom' ? t(`preparation.erreur.${erreur.erreur}`) : erreur.texte}
        </p>
      )}
      {demande && question && detail && (
        <Confirmation
          question={question}
          detail={detail}
          surOui={() => confirmer(demande)}
          surNon={fermer}
          autreAction={{ libelle: t('fiche.reecriture.exporter'), surAction: surExporter }}
        />
      )}
    </section>
  )
}
