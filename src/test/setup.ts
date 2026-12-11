import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Étanchéité : chaque test repart d'un DOM et d'un localStorage (jsdom) vides.
afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-taille-texte')
  document.documentElement.removeAttribute('data-animations')
  document.documentElement.removeAttribute('lang')
})
