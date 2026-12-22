// Écran des poules de la Coupe du Monde de Maracana, après le choix de la nation : tirage par
// chapeaux, choix du maillot et composition des équipes. Même habillage que la Coupe TCHIN-TCHIN.
import { bi, onLanguageChange } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { moveFocus } from '../cup/desk.ts'
import { roleLabel, type Club } from '../squads.ts'
import { NATIONS, nationName, type Nation } from './nations.ts'
import { drawGroups, firstMatch, groupLetter, nationById, type Groups } from './draw.ts'
import { alternate, squadOf } from './squads.ts'
import { flagShield, flagUrl } from './flagArt.ts'
import { loadPrefs, savePrefs, type Level } from './store.ts'
import './groups.css'

interface Hooks {
  /** Lance le premier match de poule : la nation dans le maillot choisi contre son adversaire. */
  play(home: Club, away: Club, level: Level): void
  /** Retour au choix de la nation. */
  back(): void
  reset(): void
}

const back = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const arrow = '<svg viewBox="0 0 26 20" aria-hidden="true"><path d="M2 10h20M14 3l8 7-8 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const dice = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" rx="5" width="26" height="26"/><path stroke-width="4" d="M10 10h.1M22 10h.1M16 16h.1M10 22h.1M22 22h.1"/></svg>'

/** Maillot vu de face : corps, manches et col aux couleurs du club (motif « galon »). */
export function shirt(team: Club) {
  return `<svg viewBox="0 0 64 56" aria-hidden="true" class="mgShirt">
    <path d="M20 4 8 10 2 24l9 4 4-8v32h34V20l4 8 9-4-6-14L44 4c-2 5-6 7-12 7S22 9 20 4Z" fill="${team.primary}" stroke="#031522" stroke-width="2" stroke-linejoin="round"/>
    <path d="M8 10 2 24l9 4 4-8zM56 10l6 14-9 4-4-8z" fill="${team.secondary}" stroke="#031522" stroke-width="2" stroke-linejoin="round"/>
    <path d="M20 4c2 5 6 7 12 7s10-2 12-7" fill="none" stroke="${team.secondary}" stroke-width="4"/>
    <path d="M15 48h34" stroke="${team.accent}" stroke-width="3"/></svg>`
}

export class MaracanaGroups {
  private root = document.createElement('dialog')
  private hooks: Hooks
  private nation: Nation = NATIONS[0]
  private level: Level = 1
  private kit: 0 | 1 = 0
  private groups: Groups = []
  /** Équipe dont la composition est affichée. */
  private shown = NATIONS[0].id

  constructor(hooks: Hooks) {
    this.hooks = hooks
    const root = this.root
    root.id = 'maracanaGroups'
    document.body.appendChild(root)
    root.addEventListener('cancel', e => { e.preventDefault(); this.leave() })
    root.addEventListener('click', e => {
      const btn = (e.target as Element).closest('button')
      if (btn) this.action(btn)
    })
    onLanguageChange(() => { if (root.open) this.render() })
  }

  get active() { return this.root.open }

  open(nation: Nation, level: Level) {
    const prefs = loadPrefs()
    this.nation = nation
    this.level = level
    this.kit = prefs.kit
    this.groups = prefs.groups ?? drawGroups()
    this.shown = nation.id
    savePrefs({ groups: this.groups })
    this.hooks.reset()
    this.root.showModal()
    this.render('play')
  }

  close() {
    if (this.root.open) this.root.close()
    this.root.replaceChildren()
    this.hooks.reset()
  }

  private leave() {
    this.close()
    this.hooks.back()
  }

