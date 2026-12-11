import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { partiesDeLaSoireeEnCours } from '../classement'
import {
  appliquerRenommage,
  type DepotHistorique,
  type DepotJoueursMemorises,
  type ResultatDePartie,
} from '../historique'
import type { Langue } from '../i18n/catalogues'
import {
  CATEGORIES,
  lireFiltre,
  TIRAGE_PAR_DEFAUT,
  type DepotPairesPerso,
  type PaireDeMots,
  type ReglagesDuTirage,
} from '../mots'
import { I18nProvider } from '../i18n/I18nProvider'
import type { Horloge } from '../partage/horloge'
import { installationInerte, type Installation } from '../partage/installation'
import { CORRELATION_HORS_PARTIE } from '../partage/journal'
import { miseAJourInerte, type MiseAJourApp } from '../partage/miseAJour'
import type { StockageCleValeur } from '../partage/stockage/stockageVersionne'
import { stockagePersistantInerte, type StockagePersistant } from '../partage/stockagePersistant'
import { themeSystemeInerte, type ThemeSysteme } from '../partage/themeSysteme'
import { vibreurInerte, type Vibreur } from '../partage/vibreur'
import {
  abandonner,
  appliquerAction,
  creerPartie,
  enregistrerFin,
  pourRejouer,
  reprendrePartie,
  resultatDe,
  type ActionPartie,
  type ConfigurationRoles,
  type DependancesCreation,
  type DepotPartieEnCours,
  type Partie,
  type PartieEnJeu,
  type ReglagesDePreparation,
  type ResultatFin,
  type RoleSpecial,
} from '../partie'
import {
  creerDepotProtection,
  exporterDonnees,
  memoriserExport,
  rappelDeSauvegarde,
  reporterRappel,
} from '../sauvegarde'
import { Accueil } from './ecrans/Accueil'
import { Classement } from './ecrans/Classement'
import { Historique } from './ecrans/Historique'
import { MesPaires } from './ecrans/MesPaires'
import { Sauvegarde } from './ecrans/Sauvegarde'
import { telechargerFichier, type Telecharger } from './telechargement'
import { Discussion } from './ecrans/Discussion'
import { Designation } from './ecrans/Designation'
import { Devinette } from './ecrans/Devinette'
import { Distribution } from './ecrans/Distribution'
import { Elimination } from './ecrans/Elimination'
import { Fin } from './ecrans/Fin'
import { Vengeance } from './ecrans/Vengeance'
import { Vote } from './ecrans/Vote'
import { Preparation, type LancementRefuse } from './ecrans/Preparation'
import { Regles } from './ecrans/Regles'
import { Reglages } from './ecrans/Reglages'
import { appliquerPreferences } from './appliquerPreferences'
import {
  ecrirePreferences,
  lirePreferences,
  themeAffiche,
  themeBascule,
  type Preferences,
} from './preferences'
import { motifDeVibration, type MomentDeJeu } from './vibrations'
import { remonterEnHaut } from './defilement'
import { ContexteRetourSysteme, type RetourSysteme } from './retourSysteme'
import { Topbar } from './Topbar'
import { FocusEtTitre } from './FocusEtTitre'
import { useFocusAuDessusDeLaBarre } from './useFocusAuDessusDeLaBarre'

/** Ports de la partie, câblés dans main.tsx. */
export interface DependancesPartie extends Omit<DependancesCreation, 'depot'> {
  depot: DepotPartieEnCours
  historique: DepotHistorique
  /** Date du résultat (ISO 8601 UTC). */
  horloge: Horloge
}

