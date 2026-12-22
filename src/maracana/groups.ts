// Tableau de bord de la Coupe du Monde de Maracana, après le choix de la nation : tirage par
// chapeaux, choix du maillot et composition des équipes, puis classements des poules, tableau de
// la phase finale et bilan. Même habillage que la Coupe TCHIN-TCHIN (src/cup/desk.css).
import { bi, english, onLanguageChange } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import type { Match } from '../match.ts'
import { moveFocus } from '../cup/desk.ts'
import { roleLabel, type Club } from '../squads.ts'
import { NATIONS, nationName, type Nation } from './nations.ts'
import { drawGroups, firstMatch, groupLetter, nationById, type Groups } from './draw.ts'
import { alternate, squadOf } from './squads.ts'
import { flagShield, flagUrl } from './flagArt.ts'
import { loadPrefs, savePrefs, type Level } from './store.ts'
import { ROUND_SIZES, loadCup, nextMatch, startersOf, venueOf, qualifiers, record, roundName, saveCup, standings, startCup, winner, type Fixture, type WorldCup } from './competition.ts'
import { addCup } from './records.ts'
import { STADIUMS, stadiumById, type StadiumId } from '../stadiums.ts'
import { LookEditor } from './lookEditor.ts'
import './groups.css'

interface Hooks {
  /** Lance un match de la nation dans le maillot choisi ; en phase finale, une égalité va aux tirs au but. */
  play(home: Club, away: Club, level: Level, knockout: boolean, starters: number[], barred: number[], stadium: StadiumId): void
  /** Retour : au choix de la nation avant le départ, au menu de la Coupe du Monde ensuite. */
  back(running: boolean): void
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

const name = (id: string) => nationName(nationById(id)!)
/** Terrain du prochain match : un terrain différent à chaque match, la finale au Palais du Maracana. */
const venue = (cup: WorldCup | null) => stadiumById(cup ? venueOf(cup, STADIUMS.map(s => s.id), 'salle') : STADIUMS[0].id)
const flag = (id: string) => `<img src="${flagUrl(nationById(id)!.flag)}" alt="" loading="lazy">`
const dayName = (d: number) => bi(`Journée ${d + 1}`, `Matchday ${d + 1}`)
const stageLabel = (knockout: boolean, round: number) => knockout ? roundName(round, !english) : dayName(round)

export class MaracanaGroups {
  private root = document.createElement('dialog')
  private hooks: Hooks
  private nation: Nation = NATIONS[0]
  private level: Level = 1
  private kit: 0 | 1 = 0
  private groups: Groups = []
  private cup: WorldCup | null = null
  /** Équipe dont la composition est affichée. */
  private shown = NATIONS[0].id
  /** Titulaires choisis avant le départ de la coupe (ensuite gardés dans la coupe). */
  private lineup = [0, 1, 2, 3, 4, 5]
  /** Joueur choisi pour un échange titulaire-remplaçant (indice dans l'effectif). */
  private swap = -1
  // Apparence des joueurs (teint, visage, coiffure, accessoire).
  private looks = new LookEditor()
  /** En phase finale, affiche les poules au lieu du tableau. */
  private showGroups = false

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
  /** Une compétition est en cours (pas encore terminée). */
  get running() { const c = loadCup(); return !!c && c.stage !== 'done' }

  /** Ouvre le tirage pour une nouvelle compétition. */
  open(nation: Nation, level: Level) {
    const prefs = loadPrefs()
    this.cup = null
    this.nation = nation
    this.level = level
    this.kit = prefs.kit
    this.groups = prefs.groups ?? drawGroups()
    savePrefs({ groups: this.groups })
    this.show()
  }

  /** Reprend la compétition sauvegardée. Renvoie faux s'il n'y en a pas. */
  resume() {
    const cup = loadCup()
    if (!cup) return false
    this.cup = cup
    this.nation = nationById(cup.nation)!
    this.level = cup.level
    this.kit = cup.kit
    this.groups = cup.groups
    this.show()
    return true
  }

  /** Enregistre le résultat du match de la nation qui vient de se terminer. Renvoie la coupe mise à jour. */
  complete(g: Match, sentOff: number[] = []) {
    const cup = loadCup()
    if (!cup || !nextMatch(cup)) return null
    record(cup, [g.score[0], g.score[1]], g.shootout ? [g.penaltyScore[0], g.penaltyScore[1]] : null, Math.random, sentOff)
    saveCup(cup)
    // Une coupe terminée (titre ou élimination) entre au palmarès.
    if (cup.stage === 'done') addCup(cup)
    return cup
  }

