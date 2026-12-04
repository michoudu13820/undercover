import { useId, useRef, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import {
  ajouterPairePerso,
  retirerPairePerso,
  type DepotPairesPerso,
  type ErreurPairePerso,
  type PaireDeMots,
} from '../../mots'
import { Bouton } from '../composants/Bouton'

interface Props {
  depot: DepotPairesPerso
  surRetour: () => void
}

type Erreur = ErreurPairePerso | 'quota' | 'autre'

/** Mes paires de mots (F-002) : ajout validé, retrait immédiat ; tirées avec la banque. */
export function MesPaires({ depot, surRetour }: Props) {
  const { t } = useI18n()
  const [paires, setPaires] = useState<PaireDeMots[]>(() => depot.lire())
  const [motA, setMotA] = useState('')
  const [motB, setMotB] = useState('')
  const [erreur, setErreur] = useState<Erreur | null>(null)
  const premierChamp = useRef<HTMLInputElement>(null)
  const idA = useId()
  const idB = useId()
  const idErreur = useId()

  const enregistrer = (suivantes: PaireDeMots[]) => {
    const issue = depot.enregistrer(suivantes)
    if (!issue.ok) {
      setErreur(issue.raison)
      return false
    }
    setPaires(suivantes)
    setErreur(null)
    return true
  }

  const ajouter = (evenement: FormEvent) => {
    evenement.preventDefault()
    const resultat = ajouterPairePerso(paires, motA, motB)
    if (!resultat.ok) {
      setErreur(resultat.erreur)
      return
    }
    if (enregistrer(resultat.paires)) {
      setMotA('')
      setMotB('')
      premierChamp.current?.focus()
    }
  }

  return (
    <main className="ecran ecran--paires">
      <h1 className="ecran__titre">{t('mesPaires.titre')}</h1>
      <form className="paires__formulaire" onSubmit={ajouter} noValidate>
        <label className="champ" htmlFor={idA}>
          <span className="champ__libelle">{t('mesPaires.motA')}</span>
          <input
            id={idA}
            ref={premierChamp}
            className="champ__saisie"
            value={motA}
            autoComplete="off"
            aria-describedby={erreur ? idErreur : undefined}
            onChange={(e) => setMotA(e.target.value)}
          />
        </label>
        <label className="champ" htmlFor={idB}>
          <span className="champ__libelle">{t('mesPaires.motB')}</span>
          <input
            id={idB}
            className="champ__saisie"
            value={motB}
            autoComplete="off"
            aria-describedby={erreur ? idErreur : undefined}
            onChange={(e) => setMotB(e.target.value)}
          />
        </label>
        {erreur && (
          <p id={idErreur} className="champ__erreur" role="alert">
            {t(`mesPaires.erreur.${erreur}`)}
          </p>
        )}
        <Bouton type="submit" variante="primaire">
          {t('mesPaires.ajouter')}
        </Bouton>
      </form>
      {paires.length === 0 ? (
        <p className="ecran__vide">{t('mesPaires.vide')}</p>
      ) : (
        <ul className="paires__liste" aria-label={t('mesPaires.liste')}>
          {paires.map(({ id, mots: [a, b] }) => {
            const libelle = t('historique.mots', { motCivils: a, motUndercover: b })
            return (
              <li key={id} className="paire-perso">
                <span className="paire-perso__mots">{libelle}</span>
                <Bouton
                  aria-label={t('mesPaires.retirer', { paire: libelle })}
                  onClick={() => enregistrer(retirerPairePerso(paires, id))}
                >
                  {t('mesPaires.retirer.court')}
                </Bouton>
              </li>
            )
          })}
        </ul>
      )}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton onClick={surRetour}>{t('mesPaires.retour')}</Bouton>
      </div>
    </main>
  )
}
