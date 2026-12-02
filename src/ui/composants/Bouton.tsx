import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primaire' | 'secondaire'
}

/** Bouton pill du design system (styles : src/styles/app.css, classe .bouton). */
export function Bouton({ variante = 'secondaire', className, type = 'button', ...props }: Props) {
  const classes = ['bouton', `bouton--${variante}`, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props} />
}