  private show() {
    this.shown = this.nation.id
    this.showGroups = false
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
    this.hooks.back(!!this.cup)
  }

  read(input: ControlsState) {
    if (this.looks.active) return
    if (input.back || input.pause) this.leave()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX, input.navY)
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
  }

  key(e: KeyboardEvent) {
    if (this.looks.active) return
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
    const { act, kit, team, player } = btn.dataset
    if (player != null) return this.pickPlayer(Number(player))
    if (act === 'looks') return this.looks.open(this.nation.id, () => this.render('[data-act="looks"]'))
    if (act === 'back') return this.leave()
    if (kit != null) {
      this.kit = Number(kit) as 0 | 1
      savePrefs({ kit: this.kit })
      if (this.cup) { this.cup.kit = this.kit; saveCup(this.cup) }
      return this.render(`[data-kit="${kit}"]`)
    }
    if (team != null) {
      this.shown = team
      return this.render(`[data-team="${team}"]`)
    }
    if (act === 'redraw' && !this.cup) {
      this.groups = drawGroups()
      savePrefs({ groups: this.groups })
      return this.render('[data-act="redraw"]')
    }
    if (act === 'view') {
      this.showGroups = !this.showGroups
      return this.render('[data-act="view"]')
    }
    if (act === 'new') {
      saveCup(null)
      savePrefs({ groups: null })
      this.cup = null
      this.close()
      return this.hooks.back(false)
    }
    if (act === 'play') {
      if (!this.cup) {
        this.cup = startCup(this.nation.id, this.level, this.kit, this.groups)
        this.cup.lineup = this.lineup.slice()
        saveCup(this.cup)
      }
      const next = nextMatch(this.cup)
      if (!next) return
      const { fixture, knockout } = next
      const away = squadOf(nationById(fixture.a === this.nation.id ? fixture.b : fixture.a)!)
      const home = this.home(), level = this.level
      this.close()
      const starters = startersOf(this.cup, home.players.length)
      this.hooks.play(home, away, level, knockout, starters, Object.keys(this.cup.suspended ?? {}).map(Number), venue(this.cup).id)
    }
  }

  private render(focus = '') {
    const root = this.root
    const cup = this.cup
    root.setAttribute('aria-label', bi('Coupe du Monde de Maracana', 'Maracana World Cup'))
    const knockout = !!cup && cup.stage !== 'groups' && !this.showGroups
    const title = !cup ? bi('Les poules', 'The groups') : cup.stage === 'groups' ? dayName(Math.min(cup.day, 2)) :
      cup.stage === 'done' ? bi('Bilan', 'Review') : roundName(cup.rounds.length - 1, !english)
    const lead = !cup ? bi('Les deux premiers de chaque poule et les quatre meilleurs troisièmes vont en huitièmes.', 'The top two in each group and the four best third-placed teams reach the round of 16.') :
      cup.stage === 'groups' ? bi('Victoire 3 points, nul 1 · les deux premiers et les 4 meilleurs troisièmes passent.', 'Win 3 points, draw 1 · top two and the 4 best thirds go through.') :
      bi('Élimination directe · tirs au but en cas d’égalité.', 'Knockout · penalties if level.')
    const top = !cup ? `<button data-act="redraw">${dice} ${bi('Nouveau tirage', 'Redraw')}</button>` :
      cup.stage !== 'groups' ? `<button data-act="view">${this.showGroups ? bi('Phase finale', 'Knockout') : bi('Poules', 'Groups')}</button>` : ''
    root.innerHTML = `<div class="cupWorld" aria-hidden="true"><div class="cupGlow"></div><div class="cupHills"></div></div>
      <div class="cupWrap">
       <nav><button data-act="back">${back} ${cup ? bi('Menu', 'Menu') : bi('Retour', 'Back')}</button><div>${top}</div></nav>
       <div class="mgBody">
        <div class="mgDraw">
          <h2>${title} <em>${bi('Maracana', 'Maracana')}</em></h2>
          <p class="cupLead">${lead}</p>
          ${knockout ? this.bracket(cup!) : `<div class="mgGroups${cup ? ' scored' : ''}">${this.tables()}</div>`}
        </div>
        <aside class="mgSide">${this.side()}</aside>
       </div>
       <div class="cupFoot">${cup ? bi('Sauvegarde après chaque match', 'Saved after each match') : bi('6 contre 6 sans gardien · 51 matchs', '6 v 6, no keepers · 51 matches')}</div>
      </div>`
    root.scrollTop = 0
    ;((focus ? root.querySelector<HTMLButtonElement>(focus) : null) ?? root.querySelector<HTMLButtonElement>('.cupGo'))?.focus({ preventScroll: true })
  }