interface Props {
  stockage: StockageCleValeur
  depotJoueursMemorises: DepotJoueursMemorises
  /** Paires de mots perso (F-002), aussi lues par le tirage. */
  depotPairesPerso: DepotPairesPerso
  /** Banque intégrée de la langue (NF-004), chargée par la préparation pour son compte (F-016). */
  chargerBanque: (langue: Langue) => Promise<readonly PaireDeMots[]>
  dependancesPartie: DependancesPartie
  preferencesParDefaut: Preferences
  /** Nouvelle version de l'app (service worker) ; défaut : aucune. */
  miseAJour?: MiseAJourApp
  /** Demande de stockage persistant (NF-003) ; défaut : inerte. */
  persistance?: StockagePersistant
  /** Téléchargement de la sauvegarde (NF-005) ; défaut : navigateur. */
  telecharger?: Telecharger
  /** Installation de l'app (F-024) ; défaut : inerte (jamais installée, sans invite native). */
  installation?: Installation
  /** Thème du système, suivi par le thème « Système » (F-022) ; défaut : inerte (clair). */
  themeSysteme?: ThemeSysteme
  /** Retour tactile (F-022 Req-6) ; défaut : inerte (indisponible). */
  vibreur?: Vibreur
}

/**
 * Écran choisi d'après l'état, sans routeur (ARCHITECTURE.md). Hors partie, rien n'est persisté ;
 * une partie lancée l'est à chaque transition, avant le rendu.
 */
type Ecran =
  | { nom: 'accueil' }
  | { nom: 'regles' }
  | { nom: 'historique' }
  | { nom: 'classement' }
  | { nom: 'mesPaires' }
  | { nom: 'sauvegarde' }
  | { nom: 'reglages' }
  | {
      nom: 'preparation'
      nomsMemorises: readonly string[]
      reglages: ReglagesDePreparation | null
      lancementRefuse?: LancementRefuse
    }
  | { nom: 'partie'; partie: PartieEnJeu }
  | { nom: 'fin'; resultat: ResultatDePartie; enregistrement: ResultatFin }

/**
 * Écran d'une partie ; une partie terminée devient son résultat, enregistré dans l'historique
 * (la partie en cours est alors effacée). Rejoué sans doublon après un échec ou une réouverture.
 */
/** Écran vu par les vibrations (F-022 Req-6) : élimination de qui, ou fin. */
function momentDe(ecran: Ecran): MomentDeJeu {
  if (ecran.nom !== 'partie') return { nom: ecran.nom }
  return ecran.partie.etat.nom === 'elimination'
    ? { nom: 'elimination', joueurId: ecran.partie.etat.joueurId }
    : { nom: ecran.partie.etat.nom }
}

function ecranDePartie(partie: Partie, deps: DependancesPartie): Ecran {
  const { etat } = partie
  if (etat.nom !== 'terminee') return { nom: 'partie', partie: { ...partie, etat } }
  const resultat = resultatDe({ ...partie, etat }, deps.horloge.maintenant())
  return { nom: 'fin', resultat, enregistrement: enregistrerFin(resultat, deps) }
}

