import { member } from '../squads.ts'
import { bi } from '../i18n.ts'
import type { Match } from '../match.ts'
import { gradeHint, gradeName } from './gradeLabels.ts'
import './gradeBanner.css'

// Bandeau de l'arbitre de la Maracana : affiché 3,2 s après chaque décision (carton ou but refusé).
export function createGradeBanner() {
  const root = document.createElement('div')
  root.id = 'gradeBanner'
  root.hidden = true
  root.setAttribute('role', 'status')
  document.body.appendChild(root)
  let shown: unknown = null, refused: unknown = null
  let until = 0
  const show = (className: string, html: string, now: number) => {
    until = now + 3.2
    root.className = className
    root.innerHTML = html
    root.hidden = false
  }
  return (m: Match, now: number) => {
    const r = m.refusal, c = m.lastCard
    // Un nouveau match repart sans décision : le bandeau précédent disparaît.
    if (!r) refused = null
    if (!c) shown = null
    if (r && r !== refused) {
      // Le ballon est entré, mais la règle des zones annule le but.
      refused = r
      show('refused', `<b>${bi('But refusé', 'No goal')}</b><em>${r.reason === 'nine' ?
        bi('Tir parti de l’extérieur des 9 m', 'Shot taken outside the 9 m line') :
        bi('Attaquant dans la zone des 6 m', 'Attacker inside the 6 m zone')}</em>`, now)
    } else if (c && c !== shown) {
      shown = c
      show('grade' + c.grade, `<b>${gradeName(c.grade)}</b><span>${member(c.id).name}</span><em>${gradeHint(c.grade)}</em>`, now)
    } else if (!root.hidden && (now > until || (!r && !c))) root.hidden = true
  }
}
