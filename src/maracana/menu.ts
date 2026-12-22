// Menu de la Coupe du Monde de Maracana : écusson et cinq entrées (Jouer, Équipes,
// Calendrier, Classements, Règles), plus le palmarès et le niveau en haut à droite.
import { bi, english, onLanguageChange } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { moveFocus } from '../cup/desk.ts'
import { NATIONS, FORMAT, confederationName, nationName, type Confederation, type Nation } from './nations.ts'
import { rules } from './rules.ts'
import { flagUrl } from './flagArt.ts'
import { groupLetter, nationById } from './draw.ts'
import { loadCup, roundName, standings, type Fixture, type WorldCup } from './competition.ts'
import { loadRecords, topScorers } from './records.ts'
import { HALVES, loadPrefs, savePrefs, type MaracanaPrefs } from './store.ts'
import { LookEditor } from './lookEditor.ts'
import { squadOf } from './squads.ts'
import { strength, qualifiers as qualified } from './competition.ts'
import { roleLabel } from '../squads.ts'
import { flagShield } from './flagArt.ts'
import './menu.css'

const crest = new URL('./crest.webp', import.meta.url).href
const arena = new URL('./arena.webp', import.meta.url).href
const world = new URL('./world.webp', import.meta.url).href
const logo = new URL('../logo.webp', import.meta.url).href

type Page = 'home' | 'teams' | 'calendar' | 'standings' | 'rules' | 'records' | 'level'
type Level = 0 | 1 | 2

interface Hooks {
  /** Lance un match de la Coupe du Monde de Maracana au niveau choisi. */
  play(level: Level): void
  /** Vide les commandes en attente à l'ouverture et à la fermeture. */
  reset(): void
}

const icon = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
  teams: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="8" r="3.2"/><circle cx="16.5" cy="8.6" r="2.7"/><path d="M1.8 19.5c.4-4.2 3-6.4 6.2-6.4s5.8 2.2 6.2 6.4z"/><path d="M15.2 19.5c-.2-2.3-.9-4-2-5.2 1-.8 2.1-1.2 3.3-1.2 2.8 0 4.9 1.9 5.3 6.4z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7 14h2M11 14h2M15 14h2M7 17.5h2M11 17.5h2" stroke-linecap="round"/></svg>',
  standings: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10v2h3.5v2.5c0 2.8-2 5-4.7 5.4A5.6 5.6 0 0 1 13 15.6V18h3.5v3h-9v-3H11v-2.4a5.6 5.6 0 0 1-2.8-2.7C5.5 12.5 3.5 10.3 3.5 7.5V5H7zM5.5 7v.5c0 1.6 1 3 2.4 3.5A9 9 0 0 1 7 7zm13 0H17a9 9 0 0 1-.9 4c1.4-.6 2.4-1.9 2.4-3.5z"/></svg>',
  rules: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L1.4 13.7v-3.4L4 9.8l.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8zM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
}

const levelName = (l: Level) => [bi('Débutant', 'Beginner'), bi('Confirmé', 'Skilled'), bi('Expert', 'Expert')][l]
const swatch = (nation: Nation) => `<img class="mSwatch" src="${flagUrl(nation.flag)}" alt="" loading="lazy">`

export class MaracanaMenu {
  private root = document.createElement('dialog')
  private page: Page = 'home'
  /** Nation ouverte dans l'écran des équipes (identifiant), ou null pour la grille. */
  private nation: string | null = null
  private looks = new LookEditor()
  private level: Level = 1
  private opener = 'play'
  private hooks: Hooks

  constructor(hooks: Hooks) {
    this.hooks = hooks
    const root = this.root
    root.id = 'maracanaMenu'
    root.setAttribute('aria-label', bi('Coupe du Monde de Maracana', 'Maracana World Cup'))
    document.body.appendChild(root)
    root.addEventListener('cancel', e => { e.preventDefault(); this.back() })
    root.addEventListener('click', e => {
      const btn = (e.target as Element).closest('button')
      if (btn) this.action(btn)
    })
    onLanguageChange(() => { if (root.open) this.render() })
  }

  get active() { return this.root.open }

  open(level: number) {
    this.level = loadPrefs().level ?? (Math.max(0, Math.min(2, level)) as Level)
    this.page = 'home'
    this.opener = 'play'
    this.hooks.reset()
    this.root.showModal()
    this.render()
  }

  close() {
    if (this.root.open) this.root.close()
    this.root.replaceChildren()
    this.hooks.reset()
  }