  private teamButton(id: string, extra = '') {
    const mine = id === this.nation.id
    // Dans un classement, la ligne en or suffit à repérer la nation du joueur.
    return `<button data-team="${id}" aria-pressed="${id === this.shown}"${mine ? ' class="me"' : ''}>${flag(id)}<span${extra ? ` title="${name(id)}"` : ''}>${extra ? id.toUpperCase() : name(id)}</span>${extra}${mine && !extra ? `<em>${bi('Toi', 'You')}</em>` : ''}</button>`
  }

  /** Les six poules : simple liste avant le départ, classement ensuite. */
  private tables() {
    const cup = this.cup
    const mineGroup = this.groups.findIndex(g => g.includes(this.nation.id))
    const through = cup && cup.stage !== 'groups' ? new Set(qualifiers(cup).seeds) : null
    return this.groups.map((ids, g) => {
      const rows = cup ? standings(cup, g) : ids.map(id => ({ id, played: 0, points: 0, gf: 0, ga: 0 }))
      const head = cup ? `<div class="mgHead"><span></span><span></span><span>${bi('J', 'P')}</span><span>+/-</span><span>Pts</span></div>` : ''
      return `<section class="mgGroup${g === mineGroup ? ' mine' : ''}">
        <h3>${bi('Poule', 'Group')} ${groupLetter(g)}</h3>${head}
        <ol>${rows.map(r => `<li${through?.has(r.id) ? ' class="through"' : ''}>${this.teamButton(r.id, cup ?
          `<i>${r.played}</i><i>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</i><b>${r.points}</b>` : '')}</li>`).join('')}</ol></section>`
    }).join('')
  }

  /**
   * Tableau de la phase finale, disposé comme celui de la Coupe TCHIN-TCHIN (styles .cupTree de
   * src/cup/desk.css) : quatre tours reliés, les matchs à venir vides, le prochain match en or.
   */
  private bracket(cup: WorldCup) {
    const mine = this.nation.id, next = nextMatch(cup)?.fixture
    const side = (f: Fixture | null, id: string | null, i: 0 | 1) => {
      if (!f || !id) return '<div class="cupSide"><i></i><span>—</span></div>'
      const won = winner(f), me = id === mine
      return `<div class="cupSide${me ? ' isMine' : ''}${won === id ? ' through' : f.score ? ' out' : ''}">
        <img class="pgBadge mgFlag" src="${flagUrl(nationById(id)!.flag)}" alt=""><span title="${name(id)}">${id.toUpperCase()}</span>
        ${me ? `<span class="cupTag">${bi('Toi', 'You')}</span>` : ''}
        ${f.pens ? `<small title="${bi('Tirs au but', 'Penalties')}">(${f.pens[i]})</small>` : ''}<b>${f.score?.[i] ?? ''}</b></div>`
    }
    const rounds = ROUND_SIZES.map((size, r) => cup.rounds[r] ?? Array.from({ length: size }, () => null))
    return `<div class="cupTree cupSixteen">${rounds.map((round, r) => `<section><h3>${roundName(r, !english)}</h3>
      <div class="cupColumn">${round.map(f => `<article class="cupGame${f && f === next ? ' isNext' : ''}">
        ${side(f, f?.a ?? null, 0)}${side(f, f?.b ?? null, 1)}</article>`).join('')}</div></section>`).join('')}</div>`
  }

  /** Titulaires en cours : ceux de la coupe, sinon ceux choisis avant le départ ; un suspendu laisse sa place. */
  private starters() {
    return startersOf(this.cup, squadOf(this.nation).players.length, this.cup?.lineup ?? this.lineup)
  }

  /** Effectif de la nation du joueur : un titulaire puis un remplaçant (ou l'inverse) échangent leur place. */
  private pickPlayer(index: number) {
    const starters = this.starters(), out = this.cup?.suspended ?? {}
    if (this.swap < 0 || this.swap === index) {
      this.swap = this.swap === index ? -1 : index
      return this.render(`[data-player="${index}"]`)
    }
    const a = this.swap, b = index
    this.swap = -1
    const ia = starters.indexOf(a), ib = starters.indexOf(b)
    // Deux titulaires ou deux remplaçants : rien à échanger. Un suspendu ne peut pas entrer.
    if ((ia < 0) === (ib < 0) || out[ia < 0 ? a : b]) return this.render(`[data-player="${b}"]`)
    if (ia >= 0) starters[ia] = b
    else starters[ib] = a
    if (this.cup) { this.cup.lineup = starters; saveCup(this.cup) } else this.lineup = starters
    this.render(`[data-player="${b}"]`)
  }

