/** Liste de noms en texte : « A, B et C » (`et` : le mot de liaison de la langue, clé `commun.et`). */
export function enumerer(noms: readonly string[], et: string): string {
  return noms.length <= 1 ? (noms[0] ?? '') : `${noms.slice(0, -1).join(', ')} ${et} ${noms.at(-1)}`
}
