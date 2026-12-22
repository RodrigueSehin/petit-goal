// Écran des remplacements dans la pause d'un match de Maracana, et ligne d'information sous le score
// (fautes d'équipe, infériorité numérique, joueur fatigué).
import { bi } from '../i18n.ts'
import type { Match } from '../match.ts'
import { club, getLineup } from '../squads.ts'
import type { Bench } from './bench.ts'
import './benchPane.css'

const bar = (e: number) => `<i class="bpBar" style="--e:${Math.round(e * 100)}%" aria-label="${bi('Endurance', 'Stamina')} ${Math.round(e * 100)} %"></i>`

/** Contenu de l'onglet de pause : les six joueurs sur le terrain et le banc, avec leur endurance. */
export function benchMarkup(m: Match, bench: Bench, pick: { slot: number; index: number }) {
  const team = club(0), lineup = getLineup(0)
  const field = lineup.map((index, slot) => {
    const p = team.players[index], id = slot, away = m.discipline.isAway(id)
    return `<button data-sub-field="${slot}" aria-pressed="${pick.slot === slot}"${away ? ' disabled' : ''}>
      <b>${p.number}</b><span>${p.name}</span>${away ? `<em>${bi('Hors du terrain', 'Off the pitch')}</em>` : bar(m.stamina[id])}</button>`
  }).join('')
  const benchRows = team.players.map((p, index) => ({ p, index })).filter(({ index }) => !lineup.includes(index)).map(({ p, index }) => {
    const barred = bench.barred[0].has(index)
    return `<button data-sub-bench="${index}" aria-pressed="${pick.index === index}"${barred ? ' disabled' : ''}>
      <b>${p.number}</b><span>${p.name}</span>${barred ? `<em>${bi('Indisponible', 'Unavailable')}</em>` : bar(bench.energy[0][index])}</button>`
  }).join('')
  return `<div class="bpPane">
    <p class="bpLead">${bi('Choisis un joueur sur le terrain puis un remplaçant. Le changement se fait sans arrêter le jeu.', 'Pick a player on the pitch, then a substitute. The change happens without stopping play.')}</p>
    <section><h3>${bi('Sur le terrain', 'On the pitch')}</h3>${field}</section>
    <section><h3>${bi('Banc', 'Bench')}</h3>${benchRows}</section>
  </div>`
}

/** Ligne sous le score : fautes d'équipe, infériorité et joueur le plus fatigué de l'équipe du joueur. */
export function benchInfo(m: Match) {
  const fouls = m.discipline.teamFouls
  const short = [0, 1].map(team => m.players.filter(p => p.team === team && m.discipline.isAway(p.id)).length)
  const parts = [`${bi('Fautes', 'Fouls')} ${fouls[0]} – ${fouls[1]}`]
  if (short[0] || short[1]) {
    const left = Math.max(...m.players.map(p => m.discipline.away[p.id]))
    parts.push(`${6 - short[0]} ${bi('contre', 'v')} ${6 - short[1]} · ${Math.floor(left / 60)}:${String(Math.ceil(left % 60) % 60).padStart(2, '0')}`)
  }
  let tired = -1
  for (let id = 0; id < 6; id++) if (!m.discipline.isAway(id) && m.stamina[id] < 0.35 && (tired < 0 || m.stamina[id] < m.stamina[tired])) tired = id
  if (tired >= 0) parts.push(`${club(0).players[getLineup(0)[tired]].name} ${bi('fatigué·e · pause pour changer', 'tired · pause to substitute')}`)
  return parts.join('  ·  ')
}
