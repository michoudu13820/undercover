import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Horloge } from '../horloge'
import type { EntreeJournal } from '../journal'
import { creerStockageVersionne, type DefinitionCle } from './stockageVersionne'

interface Exemple {
  nom: string
}

const estExemple = (v: unknown): v is Exemple =>
  typeof v === 'object' && v !== null && typeof (v as { nom?: unknown }).nom === 'string'

const definition: DefinitionCle<Exemple> = { cle: 'partieEnCours', garde: estExemple }

const HORODATAGE = '2026-12-02T10:15:30.000Z'
const horloge: Horloge = { maintenant: () => HORODATAGE }

let journal: { erreur: ReturnType<typeof vi.fn<(entree: EntreeJournal) => void>> }

beforeEach(() => {
  journal = { erreur: vi.fn<(entree: EntreeJournal) => void>() }
})

const creer = (stockage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage) =>
  creerStockageVersionne({ stockage, horloge, journal })

describe('stockage clé-valeur versionné', () => {
  // source: NF-001 ARCHITECTURE.md « clé préfixée undercover: avec schemaVersion » ; F-001 Architecture « Stockage »
  it('restitue telle quelle une valeur écrite, enveloppée sous undercover:<clé> au schemaVersion 1', () => {
    const stockage = creer()

    const resultat = stockage.ecrire(definition, { nom: 'partie' })

    expect(resultat).toEqual({ ok: true })
    expect(JSON.parse(localStorage.getItem('undercover:partieEnCours') ?? '')).toEqual({
      schemaVersion: 1,
      donnee: { nom: 'partie' },
    })
    expect(stockage.lire(definition)).toEqual({ statut: 'present', donnee: { nom: 'partie' } })
  })

  // req: F-001.Req-12
  it('efface une clé : elle se lit ensuite « absent », les autres clés sont intactes', () => {
    const stockage = creer()
    stockage.ecrire(definition, { nom: 'partie' })
    localStorage.setItem('undercover:joueursMemorises', 'intacte')

    stockage.effacer(definition)

    expect(localStorage.getItem('undercover:partieEnCours')).toBeNull()
    expect(stockage.lire(definition)).toEqual({ statut: 'absent' })
    expect(localStorage.getItem('undercover:joueursMemorises')).toBe('intacte')
  })

  // source: NF-001 Exigences de test « Cas limite : clé absente → absent sans erreur »
  it('rend « absent » sans erreur journalisée quand la clé n’existe pas', () => {
    expect(creer().lire(definition)).toEqual({ statut: 'absent' })
    expect(journal.erreur).not.toHaveBeenCalled()
  })

  describe('donnée stockée corrompue', () => {
    const CLE_CORROMPUE = `undercover:corrompu:partieEnCours:${HORODATAGE}`

    // req: F-001.Req-11
    it('met de côté une valeur au JSON invalide, la rend absente et journalise opération, clé, cause et corrélation', () => {
      localStorage.setItem('undercover:partieEnCours', '{pas du json')

      const resultat = creer().lire(definition)

      expect(resultat).toEqual({ statut: 'absent' })
      expect(localStorage.getItem('undercover:partieEnCours')).toBeNull()
      expect(localStorage.getItem(CLE_CORROMPUE)).toBe('{pas du json')
      expect(journal.erreur).toHaveBeenCalledTimes(1)
      expect(journal.erreur).toHaveBeenCalledWith({
        operation: 'stockage.lire',
        objet: 'partieEnCours',
        cause: expect.any(SyntaxError),
        correlation: 'app',
      })
    })

    // req: F-001.Req-11
    it.each([
      ['enveloppe nulle', 'null'],
      ['enveloppe sans schemaVersion', JSON.stringify({ donnee: { nom: 'x' } })],
      ['schemaVersion non entier', JSON.stringify({ schemaVersion: '1', donnee: { nom: 'x' } })],
      ['donnée refusée par la garde', JSON.stringify({ schemaVersion: 1, donnee: { nom: 3 } })],
    ])('met de côté une valeur non conforme à son schéma (%s)', (_cas, brut) => {
      localStorage.setItem('undercover:partieEnCours', brut)

      const resultat = creer().lire(definition)

      expect(resultat).toEqual({ statut: 'absent' })
      expect(localStorage.getItem('undercover:partieEnCours')).toBeNull()
      expect(localStorage.getItem(CLE_CORROMPUE)).toBe(brut)
      expect(journal.erreur).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'stockage.lire',
          objet: 'partieEnCours',
          cause: expect.any(Error),
          correlation: 'app',
        }),
      )
    })

    // req: F-001.Req-11
    it('met de côté une valeur d’un schemaVersion inconnu, plus récent que la version courante', () => {
      const brut = JSON.stringify({ schemaVersion: 2, donnee: { nom: 'futur' } })
      localStorage.setItem('undercover:partieEnCours', brut)

      const resultat = creer().lire(definition)

      expect(resultat).toEqual({ statut: 'absent' })
      expect(localStorage.getItem(CLE_CORROMPUE)).toBe(brut)
      expect(journal.erreur).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'stockage.lire',
          objet: 'partieEnCours',
          correlation: 'app',
        }),
      )
    })
  })

  describe('migrations', () => {
    // Définition factice en version 3 : aucune migration réelle n'existe en version 1.
    const definitionV3: DefinitionCle<Exemple> = {
      cle: 'partieEnCours',
      garde: estExemple,
      version: 3,
      migrations: {
        1: (d) => ({ libelle: (d as { ancienNom: string }).ancienNom }),
        2: (d) => ({ nom: (d as { libelle: string }).libelle }),
      },
    }

    // req: F-001.Req-11
    it('fait passer une valeur d’un schemaVersion ancien par la chaîne de migrations avant de la restituer', () => {
      localStorage.setItem(
        'undercover:partieEnCours',
        JSON.stringify({ schemaVersion: 1, donnee: { ancienNom: 'migrée' } }),
      )

      expect(creer().lire(definitionV3)).toEqual({ statut: 'present', donnee: { nom: 'migrée' } })
      expect(journal.erreur).not.toHaveBeenCalled()
    })

    // req: F-001.Req-11
    it('met de côté une valeur ancienne dont une migration manque', () => {
      const brut = JSON.stringify({ schemaVersion: 0, donnee: { ancienNom: 'x' } })
      localStorage.setItem('undercover:partieEnCours', brut)

      expect(creer().lire(definitionV3)).toEqual({ statut: 'absent' })
      expect(localStorage.getItem(`undercover:corrompu:partieEnCours:${HORODATAGE}`)).toBe(brut)
      expect(journal.erreur).toHaveBeenCalledTimes(1)
    })

    // source: NF-001 Notes d'architecture « valeur enveloppée avec schemaVersion et migrations »
    it('écrit la valeur au schemaVersion de sa définition', () => {
      creer().ecrire(definitionV3, { nom: 'n' })

      expect(JSON.parse(localStorage.getItem('undercover:partieEnCours') ?? '')).toEqual({
        schemaVersion: 3,
        donnee: { nom: 'n' },
      })
    })
  })

  describe('écriture refusée', () => {
    const stockageQuiRefuse = (erreur: unknown) => ({
      getItem: () => null,
      removeItem: () => {},
      setItem: () => {
        throw erreur
      },
    })

    // source: NF-001 TM-12 ; prérequis de F-001.Req-10 « Écriture refusée (quota dépassé) »
    it('remonte un QuotaExceededError sous une forme typée, sans exception, et le journalise', () => {
      const quota = new DOMException('quota', 'QuotaExceededError')

      const resultat = creer(stockageQuiRefuse(quota)).ecrire(definition, { nom: 'x' })

      expect(resultat).toEqual({ ok: false, raison: 'quota', cause: quota })
      expect(journal.erreur).toHaveBeenCalledWith({
        operation: 'stockage.ecrire',
        objet: 'partieEnCours',
        cause: quota,
        correlation: 'app',
      })
    })

    // source: NF-001 TM-12 (échec d'écriture remonté typé)
    it('remonte une autre erreur d’écriture sous la raison « autre », journalisée', () => {
      const panne = new Error('stockage indisponible')

      const resultat = creer(stockageQuiRefuse(panne)).ecrire(definition, { nom: 'x' })

      expect(resultat).toEqual({ ok: false, raison: 'autre', cause: panne })
      expect(journal.erreur).toHaveBeenCalledTimes(1)
    })
  })

  describe('lecture tolérante même quand la mise de côté ou la migration échoue', () => {
    // req: F-001.Req-11
    it('rend « absent » sans exception quand la copie de mise de côté est refusée (quota), retire la valeur et journalise', () => {
      localStorage.setItem('undercover:partieEnCours', '{pas du json')
      const quota = new DOMException('quota', 'QuotaExceededError')
      const stockagePlein = {
        getItem: (cle: string) => localStorage.getItem(cle),
        removeItem: (cle: string) => localStorage.removeItem(cle),
        setItem: () => {
          throw quota
        },
      }

      const resultat = creer(stockagePlein).lire(definition)

      expect(resultat).toEqual({ statut: 'absent' })
      expect(localStorage.getItem('undercover:partieEnCours')).toBeNull()
      expect(journal.erreur).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'stockage.lire',
          objet: 'partieEnCours',
          correlation: 'app',
        }),
      )
    })

    // req: F-001.Req-11
    it('met de côté une valeur dont la migration lève une exception, sans la propager', () => {
      localStorage.setItem(
        'undercover:partieEnCours',
        JSON.stringify({ schemaVersion: 1, donnee: { nom: 'ancien' } }),
      )
      const panne = new Error('migration cassée')
      const definitionV2: DefinitionCle<Exemple> = {
        ...definition,
        version: 2,
        migrations: {
          1: () => {
            throw panne
          },
        },
      }

      const resultat = creer().lire(definitionV2)

      expect(resultat).toEqual({ statut: 'absent' })
      expect(localStorage.getItem(`undercover:corrompu:partieEnCours:${HORODATAGE}`)).not.toBeNull()
      expect(journal.erreur).toHaveBeenCalledWith(
        expect.objectContaining({
          operation: 'stockage.lire',
          objet: 'partieEnCours',
          cause: panne,
        }),
      )
    })
  })
})
