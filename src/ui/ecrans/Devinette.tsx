import { useId, useState, type FormEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import {
  validerDevinette,
  type ActionPartie,
  type ErreurDevinette,
  type Partie,
} from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'

interface Props {
  partie: Partie
  /** Le Mr. White éliminé. */
  joueurId: string
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `DevinetteMrWhite` (F-001 Req-7) : le Mr. White éliminé saisit le mot des Civils
 * (1 à 30 caractères). Une réponse fausse ne révèle pas le mot : il apparaît en fin de partie.
 */
export function Devinette({ partie, joueurId, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const [saisie, setSaisie] = useState('')
  const [erreur, setErreur] = useState<ErreurDevinette | null>(null)
  const id = useId()
  const nom = partie.joueurs.find((joueur) => joueur.id === joueurId)?.nom ?? ''

  const valider = (evenement: FormEvent) => {
    evenement.preventDefault()
    const resultat = validerDevinette(saisie)
    if (!resultat.ok) {
      setErreur(resultat.erreur)
      return
    }
    surAction({ type: 'deviner', reponse: resultat.reponse })
  }

  return (
    <main className="ecran ecran--devinette">
      <h1 className="ecran__titre">{t('devinette.titre')}</h1>
      <p className="distribution__consigne">{t('devinette.consigne', { nom })}</p>
      <form className="saisie-joueur" noValidate onSubmit={valider}>
        <label className="champ__libelle" htmlFor={`${id}-champ`}>
          {t('devinette.libelle')}
        </label>
        <div className="saisie-joueur__ligne">
          <input
            id={`${id}-champ`}
            className="champ__saisie"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={saisie}
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? `${id}-erreur` : undefined}
            onChange={(evenement) => {
              setSaisie(evenement.target.value)
              setErreur(null)
            }}
          />
          <Bouton type="submit" variante="primaire">
            {t('devinette.valider')}
          </Bouton>
        </div>
        {erreur && (
          <p id={`${id}-erreur`} className="champ__erreur" role="alert">
            {t(`devinette.erreur.${erreur}`)}
          </p>
        )}
      </form>
      <div className="ecran__actions">
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>
    </main>
  )
}