export function App({
  stockage,
  depotJoueursMemorises,
  depotPairesPerso,
  chargerBanque,
  dependancesPartie,
  preferencesParDefaut,
  miseAJour = miseAJourInerte,
  persistance = stockagePersistantInerte,
  telecharger = telechargerFichier,
  installation = installationInerte,
  themeSysteme = themeSystemeInerte,
  vibreur = vibreurInerte,
}: Props) {
  const [preferences, setPreferences] = useState(() =>
    lirePreferences(stockage, preferencesParDefaut),
  )
  // Thème « Système » (F-022 Req-3) : suit le système, y compris s'il change app ouverte.
  const [systemeSombre, setSystemeSombre] = useState(() => themeSysteme.sombre())
  useEffect(
    () => themeSysteme.ecouter(() => setSystemeSombre(themeSysteme.sombre())),
    [themeSysteme],
  )
  // Écriture refusée (quota) : le réglage vaut pour la session, l'écran Réglages le dit.
  const [erreurPreferences, setErreurPreferences] = useState<'quota' | 'autre' | null>(null)
  // Reprise automatique d'une partie en cours, carte masquée (F-001 Req-11).
  const [ecran, setEcranAffiche] = useState<Ecran>(() => {
    const partie = reprendrePartie(dependancesPartie.depot)
    return partie ? ecranDePartie(partie, dependancesPartie) : { nom: 'accueil' }
  })
  // Écran courant hors rendu : deux appuis rapides partent toujours du dernier état (double tap).
  const ecranCourant = useRef(ecran)
  const lancementEnCours = useRef(false)
  // Raccourci « Bilan de la soirée » inactif pendant un lancement (F-020 Req-6).
  const [enLancement, setEnLancement] = useState(false)
  // Bilan ouvert par le raccourci, par-dessus la fin ou la préparation, sans les démonter.
  const [bilanOuvert, setBilanOuvert] = useState(false)
  const bilanOuvertCourant = useRef(false)
  const basculerBilan = useCallback((ouvert: boolean) => {
    bilanOuvertCourant.current = ouvert
    setBilanOuvert(ouvert)
  }, [])

  // Protection des données (F-024) : date du dernier export et report du rappel.
  const depotProtection = useMemo(() => creerDepotProtection(stockage), [stockage])
  const [protection, setProtection] = useState(() => depotProtection.lire())
  /**
   * Export de NF-005, d'où qu'il parte (Sauvegarde, rappel, historique) : sa date est mémorisée ;
   * rend le nom du fichier téléchargé (audit UX du 2026-12-10, constat 10).
   */
  const exporter = () => {
    const { historique, horloge, journal } = dependancesPartie
    const { nom, contenu } = exporterDonnees({ historique, pairesPerso: depotPairesPerso, horloge })
    telecharger(nom, contenu)
    setProtection(memoriserExport(depotProtection, horloge, journal))
    return nom
  }

  // Renommer / fusionner un joueur (F-023) : l'historique réécrit est relu au rendu suivant.
  const [, setVersionHistorique] = useState(0)
  const reecriture = {
    surReecrire: (cleSource: string, nouveauNom: string) => {
      const issue = appliquerRenommage(cleSource, nouveauNom, {
        historique: dependancesPartie.historique,
        joueursMemorises: depotJoueursMemorises,
        journal: dependancesPartie.journal,
      })
      if (issue.ok) setVersionHistorique((version) => version + 1)
      return issue
    },
    surExporter: exporter,
  }

  // Échec de chargement journalisé (F-016 Req-2) ; la préparation affiche « Banque indisponible ».
  const chargerBanqueJournalisee = useCallback(
    (langue: Langue) =>
      chargerBanque(langue).catch((cause: unknown) => {
        dependancesPartie.journal.erreur({
          operation: 'mots.chargerBanque',
          objet: 'banque',
          cause,
          correlation: CORRELATION_HORS_PARTIE,
        })
        throw cause
      }),
    [chargerBanque, dependancesPartie.journal],
  )

  const allerA = useCallback(
    (suivant: Ecran) => {
      ecranCourant.current = suivant
      setEcranAffiche(suivant)
      basculerBilan(false)
    },
    [basculerBilan],
  )

  /**
   * Lancement depuis la préparation, ou « Rejouer » depuis la fin. Un refus ramène à la
   * préparation (préremplie) avec son message ; un écran quitté pendant le chargement annule tout.
   */
  const lancer = async (
    joueurs: readonly string[],
    configuration: ConfigurationRoles,
    rolesSpeciaux: readonly RoleSpecial[],
    cumul = false,
    mots: ReglagesDuTirage = TIRAGE_PAR_DEFAUT,
    revote = false,
  ) => {
    if (lancementEnCours.current) return
    lancementEnCours.current = true
    setEnLancement(true)
    const depart = ecranCourant.current
    const refuser = (lancementRefuse: LancementRefuse) =>
      allerA(
        depart.nom === 'preparation'
          ? { ...depart, lancementRefuse }
          : {
              nom: 'preparation',
              nomsMemorises: joueurs,
              reglages: { configuration, rolesSpeciaux, cumul, mots, revote },
              lancementRefuse,
            },
      )
    try {
      const resultat = await creerPartie(
        joueurs,
        configuration,
        dependancesPartie,
        rolesSpeciaux,
        cumul,
        mots,
        revote,
      )
      if (ecranCourant.current !== depart) {
        // Écran quitté pendant le chargement : la partie créée n'est pas reprise.
        if (resultat.ok) abandonner(dependancesPartie.depot)
        return
      }
      if (resultat.ok) {
        depotJoueursMemorises.memoriser(joueurs)
        depotJoueursMemorises.memoriserReglages({
          ...configuration,
          rolesSpeciaux: rolesSpeciaux.length ? [...rolesSpeciaux] : null,
          ...(cumul && rolesSpeciaux.length ? { cumulRolesSpeciaux: true } : {}),
          ...reglagesDeMotsAMemoriser(mots),
          ...(revote ? { revoteExAequo: true as const } : {}),
        })
        allerA(ecranDePartie(resultat.partie, dependancesPartie))
      } else {
        refuser(mots.seulementMesPaires ? 'aucunePairePerso' : 'aucunePaire')
      }
    } catch (cause) {
      // Ex. chunk de la banque introuvable après un redéploiement (import dynamique).
      dependancesPartie.journal.erreur({
        operation: 'partie.lancer',
        objet: 'partie',
        cause,
        correlation: CORRELATION_HORS_PARTIE,
      })
      if (ecranCourant.current === depart) refuser('echec')
    } finally {
      lancementEnCours.current = false
      setEnLancement(false)
    }
  }

  const agir = useCallback(
    (action: ActionPartie) => {
      const courant = ecranCourant.current
      if (courant.nom !== 'partie') return
      const partie = appliquerAction(courant.partie, action, dependancesPartie)
      if (partie === courant.partie) return
      const suivant = ecranDePartie(partie, dependancesPartie)
      // F-022 Req-6 : une vibration par moment de jeu, jamais à la reprise (qui ne passe pas ici).
      const motif = motifDeVibration(momentDe(courant), momentDe(suivant))
      if (motif !== null && preferences.vibrations && vibreur.disponible) vibreur.vibrer(motif)
      allerA(suivant)
    },
    [dependancesPartie, allerA, preferences.vibrations, vibreur],
  )

  const reessayerEnregistrement = () => {
    const courant = ecranCourant.current
    if (courant.nom !== 'fin' || courant.enregistrement.ok) return
    allerA({ ...courant, enregistrement: enregistrerFin(courant.resultat, dependancesPartie) })
  }

  const quitterLaPartie = () => {
    abandonner(dependancesPartie.depot)
    allerA({ nom: 'accueil' })
  }

  const changerPreferences = (modification: Partial<Preferences>) => {
    const suivantes = { ...preferences, ...modification }
    setPreferences(suivantes)
    const ecriture = ecrirePreferences(stockage, suivantes)
    setErreurPreferences(ecriture.ok ? null : ecriture.raison)
    if (!ecriture.ok) {
      dependancesPartie.journal.erreur({
        operation: 'preferences.ecrire',
        objet: 'preferences',
        cause: ecriture.cause,
        correlation: CORRELATION_HORS_PARTIE,
      })
    }
  }

  // Chaque nouvel écran repart en haut (titre et consigne visibles) ; pas à chaque action d'un
  // même écran (ex. tirage d'égalité au vote).
  const cleEcran = ecran.nom === 'partie' ? `partie:${ecran.partie.etat.nom}` : ecran.nom
  useEffect(() => {
    remonterEnHaut()
  }, [cleEcran])

  // Nouvelle version (NF-002 Req-3, F-005) : appliquée sur l'accueil seulement - jamais en
  // partie, ni sur la préparation (saisie en cours) ou la fin (points affichés).
  const [versionPrete, setVersionPrete] = useState(false)
  const appliquee = useRef(false)
  useEffect(() => miseAJour.ecouter(() => setVersionPrete(true)), [miseAJour])
  useEffect(() => {
    if (!versionPrete || ecran.nom !== 'accueil' || appliquee.current) return
    appliquee.current = true
    miseAJour.appliquer()
  }, [versionPrete, ecran.nom, miseAJour])

  // NF-003 : stockage persistant demandé après la première partie enregistrée de la session.
  const persistanceDemandee = useRef(false)
  const resultatEnregistre = ecran.nom === 'fin' && ecran.enregistrement.ok
  useEffect(() => {
    if (!resultatEnregistre || persistanceDemandee.current) return
    persistanceDemandee.current = true
    void persistance.demander()
  }, [resultatEnregistre, persistance])

  // F-022 : déjà posées par main.tsx avant le premier rendu ; ici, à chaque changement, avant
  // l'affichage (pas d'image dans l'ancien thème).
  useLayoutEffect(() => {
    appliquerPreferences(document, preferences, systemeSombre)
  }, [preferences, systemeSombre])

  // Constat 9 (audit UX du 2026-12-04) : une entrée d'historique tant qu'on n'est pas à l'accueil,
  // pour que le retour du système (Android) ne ferme pas l'application.
  const entreePoussee = useRef(false)
  const retourIgnore = useRef(false)
  // Feuille ouverte (F-024 Req-2) : le retour du système la ferme, sans changer d'écran.
  const coucheOuverte = useRef<(() => void) | null>(null)
  const retourSysteme = useMemo<RetourSysteme>(
    () => ({
      ouvrirCouche(fermer) {
        coucheOuverte.current = fermer
        history.pushState({ undercover: true }, '')
      },
      fermerCouche() {
        if (!coucheOuverte.current) return
        coucheOuverte.current = null
        retourIgnore.current = true
        history.back()
      },
    }),
    [],
  )
  const [demandeRetourPreparation, setDemandeRetourPreparation] = useState(0)
  useEffect(() => {
    if (ecran.nom !== 'accueil' && !entreePoussee.current) {
      history.pushState({ undercover: true }, '')
      entreePoussee.current = true
    } else if (ecran.nom === 'accueil' && entreePoussee.current) {
      // Accueil atteint par un bouton de l'app : l'entrée est consommée, sans effet.
      entreePoussee.current = false
      retourIgnore.current = true
      history.back()
    }
  }, [ecran.nom])
  useEffect(() => {
    const surRetourSysteme = () => {
      if (retourIgnore.current) {
        retourIgnore.current = false
        return
      }
      const fermerCouche = coucheOuverte.current
      if (fermerCouche) {
        coucheOuverte.current = null
        fermerCouche()
        return
      }
      entreePoussee.current = false
      if (bilanOuvertCourant.current) {
        // Bilan ouvert par le raccourci : comme « Retour à la partie » (F-020 Req-6).
        history.pushState({ undercover: true }, '')
        entreePoussee.current = true
        basculerBilan(false)
        return
      }
      const courant = ecranCourant.current
      if (courant.nom === 'accueil') return
      if (courant.nom === 'partie' || courant.nom === 'fin' || courant.nom === 'preparation') {
        // En partie et à la fin : sans effet (l'abandon reste confirmé), sauf sur l'écran « désigné »
        // où il vaut « Annuler » (F-015 Req-3) ; à la préparation : comme « Retour », confirmé si
        // la liste a changé.
        history.pushState({ undercover: true }, '')
        entreePoussee.current = true
        if (courant.nom === 'preparation') setDemandeRetourPreparation((n) => n + 1)
        if (courant.nom === 'partie' && courant.partie.etat.nom === 'designation') {
          agir({ type: 'annulerDesignation' })
        }
        return
      }
      allerA({ nom: 'accueil' })
    }
    window.addEventListener('popstate', surRetourSysteme)
    return () => window.removeEventListener('popstate', surRetourSysteme)
  }, [allerA, basculerBilan, agir])

  // F-020 Req-6 : raccourci « Bilan de la soirée » sur la fin (résultat enregistré) et la
  // préparation, seulement s'il y a une soirée en cours.
  const raccourciPossible =
    (ecran.nom === 'fin' && ecran.enregistrement.ok) || ecran.nom === 'preparation'
  const soireeEnCours =
    raccourciPossible &&
    partiesDeLaSoireeEnCours(
      dependancesPartie.historique.lire(),
      dependancesPartie.horloge.maintenant(),
    ).length > 0
  const raccourciBilan = soireeEnCours
    ? {
        // Inactif pendant un lancement : il ne l'interrompt jamais.
        surBilan: () => {
          basculerBilan(true)
          remonterEnHaut()
        },
        bilanInactif: enLancement,
      }
    : {}

  // A11Y-002, A11Y-003 : racine observée pour garder le focus visible et le titre du document.
  const coquille = useRef<HTMLDivElement>(null)
  useFocusAuDessusDeLaBarre(coquille)

  // Constat 28 : l'écran reste allumé pendant la partie (Screen Wake Lock, si le navigateur l'a).
  const enPartie = ecran.nom === 'partie'
  useEffect(() => {
    if (!enPartie || !('wakeLock' in navigator)) return
    let verrou: WakeLockSentinel | null = null
    let actif = true
    const demander = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(
        (obtenu) => {
          if (actif) verrou = obtenu
          else void obtenu.release()
        },
        () => {}, // Refus (batterie faible, réglage) : la partie continue sans.
      )
    }
    demander()
    document.addEventListener('visibilitychange', demander)
    return () => {
      actif = false
      document.removeEventListener('visibilitychange', demander)
      void verrou?.release()
    }
  }, [enPartie])

  return (
    <I18nProvider
      langueInitiale={preferences.langue}
      surChangementLangue={(langue: Langue) => changerPreferences({ langue })}
    >
      <ContexteRetourSysteme.Provider value={retourSysteme}>
        <div className="app-shell" ref={coquille}>
          <Topbar
            sombre={themeAffiche(preferences.theme, systemeSombre) === 'sombre'}
            surBasculeTheme={() =>
              changerPreferences({ theme: themeBascule(preferences.theme, systemeSombre) })
            }
          />
          <div className="app-shell__ecran" hidden={bilanOuvert}>
            {ecran.nom === 'partie' ? (
              <EcranDePartie partie={ecran.partie} surAction={agir} surAbandon={quitterLaPartie} />
            ) : ecran.nom === 'fin' ? (
              <Fin
                resultat={ecran.resultat}
                enregistrement={ecran.enregistrement}
                surReessayer={reessayerEnregistrement}
                surContinuerSansEnregistrer={quitterLaPartie}
                surRejouer={() => {
                  const { noms, configuration, rolesSpeciaux, cumul } = pourRejouer(ecran.resultat)
                  // Source du tirage (ADR 004) et option de revote (F-019 Req-6) lues dans les
                  // réglages de la dernière partie lancée.
                  const reglages = reglagesMemorises(depotJoueursMemorises)
                  void lancer(
                    noms,
                    configuration,
                    rolesSpeciaux,
                    cumul,
                    reglages?.mots,
                    reglages?.revote,
                  )
                }}
                surAccueil={() => allerA({ nom: 'accueil' })}
                {...raccourciBilan}
              />
            ) : ecran.nom === 'preparation' ? (
              <Preparation
                nomsMemorises={ecran.nomsMemorises}
                reglages={ecran.reglages}
                lancementRefuse={ecran.lancementRefuse}
                demandeRetour={demandeRetourPreparation}
                surLancer={lancer}
                pairesPerso={depotPairesPerso.lire()}
                idsRecents={dependancesPartie.pairesRecentes.lire()}
                chargerBanque={chargerBanqueJournalisee}
                surRetour={() => allerA({ nom: 'accueil' })}
                {...raccourciBilan}
              />
            ) : ecran.nom === 'regles' ? (
              <Regles surRetour={() => allerA({ nom: 'accueil' })} />
            ) : ecran.nom === 'historique' ? (
              <Historique
                historique={dependancesPartie.historique}
                surExporter={exporter}
                surRetour={() => allerA({ nom: 'accueil' })}
              />
            ) : ecran.nom === 'mesPaires' ? (
              <MesPaires depot={depotPairesPerso} surRetour={() => allerA({ nom: 'accueil' })} />
            ) : ecran.nom === 'sauvegarde' ? (
              <Sauvegarde
                historique={dependancesPartie.historique}
                pairesPerso={depotPairesPerso}
                surExporter={exporter}
                dernierExport={protection.dernierExport}
                installation={installation}
                persistance={persistance}
                surRetour={() => allerA({ nom: 'accueil' })}
              />
            ) : ecran.nom === 'reglages' ? (
              <Reglages
                preferences={preferences}
                vibrationsDisponibles={vibreur.disponible}
                erreurEnregistrement={erreurPreferences}
                surChangement={changerPreferences}
                surRetour={() => allerA({ nom: 'accueil' })}
              />
            ) : ecran.nom === 'classement' ? (
              <Classement
                historique={dependancesPartie.historique.lire()}
                horloge={dependancesPartie.horloge}
                reecriture={reecriture}
                surRetour={() => allerA({ nom: 'accueil' })}
              />
            ) : (
              <Accueil
                surNouvellePartie={() =>
                  allerA({
                    nom: 'preparation',
                    nomsMemorises: depotJoueursMemorises.lire(),
                    reglages: reglagesMemorises(depotJoueursMemorises),
                  })
                }
                surHistorique={() => allerA({ nom: 'historique' })}
                surClassement={() => allerA({ nom: 'classement' })}
                surMesPaires={() => allerA({ nom: 'mesPaires' })}
                surSauvegarde={() => allerA({ nom: 'sauvegarde' })}
                surRegles={() => allerA({ nom: 'regles' })}
                surReglages={() => allerA({ nom: 'reglages' })}
                installation={installation}
                rappel={rappelDeSauvegarde(dependancesPartie.historique.lire(), protection)}
                surExporter={exporter}
                surPlusTard={() =>
                  setProtection(
                    reporterRappel(
                      depotProtection,
                      dependancesPartie.horloge,
                      dependancesPartie.journal,
                    ),
                  )
                }
              />
            )}
          </div>
          {bilanOuvert && (
            <Classement
              historique={dependancesPartie.historique.lire()}
              horloge={dependancesPartie.horloge}
              depuisLaPartie
              surRetour={() => basculerBilan(false)}
            />
          )}
        </div>
        <FocusEtTitre racine={coquille} accueil={ecran.nom === 'accueil' && !bilanOuvert} />
      </ContexteRetourSysteme.Provider>
    </I18nProvider>
  )
}

