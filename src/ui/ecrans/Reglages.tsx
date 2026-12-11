import { useId } from 'react'
import { LANGUES } from '../../i18n/catalogues'
import { useI18n } from '../../i18n/useI18n'
import { VERSION_APP } from '../../partage/version'
import { Bouton } from '../composants/Bouton'
import { ANIMATIONS, TAILLES_TEXTE, THEMES, type Preferences } from '../preferences'

interface Props {
  preferences: Preferences
  /** `navigator.vibrate` existe ici (F-022 Req-6) ; sinon l'interrupteur est désactivé. */
  vibrationsDisponibles: boolean
  /** Dernière écriture refusée par le stockage ; le réglage vaut pour la session. */
  erreurEnregistrement: 'quota' | 'autre' | null
  surChangement: (modification: Partial<Omit<Preferences, 'langue'>>) => void
  surRetour: () => void
}

interface PropsGroupe<T extends string> {
  legende: string
  nom: string
  options: readonly T[]
  valeur: T
  libelle: (option: T) => string
  surChoix: (option: T) => void
}

/** Groupe de boutons radio (`fieldset` / `legend`), une option par ligne, cible ≥ 44 px. */
function GroupeRadio<T extends string>({
  legende,
  nom,
  options,
  valeur,
  libelle,
  surChoix,
}: PropsGroupe<T>) {
  return (
    <fieldset className="reglages__groupe">
      <legend className="reglages__legende">{legende}</legend>
      {options.map((option) => (
        <label key={option} className="role-special">
          <input
            type="radio"
            name={nom}
            className="role-special__case"
            checked={valeur === option}
            onChange={() => surChoix(option)}
          />
          <span className="role-special__nom">{libelle(option)}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Journal des versions du dépôt (F-025 Req-2), ouvert dans un nouvel onglet. */
export const URL_JOURNAL_DES_VERSIONS =
  'https://github.com/michoudu13820/undercover/blob/main/CHANGELOG.md'

/**
 * Réglages de l'appareil (F-022) : langue, thème, taille du texte, animations, vibrations.
 * Chaque choix s'applique dès le changement, sans « Enregistrer ».
 */
export function Reglages({
  preferences,
  vibrationsDisponibles,
  erreurEnregistrement,
  surChangement,
  surRetour,
}: Props) {
  const { t, lang, setLang } = useI18n()
  const id = useId()
  const idRaison = `${id}-raison`
  const vibrationsActives = vibrationsDisponibles && preferences.vibrations
  return (
    <main className="ecran ecran--reglages">
      <h1 className="ecran__titre">{t('reglages.titre')}</h1>
      <GroupeRadio
        legende={t('reglages.langue')}
        nom={`${id}-langue`}
        options={LANGUES}
        valeur={lang}
        libelle={(langue) => t(`reglages.langue.${langue}`)}
        surChoix={setLang}
      />
      <GroupeRadio
        legende={t('reglages.theme')}
        nom={`${id}-theme`}
        options={THEMES}
        valeur={preferences.theme}
        libelle={(theme) => t(`reglages.theme.${theme}`)}
        surChoix={(theme) => surChangement({ theme })}
      />
      <GroupeRadio
        legende={t('reglages.taille')}
        nom={`${id}-taille`}
        options={TAILLES_TEXTE}
        valeur={preferences.tailleTexte}
        libelle={(taille) => t(`reglages.taille.${taille}`)}
        surChoix={(tailleTexte) => surChangement({ tailleTexte })}
      />
      {/* Aperçu : en rem, il suit le cran choisi (multiplicateur posé sur <html>). */}
      <p className="reglages__apercu" aria-hidden="true" data-testid="apercu-taille">
        {t('reglages.taille.apercu')}
      </p>
      <GroupeRadio
        legende={t('reglages.animations')}
        nom={`${id}-animations`}
        options={ANIMATIONS}
        valeur={preferences.animations}
        libelle={(animations) => t(`reglages.animations.${animations}`)}
        surChoix={(animations) => surChangement({ animations })}
      />
      <div className="reglages__groupe">
        <button
          type="button"
          role="switch"
          className="interrupteur"
          aria-checked={vibrationsActives}
          disabled={!vibrationsDisponibles}
          aria-describedby={vibrationsDisponibles ? undefined : idRaison}
          onClick={() => surChangement({ vibrations: !preferences.vibrations })}
        >
          <span className="interrupteur__piste" aria-hidden="true" />
          {t('reglages.vibrations')}
        </button>
        {!vibrationsDisponibles && (
          <p id={idRaison} className="raison">
            {t('reglages.vibrations.indisponible')}
          </p>
        )}
      </div>
      {erreurEnregistrement && (
        <p className="champ__erreur" role="status">
          {t(`reglages.erreur.${erreurEnregistrement}`)}
        </p>
      )}
      {/* F-025 Req-2 : version en service et journal des versions ; ni réglage ni mémorisé. */}
      <section className="a-propos" aria-labelledby={`${id}-a-propos`}>
        <h2 id={`${id}-a-propos`} className="reglages__legende">
          {t('apropos.titre')}
        </h2>
        <p className="a-propos__version">{t('apropos.version', { version: VERSION_APP })}</p>
        <a
          className="a-propos__lien"
          href={URL_JOURNAL_DES_VERSIONS}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t('apropos.journal')} ${t('apropos.nouvelOnglet')}`}
        >
          {t('apropos.journal')}
        </a>
      </section>
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton onClick={surRetour}>{t('reglages.retour')}</Bouton>
      </div>
    </main>
  )
}
