import type { Horloge } from '../horloge'
import { CORRELATION_HORS_PARTIE, type Journal } from '../journal'

export const PREFIXE = 'undercover:'
export const SCHEMA_VERSION_COURANTE = 1

/** Garde de type écrite à la main (décision : pas de bibliothèque de validation). */
export type Garde<T> = (valeur: unknown) => valeur is T

export interface DefinitionCle<T> {
  /** Clé sans préfixe, ex. `partieEnCours`. */
  cle: string
  garde: Garde<T>
  /** schemaVersion courant de cette clé (défaut : SCHEMA_VERSION_COURANTE). */
  version?: number
  /** migrations[n] fait passer une donnée de la version n à n + 1. */
  migrations?: Record<number, Migration>
}

export type Migration = (donnee: unknown) => unknown

export type ResultatLecture<T> = { statut: 'present'; donnee: T } | { statut: 'absent' }

export type ResultatEcriture =
  { ok: true } | { ok: false; raison: 'quota' | 'autre'; cause: unknown }

export interface StockageCleValeur {
  lire<T>(definition: DefinitionCle<T>): ResultatLecture<T>
  ecrire<T>(definition: DefinitionCle<T>, donnee: T): ResultatEcriture
  effacer<T>(definition: DefinitionCle<T>): void
}

export interface DependancesStockage {
  stockage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  horloge: Horloge
  journal: Journal
}

interface Enveloppe {
  schemaVersion: number
  donnee: unknown
}

function estEnveloppe(valeur: unknown): valeur is Enveloppe {
  if (typeof valeur !== 'object' || valeur === null) return false
  const { schemaVersion } = valeur as { schemaVersion?: unknown }
  return Number.isInteger(schemaVersion) && 'donnee' in valeur
}

export function creerStockageVersionne({
  stockage,
  horloge,
  journal,
}: DependancesStockage): StockageCleValeur {
  /** Lecture tolérante : la valeur est déplacée sous undercover:corrompu:<clé>:<ISO>, l'erreur journalisée. */
  function mettreDeCote(cle: string, brut: string, cause: unknown): ResultatLecture<never> {
    try {
      stockage.setItem(`${PREFIXE}corrompu:${cle}:${horloge.maintenant()}`, brut)
    } catch {
      // Copie impossible (quota) : la valeur est quand même retirée pour que l'app reste utilisable.
    }
    stockage.removeItem(PREFIXE + cle)
    journal.erreur({
      operation: 'stockage.lire',
      objet: cle,
      cause,
      correlation: CORRELATION_HORS_PARTIE,
    })
    return { statut: 'absent' }
  }

  return {
    lire<T>(definition: DefinitionCle<T>): ResultatLecture<T> {
      const brut = stockage.getItem(PREFIXE + definition.cle)
      if (brut === null) return { statut: 'absent' }
      let valeur: unknown
      try {
        valeur = JSON.parse(brut)
      } catch (cause) {
        return mettreDeCote(definition.cle, brut, cause)
      }
      if (!estEnveloppe(valeur)) {
        return mettreDeCote(definition.cle, brut, new TypeError('enveloppe non conforme'))
      }
      const versionCourante = definition.version ?? SCHEMA_VERSION_COURANTE
      if (valeur.schemaVersion > versionCourante) {
        return mettreDeCote(
          definition.cle,
          brut,
          new RangeError(`schemaVersion inconnu : ${valeur.schemaVersion}`),
        )
      }
      let donnee = valeur.donnee
      for (let version = valeur.schemaVersion; version < versionCourante; version++) {
        const migration = definition.migrations?.[version]
        if (!migration) {
          return mettreDeCote(
            definition.cle,
            brut,
            new RangeError(`migration absente : ${version}`),
          )
        }
        try {
          donnee = migration(donnee)
        } catch (cause) {
          return mettreDeCote(definition.cle, brut, cause)
        }
      }
      if (!definition.garde(donnee)) {
        return mettreDeCote(definition.cle, brut, new TypeError('donnée non conforme à son schéma'))
      }
      return { statut: 'present', donnee }
    },
    ecrire<T>(definition: DefinitionCle<T>, donnee: T): ResultatEcriture {
      try {
        stockage.setItem(
          PREFIXE + definition.cle,
          JSON.stringify({ schemaVersion: definition.version ?? SCHEMA_VERSION_COURANTE, donnee }),
        )
        return { ok: true }
      } catch (cause) {
        journal.erreur({
          operation: 'stockage.ecrire',
          objet: definition.cle,
          cause,
          correlation: CORRELATION_HORS_PARTIE,
        })
        const quota = cause instanceof DOMException && cause.name === 'QuotaExceededError'
        return { ok: false, raison: quota ? 'quota' : 'autre', cause }
      }
    },
    effacer<T>(definition: DefinitionCle<T>): void {
      stockage.removeItem(PREFIXE + definition.cle)
    },
  }
}
