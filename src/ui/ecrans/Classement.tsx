import { useId, useMemo, useState } from 'react'
import {
  bilanDeSoiree,
  calculerClassement,
  cleDuJoueur,
  type BilanDeSoiree,
  type LigneClassement,
} from '../../classement'
import type { Historique, IssueRenommage } from '../../historique'
import { deNom } from '../../i18n/elision'
import { useI18n } from '../../i18n/useI18n'
import type { Horloge } from '../../partage/horloge'
import { Bouton } from '../composants/Bouton'
import { ReecritureJoueur } from '../composants/ReecritureJoueur'
import { remonterEnHaut } from '../defilement'
import { pluriel } from '../pluriel'
import { enumerer } from '../enumeration'
import { FicheJoueur } from './FicheJoueur'

interface Props {
  historique: Historique
  /** Instant courant, lu à l'ouverture et au passage sur « Ce soir » (F-020 Req-1). */
  horloge: Horloge
  /** Ouvert par le raccourci « Bilan de la soirée » : sur « Ce soir », « Retour à la partie ». */
  depuisLaPartie?: boolean
  /** Renommer / fusionner depuis la fiche (F-023) ; absent : fiche sans ces actions. */
  reecriture?: {
    surReecrire: (cleSource: string, nouveauNom: string) => IssueRenommage
    /** « Exporter d'abord » (NF-005, F-024 Req-5). */
    surExporter: () => void
  }
  surRetour: () => void
}

type Onglet = 'ceSoir' | 'toujours'
const ONGLETS: readonly Onglet[] = ['ceSoir', 'toujours']

/**
 * Motif ARIA « tabs » (A11Y-007) : flèches gauche / droite vers l'onglet voisin, en boucle ;
 * Origine / Fin vers le premier / le dernier. Autre touche : null.
 */
function ongletVoisin(courant: Onglet, touche: string): Onglet | null {
  const i = ONGLETS.indexOf(courant)
  const n = ONGLETS.length
  switch (touche) {
    case 'ArrowRight':
      return ONGLETS[(i + 1) % n]
    case 'ArrowLeft':
      return ONGLETS[(i - 1 + n) % n]
    case 'Home':
      return ONGLETS[0]
    case 'End':
      return ONGLETS[n - 1]
    default:
      return null
  }
}

/**
 * Classement cumulé (F-004), dérivé de l'historique, et bilan de la soirée en cours (F-020) :
 * onglets « Ce soir » / « Depuis toujours », ouvert sur « Ce soir » s'il y a une soirée en cours.
 */
