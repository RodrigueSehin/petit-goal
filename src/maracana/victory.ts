// Cérémonie de victoire de la Coupe du Monde de Maracana : le trophée monte dans un halo,
// puis feux d'artifice et confettis (ceux de la Coupe TCHIN-TCHIN), nation, score de la finale
// et les six joueurs. Une photo souvenir reprend la scène.
import { bi } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { decorate } from '../cup/victory.ts'
import { moveFocus } from '../cup/desk.ts'
import { nationName } from './nations.ts'
import { nationById } from './draw.ts'
import { squadOf } from './squads.ts'
import { flagUrl } from './flagArt.ts'
import type { WorldCup } from './competition.ts'
import { measure } from '../audience.ts'
import './victory.css'
import { mountTrophy } from '../ui/trophyStage.ts'

const trophy = new URL('./trophy.webp', import.meta.url).href
const world = new URL('./world.webp', import.meta.url).href
/** Instant où le trophée est soulevé (s). */
const LIFT = 1.6
const READY = 3.2

export class WorldVictory {
  private root = document.createElement('dialog')
  private exit: () => void
  private elapsed = 0
  private lifted = false
  private cup!: WorldCup
  private confetti!: HTMLCanvasElement

  constructor(exit: () => void) {
    this.exit = exit
    this.root.id = 'worldWin'
    document.body.append(this.root)
    this.root.oncancel = e => { e.preventDefault(); this.continue() }
  }

  get active() { return this.root.open }

  start(cup: WorldCup) {
    this.cup = cup
    this.elapsed = 0
    this.lifted = false
    const nation = nationById(cup.nation)!
    const team = squadOf(nation)
    const final = cup.rounds.at(-1)![0]
    const d = this.root
    d.className = ''
    d.innerHTML = `<canvas aria-hidden="true"></canvas>
      <div class="wwGlow" aria-hidden="true"></div>
      <div class="wwTrophy"><img src="${trophy}" alt=""></div>
      <div class="wwText">
        <h2>${bi('Champions du monde !', 'World champions!')}</h2>
        <p class="wwNation"><img src="${flagUrl(nation.flag)}" alt=""><strong>${nationName(nation)}</strong></p>
        <p class="wwFinal">${bi('Finale', 'Final')} · ${this.score(final)}</p>
        <ol class="wwSquad">${team.players.map(p => `<li><b>${p.number}</b>${p.name}</li>`).join('')}</ol>
        <div class="wwActions">
          <button id="wwPhoto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg>${bi('Photo souvenir', 'Save photo')}</button>
          <button id="wwContinue">${bi('Passer', 'Skip')}</button>
        </div>
      </div>`
    this.confetti = d.querySelector('canvas')!
    mountTrophy(d.querySelector<HTMLElement>('.wwTrophy'), 'maracana')
    d.querySelector<HTMLButtonElement>('#wwPhoto')!.onclick = () => this.download()
    d.querySelector<HTMLButtonElement>('#wwContinue')!.onclick = () => this.continue()
    d.setAttribute('aria-label', bi('Remise du trophée de la Coupe du Monde de Maracana', 'Maracana World Cup trophy ceremony'))
    d.showModal()
    d.querySelector<HTMLButtonElement>('#wwContinue')!.focus({ preventScroll: true })
  }

  /** Score de la finale vu de la nation du joueur, avec les tirs au but éventuels. */
  private score(f: WorldCup['rounds'][number][number]) {
    const mine = f.a === this.cup.nation
    const other = nationName(nationById(mine ? f.b : f.a)!)
    const s = f.score!, p = f.pens
    const side = (v: [number, number]) => mine ? `${v[0]} – ${v[1]}` : `${v[1]} – ${v[0]}`
    return `${side(s)}${p ? ` (${side(p)} ${bi('t.a.b.', 'pens')})` : ''} ${bi('contre', 'against')} ${other}`
  }

