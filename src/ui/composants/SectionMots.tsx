import { ChevronDown, ChevronUp } from 'lucide-react'
import { useId, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import {
  CATEGORIES,
  estFiltreActif,
  NIVEAUX,
  type Categorie,
  type Niveau,
  type ReglagesDuTirage,
} from '../../mots'
import { pluriel } from '../pluriel'
import { Bouton } from './Bouton'

/** Banque de la langue : en cours de chargement, indisponible (échec journalisé) ou prête. */
export type EtatBanque = 'chargement' | 'indisponible' | 'prete'

interface Props {
  /** Réglages affichés ; `seulementMesPaires` déjà forcé à faux sans paire perso. */
  mots: ReglagesDuTirage
  etatBanque: EtatBanque
  nbPairesPerso: number
  /** Paires candidates au tirage ; null pendant le chargement de la banque (« … »). */
  nbDisponibles: number | null
  /** F-017 Req-2 : option cochée et toutes les paires perso jouées récemment. */
  persoToutesRecentes: boolean
  surSeulementMesPaires: () => void
  surCategorie: (categorie: Categorie) => void
  surToutesCategories: (cochees: boolean) => void
  surNiveau: (niveau: Niveau | null) => void
}

/** Section « Mots » de la préparation (F-016 Req-2, F-017 Req-1) : repliée par défaut. */
export function SectionMots({
  mots,
  etatBanque,
  nbPairesPerso,
  nbDisponibles,
  persoToutesRecentes,
  surSeulementMesPaires,
  surCategorie,
  surToutesCategories,
  surNiveau,
}: Props) {
  const { t, lang } = useI18n()
  const [ouverte, setOuverte] = useState(false)
  const id = useId()
  const ids = {
    contenu: `${id}-contenu`,
    case: `${id}-case`,
    compte: `${id}-compte`,
    raison: `${id}-raison`,
  }
  const { filtre, seulementMesPaires } = mots
  const filtreActif = estFiltreActif(filtre)
  const filtresInactifs = seulementMesPaires || etatBanque === 'indisponible'
  const nombre = nbDisponibles === null ? '…' : String(nbDisponibles)
  const forme = nbDisponibles === null ? 'other' : pluriel(lang, nbDisponibles)

  const resume = () => {
    if (seulementMesPaires) return t('mots.resume.seulement', { nombre })
    if (!filtreActif) return t('mots.resume.toutes', { nombre })
    const parties = [
      ...(filtre.niveau ? [t(`mots.niveau.${filtre.niveau}`)] : []),
      ...(filtre.categories.length < CATEGORIES.length
        ? [
            t(`mots.resume.categories.${pluriel(lang, filtre.categories.length)}`, {
              nombre: String(filtre.categories.length),
            }),
          ]
        : []),
    ]
    return t('mots.resume.filtre', {
      filtre: parties.join(' · '),
      paires: t(`mots.paires.${forme}`, { nombre }),
    })
  }

  return (
    <section className="roles-speciaux section-mots">
      <h2 className="repartition__titre">
        <button
          type="button"
          className="section-mots__entete"
          aria-expanded={ouverte}
          aria-controls={ids.contenu}
          onClick={() => setOuverte(!ouverte)}
        >
          <span className="section-mots__titre">{t('mots.titre')}</span>{' '}
          <span className="section-mots__resume">{resume()}</span>
          {ouverte ? (
            <ChevronUp aria-hidden="true" size={20} />
          ) : (
            <ChevronDown aria-hidden="true" size={20} />
          )}
        </button>
      </h2>
      {ouverte && (
        <div id={ids.contenu}>
          <div className="role-special">
            <input
              id={ids.case}
              type="checkbox"
              className="role-special__case"
              checked={seulementMesPaires}
              disabled={nbPairesPerso === 0}
              aria-describedby={nbPairesPerso === 0 ? `${ids.compte} ${ids.raison}` : ids.compte}
              onChange={surSeulementMesPaires}
            />
            <label htmlFor={ids.case} className="role-special__nom">
              {t('mots.seulement')}
            </label>
            <span id={ids.compte} className="role-special__aide">
              {t(`mots.perso.${pluriel(lang, nbPairesPerso)}`, { nombre: String(nbPairesPerso) })}
            </span>
            {nbPairesPerso === 0 && (
              <span id={ids.raison} className="role-special__aide">
                {t('mots.seulement.aucunePerso')}
              </span>
            )}
          </div>
          {seulementMesPaires && persoToutesRecentes && (
            <p className="repartition__conseil">{t('mots.seulement.recentes')}</p>
          )}
          {etatBanque === 'indisponible' && (
            <p className="raison">{t('mots.banque.indisponible')}</p>
          )}
          {seulementMesPaires && <p className="raison">{t('mots.filtres.sansEffet')}</p>}

          <fieldset className="section-mots__groupe" disabled={filtresInactifs}>
            <legend className="section-mots__legende">{t('mots.categories')}</legend>
            <div className="section-mots__boutons">
              <Bouton onClick={() => surToutesCategories(true)}>{t('mots.toutCocher')}</Bouton>
              <Bouton onClick={() => surToutesCategories(false)}>{t('mots.toutDecocher')}</Bouton>
            </div>
            <ul className="roles-speciaux__liste">
              {CATEGORIES.map((categorie) => (
                <li key={categorie}>
                  <label className="role-special">
                    <input
                      type="checkbox"
                      className="role-special__case"
                      checked={filtre.categories.includes(categorie)}
                      onChange={() => surCategorie(categorie)}
                    />
                    <span className="role-special__nom">{t(`mots.categorie.${categorie}`)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <fieldset className="section-mots__groupe" disabled={filtresInactifs}>
            <legend className="section-mots__legende">{t('mots.niveau')}</legend>
            {[null, ...NIVEAUX].map((niveau) => (
              <label key={niveau ?? 'tous'} className="role-special">
                <input
                  type="radio"
                  name={`${id}-niveau`}
                  className="role-special__case"
                  checked={filtre.niveau === niveau}
                  onChange={() => surNiveau(niveau)}
                />
                <span className="role-special__nom">
                  {t(niveau ? `mots.niveau.${niveau}` : 'mots.niveau.tous')}
                </span>
              </label>
            ))}
          </fieldset>

          {!seulementMesPaires && filtreActif && nbPairesPerso > 0 && (
            <p className="raison">{t('mots.filtres.persoExclues')}</p>
          )}
          <p className="section-mots__compte" aria-live="polite" data-testid="paires-disponibles">
            {t(`mots.disponibles.${forme}`, { nombre })}
          </p>
        </div>
      )}
    </section>
  )
}
