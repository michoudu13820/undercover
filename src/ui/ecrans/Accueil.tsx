import { useI18n } from '../../i18n/useI18n'
import type { Installation } from '../../partage/installation'
import { VERSION_APP } from '../../partage/version'
import { Bouton } from '../composants/Bouton'
import { BoutonInstaller } from '../composants/BoutonInstaller'
import { pluriel } from '../pluriel'

interface Props {
  /** Ouvre la préparation, préremplie par la liste mémorisée (F-001-1). */
  surNouvellePartie: () => void
  /** Historique des parties (F-003). */
  surHistorique: () => void
  /** Classement cumulé (F-004). */
  surClassement: () => void
  /** Paires de mots perso (F-002). */
  surMesPaires: () => void
  /** Export / import des données (NF-005). */
  surSauvegarde: () => void
  /** Ouvre les règles du jeu (UX-006). */
  surRegles: () => void
  /** Réglages de l'appareil (F-022). */
  surReglages: () => void
  /** Installation de l'app (F-024) : bouton masqué une fois installée. */
  installation: Installation
  /** Parties jouées depuis le dernier export quand le rappel est dû (F-024 Req-3), sinon `null`. */
  rappel: number | null
  /** Export de NF-005 (date mémorisée). */
  surExporter: () => void
  /** « Plus tard » : rappel reporté de 10 parties. */
  surPlusTard: () => void
}

/** Accueil hors partie. */
export function Accueil({
  surNouvellePartie,
  surHistorique,
  surClassement,
  surMesPaires,
  surSauvegarde,
  surRegles,
  surReglages,
  installation,
  rappel,
  surExporter,
  surPlusTard,
}: Props) {
  const { t, lang } = useI18n()
  return (
    <main className="ecran ecran--accueil">
      <h1 className="ecran__titre">{t('accueil.titre')}</h1>
      {rappel !== null && (
        <section className="rappel-sauvegarde">
          <p className="rappel-sauvegarde__texte" role="status">
            {t(`rappel.texte.${pluriel(lang, rappel)}`, { nombre: String(rappel) })}
          </p>
          <div className="rappel-sauvegarde__actions">
            <Bouton onClick={surPlusTard}>{t('rappel.plusTard')}</Bouton>
            <Bouton variante="primaire" onClick={surExporter}>
              {t('rappel.exporter')}
            </Bouton>
          </div>
        </section>
      )}
      {/* Audit UX du 2026-12-10, constat 9 : l'icône d'espion (F-006), décorative, au centre ;
          masque CSS dans la couleur du texte (lisible en clair et en sombre). */}
      <span
        className="accueil__illustration"
        aria-hidden="true"
        data-testid="accueil-illustration"
      />
      <div className="ecran__actions">
        <Bouton variante="primaire" onClick={surNouvellePartie}>
          {t('accueil.nouvellePartie')}
        </Bouton>
        {/* Constat 27 : les secondaires sur deux colonnes, les règles d'abord (groupe qui découvre). */}
        <div className="accueil__secondaires">
          <Bouton onClick={surRegles}>{t('accueil.regles')}</Bouton>
          <Bouton onClick={surHistorique}>{t('accueil.historique')}</Bouton>
          <Bouton onClick={surClassement}>{t('accueil.classement')}</Bouton>
          <Bouton onClick={surMesPaires}>{t('accueil.mesPaires')}</Bouton>
          <Bouton onClick={surSauvegarde}>{t('accueil.sauvegarde')}</Bouton>
          <Bouton onClick={surReglages}>{t('accueil.reglages')}</Bouton>
        </div>
        <BoutonInstaller installation={installation} className="accueil__installer" />
      </div>
      {/* F-025 Req-3 : mention discrète, non interactive, toujours en dernier. */}
      <p className="accueil__version">{t('apropos.version', { version: VERSION_APP })}</p>
    </main>
  )
}