  private continue() {
    if (this.elapsed < READY) { this.elapsed = READY; return }
    this.root.close()
    this.root.replaceChildren()
    this.exit()
  }

  key(e: KeyboardEvent) {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      moveFocus(this.root, /Left|Up/.test(e.key) ? -1 : 1, 0)
    }
    if (e.key === 'Escape') e.preventDefault()
  }

  frame(input: ControlsState, dt: number, reduced: boolean, cheer: () => void) {
    if (input.back || input.pause) this.continue()
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX || input.navY, 0)
    if (!this.active) return
    const quiet = reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
    this.elapsed = Math.max(quiet ? READY : 0, this.elapsed + dt)
    const t = this.elapsed
    this.root.classList.toggle('quiet', quiet)
    if (t >= LIFT && !this.lifted) {
      this.lifted = true
      this.root.classList.add('lifted')
      cheer()
    }
    if (t >= READY && !this.root.classList.contains('ready')) {
      this.root.classList.add('ready')
      this.root.querySelector('#wwContinue')!.textContent = bi('Continuer', 'Continue')
    }
    const layer = this.confetti
    if (!quiet && this.lifted) {
      if (layer.width !== innerWidth || layer.height !== innerHeight) { layer.width = innerWidth; layer.height = innerHeight }
      const ctx = layer.getContext('2d')!
      ctx.clearRect(0, 0, layer.width, layer.height)
      decorate(ctx, t - LIFT, layer.width, layer.height)
    }
  }

  /** Photo souvenir : fond de la carte du monde, trophée, nation, score et confettis. */
  private async download() {
    measure({ name: 'share' })
    const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = fail
      img.src = src
    })
    const nation = nationById(this.cup.nation)!
    const [bg, cup, flag] = await Promise.all([load(world), load(trophy), load(flagUrl(nation.flag))])
    const w = 1600, h = 900
    const photo = document.createElement('canvas')
    photo.width = w; photo.height = h
    const ctx = photo.getContext('2d')!
    ctx.drawImage(bg, 0, 0, w, h)
    const glow = ctx.createRadialGradient(w / 2, h * .45, 20, w / 2, h * .45, h * .55)
    glow.addColorStop(0, '#fff3b0cc'); glow.addColorStop(1, '#fff3b000')
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h)
    const th = h * .66, tw = th * cup.width / cup.height
    ctx.drawImage(cup, (w - tw) / 2, h * .12, tw, th)
    decorate(ctx, 1.2, w, h)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.shadowColor = '#031922'; ctx.shadowBlur = 8
    ctx.fillStyle = '#ffde58'; ctx.font = '72px "Permanent Marker"'
    ctx.fillText(bi('Champions du monde !', 'World champions!'), w / 2, h * .07, w * .94)
    const name = nationName(nation).toUpperCase()
    ctx.font = '54px Anton'
    const fw = 72, gap = 18, tx = ctx.measureText(name).width
    const x0 = w / 2 - (fw + gap + tx) / 2
    ctx.drawImage(flag, x0, h * .86 - fw * .375, fw, fw * .75)
    ctx.fillStyle = '#fff8dc'; ctx.textAlign = 'left'
    ctx.fillText(name, x0 + fw + gap, h * .86, w * .8)
    ctx.textAlign = 'center'; ctx.fillStyle = '#7bf4d8'; ctx.font = 'bold 30px "Barlow Condensed"'
    ctx.fillText('PETIT POTO   ★   ' + bi('COUPE DU MONDE DE MARACANA', 'MARACANA WORLD CUP') + '   ·   ' +
      bi('FINALE ', 'FINAL ') + this.score(this.cup.rounds.at(-1)![0]).toUpperCase(), w / 2, h * .95, w * .96)
    const link = document.createElement('a')
    link.download = 'Petit-Poto-Maracana-' + nation.id.toUpperCase() + '-Champions.png'
    link.href = photo.toDataURL('image/png')
    link.click()
  }
}