export function Classement({
  historique,
  horloge,
  depuisLaPartie = false,
  reecriture,
  surRetour,
}: Props) {
  const { t } = useI18n()
  const [instant, setInstant] = useState(() => horloge.maintenant())
  const bilan = useMemo(() => bilanDeSoiree(historique, instant), [historique, instant])
  // Non mémorisé : chaque ouverture applique la règle (Req-5).
  const [onglet, setOnglet] = useState<Onglet>(() =>
    depuisLaPartie || bilan ? 'ceSoir' : 'toujours',
  )
  const id = useId()
  const idOnglet = (o: Onglet) => `${id}-${o}`
  // Fiche joueur ouverte (F-021, F-023), par clé de joueur ; l'onglet quitté reste en mémoire.
  const [fiche, setFiche] = useState<string | null>(null)
  // Message de la dernière réécriture (« 3 parties mises à jour. »), sur la fiche qui suit.
  const [annonce, setAnnonce] = useState<string | null>(null)
  const toujours = useMemo(() => calculerClassement(historique), [historique])
  const ouvrirFiche = (cle: string | null) => {
    setFiche(cle)
    setAnnonce(null)
    remonterEnHaut()
  }

  const choisir = (suivant: Onglet) => {
    if (suivant === 'ceSoir') setInstant(horloge.maintenant())
    setOnglet(suivant)
  }

  const ligneDeLaFiche = toujours.find((ligne) => cleDuJoueur(ligne.nom) === fiche)
  if (fiche !== null && ligneDeLaFiche) {
    return (
      <FicheJoueur
        historique={historique}
        cle={fiche}
        nom={ligneDeLaFiche.nom}
        surRetour={() => ouvrirFiche(null)}
      >
        {reecriture && (
          <ReecritureJoueur
            key={fiche}
            historique={historique}
            cle={fiche}
            nom={ligneDeLaFiche.nom}
            classement={toujours}
            annonce={annonce}
            surReecrire={reecriture.surReecrire}
            surExporter={reecriture.surExporter}
            surReecrit={(nouveauNom, message) => {
              setFiche(cleDuJoueur(nouveauNom))
              setAnnonce(message)
            }}
          />
        )}
      </FicheJoueur>
    )
  }

  const surFiche = (ligne: LigneClassement) => ouvrirFiche(cleDuJoueur(ligne.nom))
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
            tabIndex={onglet === o ? 0 : -1}
            onClick={() => choisir(o)}
            onKeyDown={(evenement) => {
              const voisin = ongletVoisin(o, evenement.key)
              if (voisin === null) return
              evenement.preventDefault()
              choisir(voisin)
              document.getElementById(idOnglet(voisin))?.focus()
            }}
          >
            {t(o === 'ceSoir' ? 'classement.ceSoir' : 'classement.toujours')}
          </button>
        ))}
      </div>
      <div id={`${id}-panneau`} role="tabpanel" aria-labelledby={idOnglet(onglet)}>
        {onglet === 'ceSoir' ? (
          <CeSoir bilan={bilan} surVoirToujours={() => choisir('toujours')} surFiche={surFiche} />
        ) : (
          <DepuisToujours lignes={toujours} surFiche={surFiche} />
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

type SurFiche = (ligne: LigneClassement) => void

function DepuisToujours({
  lignes,
  surFiche,
}: {
  lignes: readonly LigneClassement[]
  surFiche: SurFiche
}) {
  const { t } = useI18n()
  if (lignes.length === 0) return <p className="ecran__vide">{t('classement.vide')}</p>
  return (
    <ol className="classement__lignes" aria-label={t('classement.liste')}>
      {lignes.map((ligne) => (
        <CarteClassement key={ligne.nom} ligne={ligne} surFiche={surFiche} />
      ))}
    </ol>
  )
}

/** Libellé accessible des cartes : « Fiche d’Alice » (F-023, accessibilité). */
function useNomDeFiche() {
  const { t } = useI18n()
  return (nom: string) => t('classement.fiche.ouvrir', { nom, deNom: deNom(nom) })
}

/**
 * A11Y-005 : le nom accessible (« Fiche d’Alice ») remplace le contenu de la carte ; rang, points
 * et détail restent lus, en description du bouton.
 */
function CarteClassement({ ligne, surFiche }: { ligne: LigneClassement; surFiche: SurFiche }) {
  const { rang, nom } = ligne
  const nomDeFiche = useNomDeFiche()
  const id = useId()
  return (
    <li>
      <button
        type="button"
        className={`carte-classement${rang === 1 ? ' carte-classement--premier' : ''}`}
        aria-label={nomDeFiche(nom)}
        aria-describedby={`${id}-rang ${id}-points ${id}-detail`}
        onClick={() => surFiche(ligne)}
      >
        <span id={`${id}-rang`} className="carte-classement__rang">
          {rang}
        </span>
        <span className="carte-classement__nom">{nom}</span>
        <PointsEtDetail ligne={ligne} classe="carte-classement" id={id} />
      </button>
    </li>
  )
}

/** Points et détail d'une carte ; ids `<id>-points` et `<id>-detail` (description, A11Y-005). */
function PointsEtDetail({
  ligne,
  classe,
  id,
}: {
  ligne: LigneClassement
  classe: string
  id: string
}) {
  const { t, lang } = useI18n()
  const { points, parties, victoires } = ligne
  return (
    <>
      <span id={`${id}-points`} className={`${classe}__points`}>
        {t('fin.points', { points: String(points) })}
      </span>
      <span id={`${id}-detail`} className={`${classe}__detail`}>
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

/** Joueur d'une marche : rang lu hors du bouton, points et détail en description (A11Y-005). */
function JoueurDuPodium({ ligne, surFiche }: { ligne: LigneClassement; surFiche: SurFiche }) {
  const nomDeFiche = useNomDeFiche()
  const id = useId()
  return (
    <li>
      <button
        type="button"
        className="podium__joueur"
        aria-label={nomDeFiche(ligne.nom)}
        aria-describedby={`${id}-points ${id}-detail`}
        onClick={() => surFiche(ligne)}
      >
        <span className="podium__nom" data-testid="nom-podium">
          {ligne.nom}
        </span>
        <PointsEtDetail ligne={ligne} classe="podium" id={id} />
      </button>
    </li>
  )
}

/** Onglet « Ce soir » : podium (rang en texte), suite du classement, faits marquants. */
function CeSoir({
  bilan,
  surVoirToujours,
  surFiche,
}: {
  bilan: BilanDeSoiree | null
  surVoirToujours: () => void
  surFiche: SurFiche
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
  const enumererNoms = (noms: readonly string[]) => enumerer(noms, t('commun.et'))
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
                  <JoueurDuPodium key={ligne.nom} ligne={ligne} surFiche={surFiche} />
                ))}
              </ul>
            </li>
          )
        })}
      </ol>
      {suite.length > 0 && (
        <ol className="classement__lignes" aria-label={t('bilan.suite')}>
          {suite.map((ligne) => (
            <CarteClassement key={ligne.nom} ligne={ligne} surFiche={surFiche} />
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
                  noms: enumererNoms(noms),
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
