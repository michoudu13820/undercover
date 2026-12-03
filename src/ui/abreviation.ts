const LETTRES_GARDEES = 3

/**
 * Marque d'une carte prise (F-001 Req-4, choix utilisateur du 2026-12-03) : les 3 premières lettres
 * du prénom suivies d'un point (« Clément » → « Clé. ») ; un prénom de 3 lettres ou moins reste
 * entier. Forme composée (NFC) : une lettre accentuée compte pour une.
 */
export function abregerNom(nom: string): string {
  const lettres = Array.from(nom.trim().normalize('NFC'))
  return lettres.length <= LETTRES_GARDEES
    ? lettres.join('')
    : `${lettres.slice(0, LETTRES_GARDEES).join('')}.`
}
