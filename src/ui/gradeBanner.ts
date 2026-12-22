import { member } from '../squads.ts'
import type { Match } from '../match.ts'
import { gradeHint, gradeName } from './gradeLabels.ts'
import './gradeBanner.css'

// Bandeau de discipline de la Maracana : affiché 3,2 s après chaque décision de l'arbitre.
export function createGradeBanner() {
  const root = document.createElement('div')
  root.id = 'gradeBanner'
  root.hidden = true
  root.setAttribute('role', 'status')
  document.body.appendChild(root)
  let shown: unknown = null
  let until = 0
  return (m: Match, now: number) => {
    const c = m.lastCard
    if (!c) { shown = null; root.hidden = true; return }
    if (c !== shown) {
      shown = c
      until = now + 3.2
      root.className = 'grade' + c.grade
      root.innerHTML = `<b>${gradeName(c.grade)}</b><span>${member(c.id).name}</span><em>${gradeHint(c.grade)}</em>`
      root.hidden = false
    } else if (!root.hidden && now > until) root.hidden = true
  }
}
