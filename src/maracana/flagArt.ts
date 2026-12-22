// Drapeaux des nations (flag-icons, MIT, copiés par scripts/flags.mjs dans public/flags/).
import { localAsset } from '../streams.ts'

export const flagUrl = (code: string) => localAsset('flags/' + code + '.svg')

/** Écusson en forme de blason, rempli par le drapeau. `key` rend l'identifiant du découpage unique. */
export function flagShield(code: string, key: string, viewBox = '0 0 32 34') {
  const clip = 'fs-' + key
  return `<svg viewBox="${viewBox}" aria-hidden="true"><defs><clipPath id="${clip}"><path d="M16 1.5 29 5.5v11.2c0 8-5.6 13.4-13 15.8C8.6 30.1 3 24.7 3 16.7V5.5z"/></clipPath></defs>
    <image href="${flagUrl(code)}" x="0" y="0" width="32" height="34" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"/>
    <path d="M16 1.5 29 5.5v11.2c0 8-5.6 13.4-13 15.8C8.6 30.1 3 24.7 3 16.7V5.5z" fill="none" stroke="#031522" stroke-width="1.6"/></svg>`
}