  read(input: ControlsState) {
    if (input.back || input.pause) this.leave()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX, input.navY)
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
  }

  key(e: KeyboardEvent) {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    moveFocus(this.root, Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'), Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'))
  }

  /** Maillot de la nation choisie : principal, ou de rechange aux couleurs inversées. */
  private home() {
    const team = squadOf(this.nation)
    return this.kit ? alternate(team) : team
  }

  private action(btn: HTMLButtonElement) {
    const { act, kit, team } = btn.dataset
    if (act === 'back') return this.leave()
    if (kit != null) {
      this.kit = Number(kit) as 0 | 1
      savePrefs({ kit: this.kit })
      return this.render(`[data-kit="${kit}"]`)
    }
    if (team != null) {
      this.shown = team
      return this.render(`[data-team="${team}"]`)
    }
    if (act === 'redraw') {
      this.groups = drawGroups()
      savePrefs({ groups: this.groups })
      return this.render('[data-act="redraw"]')
    }
    if (act === 'play') {
      const away = squadOf(nationById(firstMatch(this.groups, this.nation.id).opponent)!)
      const home = this.home(), level = this.level
      this.close()
      this.hooks.play(home, away, level)
    }
  }

  private render(focus = '') {
    const root = this.root
    const mine = this.nation.id
    const { group, opponent } = firstMatch(this.groups, mine)
    const rival = nationById(opponent)!
    const shown = nationById(this.shown) ?? this.nation
    const squad = squadOf(shown)
    root.setAttribute('aria-label', bi('Coupe du Monde de Maracana · Les poules', 'Maracana World Cup · The groups'))
    const tables = this.groups.map((ids, g) => `<section class="mgGroup${g === group ? ' mine' : ''}">
        <h3>${bi('Poule', 'Group')} ${groupLetter(g)}</h3>
        <ol>${ids.map(id => {
          const n = nationById(id)!
          return `<li><button data-team="${id}" aria-pressed="${id === this.shown}"${id === mine ? ' class="me"' : ''}>
            <img src="${flagUrl(n.flag)}" alt="" loading="lazy"><span>${nationName(n)}</span>${id === mine ? `<em>${bi('Toi', 'You')}</em>` : ''}</button></li>`
        }).join('')}</ol></section>`).join('')
    const team = squadOf(this.nation)
    const kits = [team, alternate(team)].map((t, i) =>
      `<button data-kit="${i}" aria-pressed="${i === this.kit}">${shirt(t)}<span>${i ? bi('Maillot 2', 'Kit 2') : bi('Maillot 1', 'Kit 1')}</span></button>`).join('')
    root.innerHTML = `<div class="cupWorld" aria-hidden="true"><div class="cupGlow"></div><div class="cupHills"></div></div>
      <div class="cupWrap">
       <nav><button data-act="back">${back} ${bi('Retour', 'Back')}</button>
        <div><button data-act="redraw">${dice} ${bi('Nouveau tirage', 'Redraw')}</button></div></nav>
       <div class="mgBody">
        <div class="mgDraw">
          <h2>${bi('Les poules', 'The groups')} <em>${bi('Maracana', 'Maracana')}</em></h2>
          <p class="cupLead">${bi('Les deux premiers de chaque poule et les quatre meilleurs troisièmes vont en huitièmes.', 'The top two in each group and the four best third-placed teams reach the round of 16.')}</p>
          <div class="mgGroups">${tables}</div>
        </div>
        <aside class="mgSide">
          <div class="mgCard">
            <h3>${bi('Ton maillot', 'Your kit')}</h3>
            <div class="mgKits" role="group" aria-label="${bi('Maillot', 'Kit')}">${kits}</div>
          </div>
          <div class="mgCard">
            <h3>${bi('Composition', 'Line-up')}</h3>
            <div class="mgTeam">${flagShield(shown.flag, 'line-' + shown.id)}<b>${nationName(shown)}</b>${shirt(shown.id === mine ? this.home() : squad)}</div>
            <ol class="mgPlayers">${squad.players.map(p => `<li><b>${p.number}</b><span>${p.name}</span><small>${roleLabel(p.role as Parameters<typeof roleLabel>[0])}</small></li>`).join('')}</ol>
          </div>
          <button class="cupGo" data-act="play"><span class="mgGo">${bi('Jouer', 'Play')} · ${bi('Poule', 'Group')} ${groupLetter(group)} ${arrow}</span>
            <small>${nationName(this.nation)} – ${nationName(rival)}</small></button>
        </aside>
       </div>
       <div class="cupFoot">${bi('Premier match de poule · 6 contre 6 sans gardien', 'First group match · 6 v 6, no keepers')}</div>
      </div>`
    root.scrollTop = 0
    ;(root.querySelector<HTMLButtonElement>(focus) ?? root.querySelector<HTMLButtonElement>('.cupGo'))?.focus({ preventScroll: true })
  }
}