/** Réglages mémorisés → réglages de préparation (validés à la préparation). */
function reglagesMemorises(depot: DepotJoueursMemorises): ReglagesDePreparation | null {
  const reglages = depot.lireReglages()
  if (!reglages) return null
  const { undercover, mrWhite, rolesSpeciaux, cumulRolesSpeciaux } = reglages
  return {
    configuration: { undercover, mrWhite },
    rolesSpeciaux,
    cumul: cumulRolesSpeciaux === true,
    mots: {
      filtre: lireFiltre(reglages.categories, reglages.niveau),
      seulementMesPaires: reglages.seulementMesPaires === true,
    },
    revote: reglages.revoteExAequo === true,
  }
}

/** Champs facultatifs de `ReglagesMemorises` (ADR 004) : seulement ce qui diffère du défaut. */
function reglagesDeMotsAMemoriser({ filtre, seulementMesPaires }: ReglagesDuTirage) {
  return {
    ...(seulementMesPaires ? { seulementMesPaires: true } : {}),
    ...(filtre.categories.length < CATEGORIES.length ? { categories: [...filtre.categories] } : {}),
    ...(filtre.niveau ? { niveau: filtre.niveau } : {}),
  }
}

interface PropsEcranDePartie {
  partie: PartieEnJeu
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

function EcranDePartie({ partie, surAction, surAbandon }: PropsEcranDePartie) {
  const { etat } = partie
  const commun = { partie, surAction, surAbandon }
  switch (etat.nom) {
    case 'distribution':
      return <Distribution {...commun} etat={etat} />
    case 'discussion':
      return <Discussion {...commun} premier={etat.premier} />
    case 'vote':
      return <Vote {...commun} exAequo={etat.exAequo ?? null} revote={etat.revote ?? null} />
    case 'designation':
      return <Designation {...commun} joueurId={etat.joueurId} origine={etat.origine} />
    case 'elimination':
      return <Elimination {...commun} joueurId={etat.joueurId} />
    case 'devinette':
      return <Devinette {...commun} joueurId={etat.joueurId} />
    case 'vengeance':
      return <Vengeance {...commun} vengeurId={etat.vengeurId} />
  }
}
