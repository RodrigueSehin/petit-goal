// Choix de la nation pour la Coupe du Monde de Maracana. Même habillage que le choix du club de
// la Coupe TCHIN-TCHIN (src/cup/desk.css s'applique aux deux), avec le trophée du Maracana à droite.
import { bi, onLanguageChange } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { moveFocus } from '../cup/desk.ts'
import { NATIONS, nationName, type Nation } from './nations.ts'
import './pick.css'

const trophy = new URL('./trophy.webp', import.meta.url).href
const STORE = 'pg.maracana.v1'

type Level = 0 | 1 | 2
interface Hooks {
  /** Lance le match de la nation choisie au niveau choisi. */
  play(nation: Nation, level: Level): void
  /** Retour au menu de la Coupe du Monde. */
  back(): void
  reset(): void
}

const levels = () => [bi('Débutant', 'Beginner'), bi('Confirmé', 'Skilled'), bi('Expert', 'Expert')]
const back = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const arrow = '<svg viewBox="0 0 26 20" aria-hidden="true"><path d="M2 10h20M14 3l8 7-8 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>'

/** Écusson aux couleurs de la nation : trois bandes verticales dans un blason. */
export function nationBadge(n: Nation) {
  const clip = 'nb-' + n.id
  const [a, b, c] = n.colors
  return `<svg viewBox="0 0 32 34" aria-hidden="true"><defs><clipPath id="${clip}"><path d="M16 1.5 29 5.5v11.2c0 8-5.6 13.4-13 15.8C8.6 30.1 3 24.7 3 16.7V5.5z"/></clipPath></defs>
    <g clip-path="url(#${clip})"><rect x="0" y="0" width="11.4" height="34" fill="${a}"/><rect x="11.3" y="0" width="9.4" height="34" fill="${b}"/><rect x="20.6" y="0" width="12" height="34" fill="${c}"/></g>
    <path d="M16 1.5 29 5.5v11.2c0 8-5.6 13.4-13 15.8C8.6 30.1 3 24.7 3 16.7V5.5z" fill="none" stroke="#031522" stroke-width="1.6"/></svg>`
}

function load(): { nation: number; level: Level } {
  try {
    const data = JSON.parse(localStorage.getItem(STORE) ?? '{}')
    const nation = NATIONS.findIndex(n => n.id === data.nation)
    return { nation: nation >= 0 ? nation : 0, level: [0, 1, 2].includes(data.level) ? data.level : 1 }
  } catch { return { nation: 0, level: 1 } }
}

export class MaracanaPick {
  private root = document.createElement('dialog')
  private hooks: Hooks
  private nation = 0
  private level: Level = 1

  constructor(hooks: Hooks) {
    this.hooks = hooks
    const root = this.root
    root.id = 'maracanaPick'
    document.body.appendChild(root)
    root.addEventListener('cancel', e => { e.preventDefault(); this.leave() })
    root.addEventListener('click', e => {
      const btn = (e.target as Element).closest('button')
      if (btn) this.action(btn)
    })
    onLanguageChange(() => { if (root.open) this.render() })
  }

  get active() { return this.root.open }
  get chosen() { return NATIONS[this.nation] }

  open(level?: number) {
    const saved = load()
    this.nation = saved.nation
    this.level = (level ?? saved.level) as Level
    this.hooks.reset()
    this.root.showModal()
    this.render()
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

  private save() {
    try { localStorage.setItem(STORE, JSON.stringify({ nation: NATIONS[this.nation].id, level: this.level })) } catch { /* stockage indisponible */ }
  }

  private action(btn: HTMLButtonElement) {
    const { act, team, cupLevel } = btn.dataset
    if (team != null || cupLevel != null) {
      if (team === 'random') this.nation = Math.floor(Math.random() * NATIONS.length)
      else if (team != null) this.nation = Number(team)
      if (cupLevel != null) this.level = Number(cupLevel) as Level
      this.save()
      this.update()
      if (team === 'random') this.root.querySelector<HTMLButtonElement>(`[data-team="${this.nation}"]`)?.focus({ preventScroll: true })
      return
    }
    if (act === 'back') this.leave()
    else if (act === 'play') {
      this.save()
      const nation = this.chosen, level = this.level
      this.close()
      this.hooks.play(nation, level)
    }
  }

  private update() {
    this.root.querySelector('#cupPicked')!.textContent = nationName(this.chosen)
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-team],[data-cup-level]')) {
      const on = el.dataset.team != null ? Number(el.dataset.team) === this.nation : Number(el.dataset.cupLevel) === this.level
      if (el.dataset.team !== 'random') el.setAttribute('aria-pressed', String(on))
    }
  }

  private render() {
    const root = this.root
    root.setAttribute('aria-label', bi('Coupe du Monde de Maracana · Ta nation', 'Maracana World Cup · Your nation'))
    root.innerHTML = `<div class="cupWorld" aria-hidden="true"><div class="cupGlow"></div><div class="cupHills"></div></div>
      <div class="cupWrap">
       <nav><button data-act="back">${back} ${bi('Retour', 'Back')}</button><div></div></nav>
       <div class="cupBody">
        <div class="cupForm">
          <h2>${bi('Coupe du Monde', 'Maracana')} <em>${bi('de Maracana', 'World Cup')}</em></h2>
          <p class="cupLead">${bi('24 nations · 6 contre 6 sans gardien · poules puis phase finale', '24 nations · 6 v 6, no keepers · groups then knockout')}</p>
          <div class="cupPickTitle"><span>${bi('Ta nation', 'Your nation')}</span><b aria-live="polite" id="cupPicked"></b>
          <button data-team="random"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" rx="5" width="26" height="26"/><path stroke-width="4" d="M10 10h.1M22 10h.1M16 16h.1M10 22h.1M22 22h.1"/></svg>${bi('Hasard', 'Random')}</button></div>
          <div class="cupClubs">${NATIONS.map((n, i) => `<button data-team="${i}" title="${nationName(n)}" aria-label="${nationName(n)}">${nationBadge(n)}${n.id}</button>`).join('')}</div>
          <div class="cupLevel" role="group" aria-label="${bi('Niveau', 'Difficulty')}">${levels().map((l, i) => `<button data-cup-level="${i}">${l}</button>`).join('')}</div>
          <button class="cupGo" data-act="play">${bi('Jouer', 'Play')} ${arrow}</button>
        </div>
        <div class="cupHero" aria-hidden="true"><div class="cupLight"></div><img src="${trophy}" alt=""><div class="cupBase"></div></div>
       </div>
       <div class="cupFoot">${bi('Match d’essai contre l’IA en attendant la compétition', 'Trial match against the AI until the competition opens')}</div>
      </div>`
    this.update()
    root.scrollTop = 0
    root.querySelector<HTMLButtonElement>('[data-team][aria-pressed="true"]')?.focus({ preventScroll: true })
  }
}
