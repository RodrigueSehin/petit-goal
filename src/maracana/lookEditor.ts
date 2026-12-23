// Fenêtre de modification de l'apparence des joueurs d'une équipe nationale : teint, visage,
// coiffure, couleur des cheveux et accessoire. Chaque choix est enregistré aussitôt.
import { bi } from '../i18n.ts'
import { CUTS, skinSwatch, type Look } from '../squads.ts'
import { nationById } from './draw.ts'
import { nationName } from './nations.ts'
import { squadOf } from './squads.ts'
import { lookOf, originOf, saveLook } from './looks.ts'
import { portraitOf } from '../portraits.ts'
import './lookEditor.css'

export const cutNames: Record<string, [string, string]> = {
  taper: ['Dégradé', 'Taper fade'], court: ['Court', 'Short'], afro: ['Afro', 'Afro'], crête: ['Crête', 'Mohawk'],
  cornrows: ['Nattes collées', 'Cornrows'], vanilles: ['Vanilles', 'Twists'], locks: ['Locks', 'Locs'], boucles: ['Boucles', 'Curls'],
  tresses: ['Tresses', 'Braids'], chignon: ['Chignon', 'Bun'], couettes: ['Couettes', 'Bunches'], queue: ['Queue de cheval', 'Ponytail'],
}
export const dyes: [string, string, string][] = [['#15121c', 'Noir', 'Black'], ['#4a2e20', 'Brun', 'Brown'], ['#6b4226', 'Châtain', 'Chestnut'],
  ['#b8894a', 'Blond', 'Blond'], ['#d96a2b', 'Roux', 'Ginger'], ['#e8e2d5', 'Platine', 'Platinum'], ['#2f6fd6', 'Bleu', 'Blue']]
export const bands: [string, string, string][] = [['#ffffff', 'Blanc', 'White'], ['#f77f00', 'Orange', 'Orange'], ['#009e60', 'Vert', 'Green'],
  ['#ffd23f', 'Or', 'Gold'], ['#1d4fa0', 'Bleu', 'Blue'], ['#ce1126', 'Écarlate', 'Scarlet'], ['#15121c', 'Noir', 'Black']]

export class LookEditor {
  private root = document.createElement('dialog')
  private nation = 'civ'
  private index = 0
  private done: () => void = () => {}

  constructor() {
    this.root.id = 'lookEditor'
    document.body.appendChild(this.root)
    this.root.addEventListener('cancel', e => { e.preventDefault(); this.close() })
    this.root.addEventListener('click', e => {
      const btn = (e.target as Element).closest<HTMLButtonElement>('button')
      if (btn) this.action(btn)
    })
  }

  get active() { return this.root.open }

  open(nation: string, done: () => void = () => {}, index = 0) {
    this.nation = nation
    this.index = index
    this.done = done
    this.root.showModal()
    this.render('[data-player="' + index + '"]')
  }

  private close() {
    if (this.root.open) this.root.close()
    this.root.replaceChildren()
    this.done()
  }

  private action(btn: HTMLButtonElement) {
    const { act, player, field, value } = btn.dataset
    if (act === 'close') return this.close()
    if (player != null) { this.index = Number(player); return this.render(`[data-player="${player}"]`) }
    const look: Look = { ...lookOf(this.nation, this.index) }
    if (act === 'reset') saveLook(this.nation, this.index, {})
    else if (field) {
      const key = field as keyof Look
      if (value === '') delete look[key]
      else (look as Record<string, unknown>)[key] = key === 'shade' || key === 'face' ? Number(value) : value
      saveLook(this.nation, this.index, look)
    }
    this.render(field ? `[data-field="${field}"][data-value="${value}"]` : '[data-act="reset"]')
  }

  private render(focus: string) {
    const nation = nationById(this.nation)!, squad = squadOf(nation), p = squad.players[this.index], o = originOf(p)
    const look = lookOf(this.nation, this.index)
    const choice = (field: keyof Look, value: string | number, label: string, extra = '') =>
      `<button data-field="${field}" data-value="${value}" aria-pressed="${(look[field] ?? (field === 'band' ? '#ffffff' : '')) === value}"${extra}>${label}</button>`
    const swatch = (field: keyof Look, value: string | number, color: string, label: string) =>
      choice(field, value, `<i style="background:${color}"></i><span class="leHide">${label}</span>`, ` class="leSwatch" title="${label}" aria-label="${label}"`)
    this.root.setAttribute('aria-label', bi('Apparence des joueurs', 'Player looks') + ' · ' + nationName(nation))
    this.root.innerHTML = `<h2>${bi('Apparence', 'Looks')} · ${nationName(nation)}</h2>
      <div class="lePlayers">${squad.players.map((q, i) => `<button data-player="${i}" aria-pressed="${i === this.index}"><b>${q.number}</b>${q.name}</button>`).join('')}</div>
      <div class="leBody"><figure class="lePreview" aria-label="${bi('Aperçu de', 'Preview of')} ${p.name}">${portraitOf(p, squad.primary)}
        <figcaption><b>${p.number}</b>${p.name}${p.accessory === 'wristbands' || p.accessory === 'both' ? `<small>${bi('Poignets', 'Wristbands')} <i style="background:${p.band}"></i></small>` : ''}</figcaption></figure>
      <div class="leGrid">
        <section><h3>${bi('Teint', 'Skin tone')}</h3><div class="leRow">${swatch('shade', '', o.skin, bi('D’origine', 'Original'))}
          ${Array.from({ length: 10 }, (_, k) => swatch('shade', k + 1, skinSwatch(k + 1), bi('Teint ', 'Tone ') + (k + 1))).join('')}</div></section>
        <section><h3>${bi('Visage', 'Face')}</h3><div class="leRow">${choice('face', '', bi('D’origine', 'Original'))}
          ${Array.from({ length: 5 }, (_, k) => choice('face', k + 1, bi('Visage ', 'Face ') + (k + 1))).join('')}</div></section>
        <section class="leWide"><h3>${bi('Coiffure', 'Hairstyle')}</h3><div class="leRow">${choice('hair', '', bi('D’origine', 'Original') + ' · ' + bi(...cutNames[o.hair]))}
          ${CUTS.map(c => choice('hair', c, bi(...cutNames[c]))).join('')}</div></section>
        <section><h3>${bi('Couleur des cheveux', 'Hair colour')}</h3><div class="leRow">${swatch('dye', '', o.dye, bi('D’origine', 'Original'))}
          ${dyes.map(([c, fr, en]) => swatch('dye', c, c, bi(fr, en))).join('')}</div></section>
        <section><h3>${bi('Accessoire', 'Accessory')}</h3><div class="leRow">
          ${([['', bi('Aucun', 'None')], ['headband', bi('Bandeau', 'Headband')], ['wristbands', bi('Poignets', 'Wristbands')], ['both', bi('Bandeau et poignets', 'Headband and wristbands')]] as const)
            .map(([v, l]) => choice('accessory', v, l)).join('')}</div>
          <div class="leRow">${bands.map(([c, fr, en]) => swatch('band', c, c, bi(fr, en))).join('')}</div></section>
      </div></div>
      <p class="leNote">${bi('Les changements valent pour tous les matchs de cette nation.', 'Changes apply to every match of this nation.')} ${p.name} · N° ${p.number}</p>
      <div class="leButtons"><button data-act="reset">${bi('Apparence d’origine', 'Original look')}</button><button data-act="close" class="leSave">${bi('Terminé', 'Done')}</button></div>`
    this.root.querySelector<HTMLButtonElement>(focus)?.focus({ preventScroll: true })
  }
}
