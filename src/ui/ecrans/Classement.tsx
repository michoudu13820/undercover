import { useId, useMemo, useState } from 'react'
import {
  bilanDeSoiree,
  calculerClassement,
  type BilanDeSoiree,
  type LigneClassement,
} from '../../classement'
import type { Historique } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import type { Horloge } from '../../partage/horloge'
import { Bouton } from '../composants/Bouton'
import { pluriel } from '../pluriel'

interface Props {
  historique: Historique
  /** Instant courant, lu à l'ouverture et au passage sur « Ce soir » (F-020 Req-1). */
  horloge: Horloge
  /** Ouvert par le raccourci « Bilan de la soirée » : sur « Ce soir », « Retour à la partie ». */
  depuisLaPartie?: boolean
  surRetour: () => void
}

type Onglet = 'ceSoir' | 'toujours'
const ONGLETS: readonly Onglet[] = ['ceSoir', 'toujours']

/**
 * Classement cumulé (F-004), dérivé de l'historique, et bilan de la soirée en cours (F-020) :
 * onglets « Ce soir » / « Depuis toujours », ouvert sur « Ce soir » s'il y a une soirée en cours.
 */
export function Classement({ historique, horloge, depuisLaPartie = false, surRetour }: Props) {
  const { t } = useI18n()
  const [instant, setInstant] = useState(() => horloge.maintenant())
  const bilan = useMemo(() => bilanDeSoiree(historique, instant), [historique, instant])
  // Non mémorisé : chaque ouverture applique la règle (Req-5).
  const [onglet, setOnglet] = useState<Onglet>(() =>
    depuisLaPartie || bilan ? 'ceSoir' : 'toujours',
  )
  const id = useId()
  const idOnglet = (o: Onglet) => `${id}-${o}`

  const choisir = (suivant: Onglet) => {
    if (suivant === 'ceSoir') setInstant(horloge.maintenant())
    setOnglet(suivant)
  }

  return (
    <main className="ecran ecran--classement">
      <h1 className="ecran__titre">{t('classement.titre')}</h1>
      <div className="onglets" role="tablist" aria-label={t('classement.onglets')}>
        {ONGLETS.map((o) => (
          <button
            key={o}
            id={idOnglet(o)}
            type="button"
            role="tab"
            className="onglet"
            aria-selected={onglet === o}
            aria-controls={`${id}-panneau`}
            onClick={() => choisir(o)}
          >
            {t(o === 'ceSoir' ? 'classement.ceSoir' : 'classement.toujours')}
          </button>
        ))}
      </div>
      <div id={`${id}-panneau`} role="tabpanel" aria-labelledby={idOnglet(onglet)}>
        {onglet === 'ceSoir' ? (
          <CeSoir bilan={bilan} surVoirToujours={() => choisir('toujours')} />
        ) : (
          <DepuisToujours historique={historique} />
        )}
      </div>
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton variante="primaire" onClick={surRetour}>
          {t(depuisLaPartie ? 'bilan.retourPartie' : 'classement.retour')}
        </Bouton>
      </div>
    </main>
  )
}

function DepuisToujours({ historique }: { historique: Historique }) {
  const { t } = useI18n()
  const lignes = useMemo(() => calculerClassement(historique), [historique])
  if (lignes.length === 0) return <p className="ecran__vide">{t('classement.vide')}</p>
  return (
    <ol className="classement__lignes" aria-label={t('classement.liste')}>
      {lignes.map((ligne) => (
        <CarteClassement key={ligne.nom} ligne={ligne} />
      ))}
    </ol>
  )
}

function CarteClassement({ ligne }: { ligne: LigneClassement }) {
  const { rang, nom } = ligne
  return (
    <li className={`carte-classement${rang === 1 ? ' carte-classement--premier' : ''}`}>
      <span className="carte-classement__rang">{rang}</span>
      <span className="carte-classement__nom">{nom}</span>
      <PointsEtDetail ligne={ligne} classe="carte-classement" />
    </li>
  )
}

function PointsEtDetail({ ligne, classe }: { ligne: LigneClassement; classe: string }) {
  const { t, lang } = useI18n()
  const { points, parties, victoires } = ligne
  return (
    <>
      <span className={`${classe}__points`}>{t('fin.points', { points: String(points) })}</span>
      <span className={`${classe}__detail`}>
        {t('classement.detail', {
          parties: t(`classement.parties.${pluriel(lang, parties)}`, { nombre: String(parties) }),
          victoires: t(`classement.victoires.${pluriel(lang, victoires)}`, {
            nombre: String(victoires),
          }),
        })}
      </span>
    </>
  )
}

const MARCHES = [1, 2, 3] as const

/** Onglet « Ce soir » : podium (rang en texte), suite du classement, faits marquants. */
function CeSoir({
  bilan,
  surVoirToujours,
}: {
  bilan: BilanDeSoiree | null
  surVoirToujours: () => void
}) {
  const { t, lang } = useI18n()
  const idFaits = useId()
  if (!bilan) {
    return (
      <>
        <p className="ecran__vide">{t('classement.pasDeSoiree')}</p>
        <div className="ecran__actions">
          <Bouton onClick={surVoirToujours}>{t('classement.voirToujours')}</Bouton>
        </div>
      </>
    )
  }
  const { classement, faits } = bilan
  const suite = classement.filter((ligne) => ligne.rang > MARCHES.length)
  const enumerer = (noms: readonly string[]) =>
    noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(', ')} ${t('bilan.et')} ${noms.at(-1)}`
  return (
    <>
      <ol className="podium" aria-label={t('bilan.podium')}>
        {MARCHES.map((rang) => {
          const joueurs = classement.filter((ligne) => ligne.rang === rang)
          if (joueurs.length === 0) return null
          return (
            <li
              key={rang}
              className={`podium__marche podium__marche--${rang}`}
              data-testid="marche"
            >
              <span className="podium__rang" data-testid="rang-marche">
                {t(`bilan.rang.${rang}`)}
              </span>
              <ul className="podium__joueurs">
                {joueurs.map((ligne) => (
                  <li key={ligne.nom} className="podium__joueur">
                    <span className="podium__nom" data-testid="nom-podium">
                      {ligne.nom}
                    </span>
                    <PointsEtDetail ligne={ligne} classe="podium" />
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>
      {suite.length > 0 && (
        <ol className="classement__lignes" aria-label={t('bilan.suite')}>
          {suite.map((ligne) => (
            <CarteClassement key={ligne.nom} ligne={ligne} />
          ))}
        </ol>
      )}
      {faits.length > 0 && (
        <section className="faits" aria-labelledby={idFaits}>
          <h2 id={idFaits} className="faits__titre">
            {t('bilan.faits')}
          </h2>
          <ul className="faits__liste">
            {faits.map(({ type, noms, nombre }) => (
              <li key={type} className="fait">
                {t('bilan.fait', {
                  titre: t(`bilan.fait.${type}`),
                  noms: enumerer(noms),
                  nombre: t(`bilan.nombre.${type}.${pluriel(lang, nombre)}`, {
                    nombre: String(nombre),
                  }),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
