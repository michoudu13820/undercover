import { useId, useRef, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import {
  ajouterPairePerso,
  champsEnFaute,
  retirerPairePerso,
  type ChampPairePerso,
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
  // A11Y-012 : champs en cause dans le refus affiché, marqués aria-invalid.
  const [fautifs, setFautifs] = useState<ChampPairePerso[]>([])
  // Audit UX du 2026-12-10, constat 11 : retrait immédiat (F-002), annulable jusqu'à l'action
  // suivante ; « Annuler » réenregistre la liste d'avant le retrait.
  const [retrait, setRetrait] = useState<{ avant: PaireDeMots[]; libelle: string } | null>(null)
  const premierChamp = useRef<HTMLInputElement>(null)
  const secondChamp = useRef<HTMLInputElement>(null)
  const idA = useId()
  const idB = useId()
  const idErreur = useId()

  const enregistrer = (suivantes: PaireDeMots[]) => {
    const issue = depot.enregistrer(suivantes)
    if (!issue.ok) {
      setErreur(issue.raison)
      setFautifs([])
      return false
    }
    setPaires(suivantes)
    setErreur(null)
    setFautifs([])
    setRetrait(null)
    return true
  }

  const retirer = (id: string, libelle: string) => {
    const avant = paires
    if (enregistrer(retirerPairePerso(paires, id))) setRetrait({ avant, libelle })
  }

  const ajouter = (evenement: FormEvent) => {
    evenement.preventDefault()
    const resultat = ajouterPairePerso(paires, motA, motB)
    if (!resultat.ok) {
      const enFaute = champsEnFaute(resultat.erreur, motA, motB)
      setErreur(resultat.erreur)
      setFautifs(enFaute)
      if (enFaute[0]) (enFaute[0] === 'motA' ? premierChamp : secondChamp).current?.focus()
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
            aria-required="true"
            aria-invalid={fautifs.includes('motA') || undefined}
            aria-describedby={erreur ? idErreur : undefined}
            onChange={(e) => setMotA(e.target.value)}
          />
        </label>
        <label className="champ" htmlFor={idB}>
          <span className="champ__libelle">{t('mesPaires.motB')}</span>
          <input
            id={idB}
            ref={secondChamp}
            className="champ__saisie"
            value={motB}
            autoComplete="off"
            aria-required="true"
            aria-invalid={fautifs.includes('motB') || undefined}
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
                  onClick={() => retirer(id, libelle)}
                >
                  {t('mesPaires.retirer.court')}
                </Bouton>
              </li>
            )
          })}
        </ul>
      )}
      <div className="ecran__actions ecran__actions--fixes">
        {/* Dans la barre fixe : visible même quand la liste défile. */}
        {retrait && (
          <div className="paires__retrait">
            <p role="status">{t('mesPaires.retiree', { paire: retrait.libelle })}</p>
            <Bouton onClick={() => enregistrer(retrait.avant)}>{t('mesPaires.annuler')}</Bouton>
          </div>
        )}
        <Bouton onClick={surRetour}>{t('mesPaires.retour')}</Bouton>
      </div>
    </main>
  )
}