  private back() {
    if (this.page === 'teams' && this.nation) { this.nation = null; return this.render() }
    if (this.page === 'home') return this.close()
    this.page = 'home'
    this.render()
  }

  read(input: ControlsState) {
    if (this.looks.active) return
    if (input.back || input.pause) this.back()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX, input.navY)
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
  }

  key(e: KeyboardEvent) {
    if (this.looks.active) return
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      moveFocus(this.root, Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'), Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'))
    }
  }

  private action(btn: HTMLButtonElement) {
    const { act, level, nation } = btn.dataset
    if (nation != null) {
      this.nation = nation || null
      this.render()
      const target = this.nation ? '[data-nation=""]' : `[data-nation="${nation}"]`
      this.root.querySelector<HTMLButtonElement>(target)?.focus({ preventScroll: true })
      return
    }
    const setting = btn.dataset.setting as keyof MaracanaPrefs | undefined
    if (level != null || setting) {
      // Paramètres des matchs : chaque choix est gardé et la page reste ouverte.
      if (level != null) { this.level = Number(level) as Level; savePrefs({ level: this.level }) }
      else savePrefs({ [setting!]: setting === 'half' ? Number(btn.dataset.value) : btn.dataset.value })
      this.render()
      this.root.querySelector<HTMLButtonElement>(level != null ? `[data-level="${level}"]` : `[data-setting="${setting}"][data-value="${btn.dataset.value}"]`)?.focus({ preventScroll: true })
      return
    }
    if (act === 'looks') return this.looks.open(loadPrefs().nation, () => this.root.querySelector<HTMLButtonElement>('[data-act="looks"]')?.focus())
    if (act === 'play') {
      this.close()
      this.hooks.play(this.level)
    } else if (act === 'close') this.close()
    else if (act === 'back') this.back()
    else if (act === 'teams' || act === 'calendar' || act === 'standings' || act === 'rules' || act === 'records' || act === 'level') {
      this.opener = act
      this.page = act
      this.render()
    }
  }

  private render() {
    this.root.innerHTML = `<div class="mWorld" style="--world:url('${world}')"></div>
      <div class="mWrap">
        <div class="mTop">
          ${this.page === 'home'
            ? `<button class="mRound" data-act="close" aria-label="${bi('Retour à l’accueil', 'Back to home')}">${icon.back}</button>`
            : `<button class="mRound" data-act="back" aria-label="${bi('Retour au menu', 'Back to menu')}">${icon.back}</button>`}
          <img class="mLogo" src="${logo}" alt="Petit Poto">
          <span class="mSpacer"></span>
          <button class="mRound" data-act="records" aria-label="${bi('Palmarès', 'Roll of honour')}">${icon.standings}</button>
          <button class="mRound" data-act="level" aria-label="${bi('Paramètres', 'Settings')}">${icon.rules}</button>
        </div>
        ${this.page === 'home' ? this.home() : `<section class="mPanel">${this.panel()}</section>`}
      </div>`
    const target = this.root.querySelector<HTMLButtonElement>(`[data-act="${this.page === 'home' ? this.opener : 'back'}"]`)
      ?? this.root.querySelector<HTMLButtonElement>('[data-act="play"],[data-act="back"]')
    target?.focus()
  }

  private home() {
    const entry = (act: string, cls: string, svg: string, title: string, sub: string) =>
      `<button class="mEntry ${cls}" data-act="${act}"><span class="mIcon">${svg}</span><span><b>${title}</b><small>${sub}</small></span></button>`
    return `<div class="mHome">
        <div class="mTitle">
          <img class="mCrest" src="${crest}" alt="${bi('Coupe du Monde de Maracana', 'Maracana World Cup')}">
          <p class="mRibbon">${bi('La compétition mondiale du Maracana', 'The world Maracana competition')}</p>
        </div>
        <nav class="mEntries" aria-label="${bi('Menu de la Coupe du Monde', 'World Cup menu')}">
          ${entry('play', 'play', icon.play, bi('Jouer', 'Play'), bi('Choisis ta nation', 'Choose your nation'))}
          ${entry('teams', 'teams', icon.teams, bi('Équipes', 'Teams'), bi('24 nations', '24 nations'))}
          ${entry('calendar', 'calendar', icon.calendar, bi('Calendrier', 'Fixtures'), bi('Matchs et résultats', 'Matches and results'))}
          ${entry('standings', 'standings', icon.standings, bi('Classements', 'Standings'), bi('Poules et phase finale', 'Groups and knockout'))}
          ${entry('rules', 'rules', icon.rules, bi('Règles', 'Rules'), bi('Règlement du Maracana', 'Maracana laws'))}
        </nav>
      </div>`
  }

  /** Grille animée des 24 nations, par confédération : un clic ouvre la fiche de l'équipe. */
  private nationGrid() {
    const groups: Confederation[] = ['africa', 'europe', 'south', 'north', 'asia']
    const r = loadRecords()
    let k = 0
    return `<h2>${bi('Les 24 nations', 'The 24 nations')}</h2><p class="mLead">${bi('Touche une équipe pour voir sa composition, son palmarès et ses meilleurs joueurs.', 'Tap a team to see its line-up, honours and best players.')}</p>` +
      groups.map(c => `<h3>${confederationName(c)}</h3><div class="mNationGrid">${NATIONS.filter(x => x.confederation === c).map(x => {
        const titles = r.champions[x.id] ?? 0
        return `<button class="mNationCard" data-nation="${x.id}" style="--i:${k++}"><span class="mFlagWave"><img src="${flagUrl(x.flag)}" alt=""></span>
          <b>${nationName(x)}</b><small>${x.pot === 1 ? bi('Tête de série', 'Seed') : bi('Chapeau ', 'Pot ') + x.pot}${titles ? ' · ' + '★'.repeat(Math.min(titles, 5)) : ''}</small></button>`
      }).join('')}</div>`).join('')
  }

  /** Fiche d'une nation : force, composition, palmarès, meilleurs joueurs et parcours dans la coupe en cours. */
  private nationCard(id: string) {
    const n = NATIONS.find(x => x.id === id)!
    const team = squadOf(n), r = loadRecords(), cup = loadCup()
    const force = Math.max(1, Math.min(5, Math.round((strength(id) - 64) / 5)))
    const scorers = topScorers(r, id)
    const best = scorers.length ? scorers.map(([name, goals]) => `<li><b>${goals}</b><span>${name}</span><small>${goals > 1 ? bi('buts', 'goals') : bi('but', 'goal')}</small></li>`).join('') :
      [team.players[1], team.players[0]].map((p, i) => `<li><b>${p.number}</b><span>${p.name}</span><small>${i ? bi('Buteur', 'Striker') : bi('Meneur de jeu', 'Playmaker')}</small></li>`).join('')
    let journey = ''
    if (cup) {
      const g = cup.groups.findIndex(group => group.includes(id))
      const row = standings(cup, g).findIndex(x => x.id === id) + 1
      const ko = cup.rounds.map(round => round.some(f => f.a === id || f.b === id)).lastIndexOf(true)
      journey = `<p class="mNote">${bi('Coupe en cours', 'Current cup')} · ${bi('Poule', 'Group')} ${groupLetter(g)}, ${row}${row === 1 ? bi('er', 'st') : bi('e', row === 2 ? 'nd' : row === 3 ? 'rd' : 'th')}${
        ko >= 0 ? ' · ' + roundName(ko, !english) : cup.stage !== 'groups' && !qualified(cup).seeds.includes(id) ? ' · ' + bi('éliminée en poule', 'out in the groups') : ''}${cup.champion === id ? ' · ' + bi('championne du monde', 'world champion') : ''}</p>`
    }
    const titles = r.champions[id] ?? 0, finals = r.finalists[id] ?? 0
    return `<div class="mNationHead">${flagShield(n.flag, 'fiche-' + id, '0 0 32 34')}<div><h2>${nationName(n)}</h2>
        <p class="mLead">${confederationName(n.confederation)} · ${n.pot === 1 ? bi('Tête de série', 'Seed') : bi('Chapeau ', 'Pot ') + n.pot} · <span class="mForce" aria-label="${bi('Force', 'Strength')} ${force}/5">${'★'.repeat(force)}<i>${'★'.repeat(5 - force)}</i></span></p></div>
        <button class="mClose" data-nation="">${bi('Toutes les nations', 'All nations')}</button></div>${journey}
      <div class="mNationBody">
        <section><h3>${bi('Composition', 'Line-up')}</h3><ol class="mSquad">${team.players.map((p, i) => `<li${i > 5 ? ' class="sub"' : ''}><b>${p.number}</b><span>${p.name}</span><small>${i > 5 ? bi('Remplaçant', 'Substitute') : roleLabel(p.role as Parameters<typeof roleLabel>[0])}</small></li>`).join('')}</ol></section>
        <section><h3>${bi('Palmarès', 'Honours')}</h3><div class="mStats"><div><strong>${titles}</strong><small>${bi('Titres', 'Titles')}</small></div><div><strong>${finals}</strong><small>${bi('Finales', 'Finals')}</small></div></div>
          <h3>${scorers.length ? bi('Meilleurs buteurs', 'Top scorers') : bi('Joueurs clés', 'Key players')}</h3><ol class="mSquad mBest">${best}</ol></section>
      </div>`
  }

  /** Matchs de la nation du joueur : trois journées puis la phase finale. */
  private fixtures(cup: WorldCup) {
    const me = (f: Fixture) => f.a === cup.nation || f.b === cup.nation
    const line = (label: string, f: Fixture) => {
      const a = nationById(f.a)!, b = nationById(f.b)!
      const score = f.score ? `${f.score[0]} – ${f.score[1]}${f.pens ? ` (${f.pens[0]}–${f.pens[1]})` : ''}` : bi('À jouer', 'To play')
      return `<li><b>${label}</b><span>${swatch(a)}${nationName(a)} · ${score} · ${nationName(b)}${swatch(b)}</span></li>`
    }
    const g = cup.groups.findIndex(group => group.includes(cup.nation))
    const days = cup.fixtures[g].filter(me).map((f, d) => line(bi(`Journée ${d + 1}`, `Matchday ${d + 1}`), f))
    const finals = cup.rounds.flatMap((round, r) => round.filter(me).map(f => line(roundName(r, !english), f)))
    return `<ol class="mStages">${[...days, ...finals].join('')}</ol>`
  }

  private panel() {
    const head = (title: string, sub: string) => `<h2>${title}</h2><p class="mLead">${sub}</p>`
    if (this.page === 'teams') return this.nation ? this.nationCard(this.nation) : this.nationGrid()
    const cup = loadCup()
    if (this.page === 'calendar' && cup) return head(bi('Calendrier', 'Fixtures'), bi('Les matchs de ta nation et leurs résultats.', 'Your nation’s matches and results.')) + this.fixtures(cup)
    if (this.page === 'standings' && cup) return head(bi('Classements', 'Standings'), bi('Les six poules, mises à jour après chaque journée.', 'The six groups, updated after every matchday.')) +
      `<div class="mPots">${cup.groups.map((_, g) => `<div><h3>${bi('Poule', 'Group')} ${groupLetter(g)}</h3><ol class="mTable">${standings(cup, g).map(r =>
        `<li${r.id === cup.nation ? ' class="me"' : ''}>${swatch(nationById(r.id)!)}<span>${nationName(nationById(r.id)!)}</span><b>${r.points}</b></li>`).join('')}</ol></div>`).join('')}</div>`
    if (this.page === 'calendar') {
      const stages = [
        [bi('Phase de poules', 'Group stage'), bi(`${FORMAT.groups} poules de ${FORMAT.perGroup} · 3 journées · ${FORMAT.groupMatches} matchs`, `${FORMAT.groups} groups of ${FORMAT.perGroup} · 3 matchdays · ${FORMAT.groupMatches} matches`)],
        [bi('Huitièmes de finale', 'Round of 16'), bi('8 matchs · les deux premiers et les 4 meilleurs troisièmes', '8 matches · top two and the 4 best third-placed teams')],
        [bi('Quarts de finale', 'Quarter-finals'), bi('4 matchs', '4 matches')],
        [bi('Demi-finales', 'Semi-finals'), bi('2 matchs', '2 matches')],
        [bi('Finale', 'Final'), bi('1 match', '1 match')],
      ]
      return head(bi('Calendrier', 'Fixtures'), bi('Le calendrier sera tiré au sort au lancement de la compétition. 51 matchs au total.', 'Fixtures are drawn when the competition starts. 51 matches in all.')) +
        `<ol class="mStages">${stages.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`
    }
    if (this.page === 'standings') {
      return head(bi('Classements', 'Standings'), bi('Les classements s’afficheront après la première journée. Voici les quatre chapeaux du tirage.', 'Standings appear after the first matchday. Here are the four draw pots.')) +
        `<div class="mPots">${([1, 2, 3, 4] as const).map(p => `<div><h3>${bi('Chapeau', 'Pot')} ${p}</h3><ul class="mNations">${NATIONS.filter(x => x.pot === p)
          .map(x => `<li>${swatch(x)}${nationName(x)}</li>`).join('')}</ul></div>`).join('')}</div>` +
        `<p class="mNote">${bi('Victoire 3 points, nul 1, défaite 0. Départage : différence de buts, buts marqués, confrontation directe.', 'Win 3 points, draw 1, loss 0. Tie-breakers: goal difference, goals scored, head-to-head.')}</p>`
    }
    if (this.page === 'rules') {
      return head(bi('Règlement du Maracana', 'Maracana laws'), bi('Six contre six, sans gardien, sur un terrain proche de celui du handball.', 'Six against six, no goalkeeper, on a pitch close to a handball court.')) +
        `<img class="mArena" src="${arena}" alt="${bi('Terrain de Maracana avec les zones de 6 m et de 9 m', 'Maracana pitch with the 6 m and 9 m zones')}">` +
        `<div class="mRules">${rules().map(r => `<div><h3>${r.title}</h3><ul>${r.lines.map(l => `<li>${l}</li>`).join('')}</ul></div>`).join('')}</div>`
    }
    if (this.page === 'records') {
      const r = loadRecords()
      const won = NATIONS.filter(n => r.titles[n.id]).sort((a, b) => r.titles[b.id] - r.titles[a.id])
      const total = won.reduce((sum, n) => sum + r.titles[n.id], 0)
      const stats = `<div class="mStats"><div><strong>${total}</strong><small>${bi('Titres', 'Titles')}</small></div>
        <div><strong>${r.finals}</strong><small>${bi('Finales', 'Finals')}</small></div>
        <div><strong>${r.played}</strong><small>${bi('Coupes jouées', 'Cups played')}</small></div></div>`
      return head(bi('Palmarès', 'Roll of honour'), won.length ? bi('Tes nations championnes du monde.', 'Your world champion nations.') :
        bi('Aucun titre pour l’instant. Ton premier titre de champion du monde s’inscrira ici.', 'No title yet. Your first world title will be listed here.')) + stats +
        (won.length ? `<ul class="mNations">${won.map(n => `<li>${swatch(n)}${nationName(n)}<em>${'★'.repeat(Math.min(5, r.titles[n.id]))}${r.titles[n.id] > 5 ? ' ×' + r.titles[n.id] : ''}</em></li>`).join('')}</ul>` : '')
    }
    const prefs = loadPrefs()
    const group = (title: string, key: keyof MaracanaPrefs, options: [string | number, string][]) =>
      `<h3>${title}</h3><div class="mLevels" role="group" aria-label="${title}">${options.map(([value, label]) =>
        `<button data-setting="${key}" data-value="${value}" aria-pressed="${prefs[key] === value}">${label}</button>`).join('')}</div>`
    return head(bi('Paramètres', 'Settings'), bi('Pour tous les matchs de la Coupe du Monde de Maracana.', 'For every Maracana World Cup match.')) +
      `<h3>${bi('Niveau', 'Level')}</h3><div class="mLevels">${([0, 1, 2] as const).map(l => `<button data-level="${l}" aria-pressed="${l === this.level}">${levelName(l)}</button>`).join('')}</div>` +
      group(bi('Durée des mi-temps', 'Half length'), 'half', HALVES.map(m => [m, m === 10 ? bi('10 min (officiel)', '10 min (official)') : `${m} min`])) +
      group(bi('Moment de la journée', 'Time of day'), 'light', [['day', bi('Jour', 'Day')], ['afternoon', bi('Après-midi', 'Afternoon')], ['dusk', bi('Soir', 'Evening')]]) +
      group(bi('Météo', 'Weather'), 'weather', [['auto', bi('Selon la saison', 'By season')], ['dry', bi('Temps sec', 'Dry')], ['rain', bi('Pluie', 'Rain')]]) +
      group(bi('Saison', 'Season'), 'season', [['dry', bi('Saison sèche', 'Dry season')], ['wet', bi('Saison des pluies', 'Rainy season')]]) +
      `<h3>${bi('Joueurs', 'Players')}</h3><div class="mLevels"><button data-act="looks">${bi('Apparence des joueurs de ta nation', 'Your nation’s player looks')}</button></div>` +
      `<p class="mNote">${bi('La finale se joue en salle : la météo n’y entre pas.', 'The final is played indoors: weather stays outside.')} ${bi('Mi-temps de', 'Halves of')} ${prefs.half} min · ${bi('match de', 'match of')} ${prefs.half * 2} min.</p>`
  }
}
