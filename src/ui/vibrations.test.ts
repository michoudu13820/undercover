import { describe, expect, it } from 'vitest'
import { MOTIF_FIN, MOTIF_REVELATION, motifDeVibration, type MomentDeJeu } from './vibrations'

const vote: MomentDeJeu = { nom: 'vote' }
const elimination = (joueurId: string): MomentDeJeu => ({ nom: 'elimination', joueurId })
const fin: MomentDeJeu = { nom: 'fin' }

// req: F-022.Req-6
describe('moments de vibration', () => {
  it('révélation du rôle d’un éliminé : une vibration de 200 ms', () => {
    expect(MOTIF_REVELATION).toBe(200)
    expect(motifDeVibration(vote, elimination('j1'))).toBe(MOTIF_REVELATION)
  })

  it('écran de fin : trois vibrations de 100 ms séparées de 100 ms', () => {
    expect(MOTIF_FIN).toEqual([100, 100, 100, 100, 100])
    expect(motifDeVibration(elimination('j1'), fin)).toBe(MOTIF_FIN)
  })

  it('un deuxième éliminé à la suite (lié de Cupidon, cible du Vengeur) vibre aussi', () => {
    expect(motifDeVibration(elimination('j1'), elimination('j2'))).toBe(MOTIF_REVELATION)
  })

  it.each([
    ['le même écran d’élimination', elimination('j1'), elimination('j1')],
    ['la fin déjà affichée', fin, fin],
    ['un autre écran de jeu', elimination('j1'), vote],
  ])('pas de vibration pour %s (une seule par moment de jeu)', (_cas, avant, apres) => {
    expect(motifDeVibration(avant, apres)).toBeNull()
  })
})
