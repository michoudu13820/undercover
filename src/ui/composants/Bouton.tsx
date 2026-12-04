import type { ComponentProps } from 'react'

interface Props extends ComponentProps<'button'> {
  /** danger : action destructrice, toujours confirmée (audit UX du 2026-12-04, constat 21). */
  variante?: 'primaire' | 'secondaire' | 'danger'
}

/** Bouton pill du design system (styles : src/styles/app.css, classe .bouton). */
export function Bouton({ variante = 'secondaire', className, type = 'button', ...props }: Props) {
  const classes = ['bouton', `bouton--${variante}`, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props} />
}