  private mySquad() {
    const squad = squadOf(this.nation), starters = this.starters(), out = this.cup?.suspended ?? {}
    const row = (i: number) => {
      const p = squad.players[i]
      return `<li><button data-player="${i}" aria-pressed="${this.swap === i}"><b>${p.number}</b><span>${p.name}</span>${out[i] ?
        `<em>${bi('Suspendu', 'Suspended')}</em>` : `<small>${roleLabel(p.role as Parameters<typeof roleLabel>[0])}</small>`}</button></li>`
    }
    const bench = squad.players.map((_, i) => i).filter(i => !starters.includes(i))
    return `<p class="mgHint">${bi('Touche un titulaire puis un remplaçant pour les échanger.', 'Tap a starter then a substitute to swap them.')}
        <button class="mgLooks" data-act="looks">${bi('Apparence', 'Looks')}</button></p>
      <ol class="mgPlayers mgPick">${starters.map(row).join('')}</ol>
      <h4>${bi('Remplaçants', 'Substitutes')}</h4><ol class="mgPlayers mgPick">${bench.map(row).join('')}</ol>`
  }

  private side() {
    const cup = this.cup
    const mine = this.nation.id
    const shown = nationById(this.shown) ?? this.nation
    const squad = squadOf(shown)
    const team = squadOf(this.nation)
    const kits = [team, alternate(team)].map((t, i) =>
      `<button data-kit="${i}" aria-pressed="${i === this.kit}">${shirt(t)}<span>${i ? bi('Maillot 2', 'Kit 2') : bi('Maillot 1', 'Kit 1')}</span></button>`).join('')
    const lineup = `<div class="mgCard"><h3>${bi('Composition', 'Line-up')}</h3>
      <div class="mgTeam">${flagShield(shown.flag, 'line-' + shown.id)}<b>${nationName(shown)}</b>${shirt(shown.id === mine ? this.home() : squad)}</div>
      ${shown.id === mine ? this.mySquad() : `<ol class="mgPlayers">${squad.players.map(p => `<li><b>${p.number}</b><span>${p.name}</span><small>${roleLabel(p.role as Parameters<typeof roleLabel>[0])}</small></li>`).join('')}</ol>`}</div>`
    const kitCard = `<div class="mgCard"><h3>${bi('Ton maillot', 'Your kit')}</h3><div class="mgKits" role="group" aria-label="${bi('Maillot', 'Kit')}">${kits}</div></div>`
    if (cup && cup.stage === 'done' || cup?.out) {
      const champion = cup.champion
      const won = champion === mine
      const fate = won ? bi('Champions du monde !', 'World champions!') : cup.stage === 'groups' || !cup.rounds.flat().some(f => f.a === mine || f.b === mine) ?
        bi('Éliminés en phase de poules', 'Out in the group stage') :
        bi('Éliminés en ', 'Out in the ') + roundName(cup.rounds.findIndex(r => r.some(f => (f.a === mine || f.b === mine) && winner(f) !== mine)), !english).toLowerCase()
      return `<div class="mgCard mgFate${won ? ' won' : ''}"><h3>${nationName(this.nation)}</h3><b>${fate}</b>
          ${champion ? `<p>${bi('Vainqueur', 'Winner')} · ${flag(champion)} ${name(champion)}</p>` : ''}</div>${lineup}
        <button class="cupGo" data-act="new"><span class="mgGo">${bi('Nouvelle coupe', 'New cup')} ${arrow}</span></button>`
    }
    const next = cup ? nextMatch(cup) : null
    const opponent = next ? (next.fixture.a === mine ? next.fixture.b : next.fixture.a) : firstMatch(this.groups, mine).opponent
    const label = next ? stageLabel(next.knockout, next.round) : bi('Journée 1', 'Matchday 1')
    return `${kitCard}${lineup}
      <button class="cupGo" data-act="play"><span class="mgGo">${cup ? bi('Jouer', 'Play') : bi('Lancer la coupe', 'Start the cup')} ${arrow}</span>
        <small>${label} · ${nationName(this.nation)} – ${name(opponent)}</small>
        ${cup ? `<small class="mgVenue">${venue(cup).name} · ${venue(cup).city}</small>` : ''}</button>`
  }
}
