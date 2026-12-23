// Avatar du joueur : un portrait du jeu, composé avec les mêmes choix que l'apparence des joueurs
// (teint, visage, coiffure, couleur des cheveux, accessoire), dans la couleur de son quartier.
import { restyle, squads, type Member } from '../squads.ts'
import { portraitOf } from '../portraits.ts'
import type { Profile, Quartier } from './store.ts'
import { CROWN, JERSEYS } from './rewards.ts'

export const QUARTIER_COLORS: Record<Quartier, string> = {
  Yopougon: '#e85d2a', Cocody: '#d8341b', Abobo: '#0b7d3d', Adjamé: '#c8312d', Treichville: '#1f7a8c',
  Koumassi: '#6a3fb5', Marcory: '#f2a516', 'Port-Bouët': '#1d4fa0', Bingerville: '#2e8b57',
}

/** Joueur d'apparence modifiable servant d'avatar (copie d'un joueur du jeu, jamais modifié lui-même). */
export function avatarMember(profile: Profile): Member {
  const origin = squads[0].players[0]
  const me = { ...origin, face: { ...origin.face }, name: profile.pseudo || 'Toi', number: profile.number }
  restyle(me, origin, 200, 0, profile.look)
  return me
}

/** Portrait de l'avatar : maillot du quartier ou maillot spécial, couronne du roi par-dessus. */
export function avatarSvg(profile: Profile) {
  const shirt = JERSEYS.find(j => j.id === profile.jersey)?.color ?? QUARTIER_COLORS[profile.quartier]
  const svg = portraitOf(avatarMember(profile), shirt)
  return profile.crown ? svg.replace(/<\/svg>\s*$/, CROWN + '</svg>') : svg
}
