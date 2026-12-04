import { afterEach, describe, expect, it, vi } from 'vitest'
import { telechargerFichier } from './telechargement'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('telechargerFichier', () => {
  // req: NF-005.Req-1
  it('télécharge le contenu JSON sous le nom donné, puis libère l’URL', async () => {
    const creerUrl = vi.fn((_blob: Blob) => 'blob:sauvegarde')
    const libererUrl = vi.fn()
    Object.assign(URL, { createObjectURL: creerUrl, revokeObjectURL: libererUrl })
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('sauvegarde.json')
      expect(this.href).toBe('blob:sauvegarde')
    })

    telechargerFichier('sauvegarde.json', '{"a":1}')

    expect(clic).toHaveBeenCalledTimes(1)
    const blob = creerUrl.mock.calls[0][0]
    expect(blob.type).toBe('application/json')
    expect(await blob.text()).toBe('{"a":1}')
    expect(libererUrl).toHaveBeenCalledWith('blob:sauvegarde')
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
