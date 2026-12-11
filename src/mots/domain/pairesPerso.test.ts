import { describe, expect, it } from 'vitest'
import { creerPaire } from './paireDeMots'
import {
  ajouterPairePerso,
  champsEnFaute,
  estListePairesPerso,
  fusionnerCandidates,
  MAX_PAIRES_PERSO,
  retirerPairePerso,
} from './pairesPerso'

describe('paires perso', () => {
  // req: F-002.Req-1
  it('ajoute une paire normalisée en tête de liste (espaces réduits, casse et accents gardés)', () => {
    const existante = creerPaire('chat', 'tigre')

    const resultat = ajouterPairePerso([existante], '  Crème   brûlée ', 'Flan ')

    expect(resultat).toEqual({
      ok: true,
      paires: [{ id: 'creme brulee|flan', mots: ['Crème brûlée', 'Flan'] }, existante],
    })
  })

  // req: F-002.Req-1
  it.each([
    ['vide', ' ', 'flan'],
    ['vide', 'flan', ''],
    ['tropLong', 'a'.repeat(31), 'flan'],
    ['identiques', 'Été', 'ete'],
    ['dejaPresente', 'Tigre', 'CHAT'],
  ] as const)('refuse (%s) : « %s » / « %s »', (erreur, motA, motB) => {
    expect(ajouterPairePerso([creerPaire('chat', 'tigre')], motA, motB)).toEqual({
      ok: false,
      erreur,
    })
  })

  // req: F-002.Req-1
  it(`accepte 30 caractères ; refuse au-delà de ${MAX_PAIRES_PERSO} paires`, () => {
    expect(ajouterPairePerso([], 'é'.normalize('NFD').repeat(30), 'flan').ok).toBe(true)
    const pleines = Array.from({ length: MAX_PAIRES_PERSO }, (_, i) => creerPaire(`a${i}`, `b${i}`))

    expect(MAX_PAIRES_PERSO).toBe(500)
    expect(ajouterPairePerso(pleines, 'pizza', 'quiche')).toEqual({ ok: false, erreur: 'limite' })
  })

  // req: F-002.Req-2
  it('retire une paire par son identifiant', () => {
    const a = creerPaire('chat', 'tigre')
    const b = creerPaire('mer', 'océan')

    expect(retirerPairePerso([a, b], a.id)).toEqual([b])
  })

  // req: F-002.Req-3
  it('fusionne banque et paires perso sans doublon d’identifiant', () => {
    const banque = [creerPaire('chat', 'tigre'), creerPaire('mer', 'océan')]
    const perso = [creerPaire('Tigre', 'Chat'), creerPaire('pizza', 'quiche')]

    expect(fusionnerCandidates(banque, perso).map((p) => p.id)).toEqual([
      'chat|tigre',
      'mer|ocean',
      'pizza|quiche',
    ])
  })

  // req: F-002.Req-1 (lecture tolérante du stockage)
  it('garde : liste de paires { id, mots: [texte, texte] } seulement', () => {
    expect(estListePairesPerso([creerPaire('a', 'b')])).toBe(true)
    expect(estListePairesPerso([])).toBe(true)
    expect(estListePairesPerso({})).toBe(false)
    expect(estListePairesPerso([{ id: 'a|b', mots: ['a'] }])).toBe(false)
    expect(estListePairesPerso([{ id: 1, mots: ['a', 'b'] }])).toBe(false)
    expect(estListePairesPerso([null])).toBe(false)
  })
})

describe('champs en faute d’un refus (A11Y-012)', () => {
  // bug:A11Y-012
  it.each([
    ['vide', '', ' ', ['motA', 'motB']],
    ['vide', 'pizza', '  ', ['motB']],
    ['tropLong', 'x'.repeat(31), 'pizza', ['motA']],
    ['tropLong', 'pizza', 'x'.repeat(30), []],
    ['identiques', 'pizza', 'Pizza', ['motA', 'motB']],
    ['dejaPresente', 'pizza', 'quiche', ['motA', 'motB']],
    ['limite', 'pizza', 'quiche', []],
  ] as const)('%s (« %s », « %s ») : %j', (erreur, motA, motB, attendus) => {
    expect(champsEnFaute(erreur, motA, motB)).toEqual(attendus)
  })
})
