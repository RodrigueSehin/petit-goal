// Profil du joueur (plan produit, phase 1) : bandeau d'accueil (avatar, niveau, défis du jour) et
// fenêtre en trois onglets : profil et avatar, progression et défis, historique des matchs.
import { bi } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { moveFocus } from '../cup/desk.ts'
import { CUTS, skinSwatch, type Look } from '../squads.ts'
import { bands, cutNames, dyes } from '../maracana/lookEditor.ts'
import { measure } from '../audience.ts'
import { avatarSvg } from './avatar.ts'
import { levelProgress, localDay } from './progress.ts'
import { QUARTIERS, challengesOf, cleanPseudo, loadCareer, saveCareer, type Career, type Quartier } from './store.ts'
import { modeName, shareCard, whatsappLink } from './resultImage.ts'
import { THEMES, buy, lockOf, unlocked, type Theme } from './unlocks.ts'
import './profile.css'

type Tab = 'profile' | 'progress' | 'history'

export class CareerDesk {
  private root = document.createElement('dialog')
  private strip = document.createElement('button')
  private tab: Tab = 'profile'
  private career: Career = loadCareer()
  private onClose: () => void = () => {}

  constructor(host: Element | null) {
    this.root.id = 'careerDesk'
    document.body.appendChild(this.root)
    this.strip.id = 'careerStrip'
    this.strip.type = 'button'
    this.strip.onclick = () => this.open(this.career.profile.pseudo ? 'progress' : 'profile')
    host?.after(this.strip)
    this.root.addEventListener('cancel', e => { e.preventDefault(); this.close() })
    this.root.addEventListener('click', e => {
      if ((e.target as Element).closest('[data-wa]')) return measure({ name: 'share' })
      const btn = (e.target as Element).closest<HTMLButtonElement>('button')
      if (btn) void this.action(btn)
    })
    this.root.addEventListener('change', e => this.edit(e.target as HTMLInputElement))
    this.refresh()
  }

  get active() { return this.root.open }
  get data() { return this.career }

  /** Relit la carrière (après un match) et met le bandeau d'accueil à jour. */
  refresh() {
    this.career = loadCareer()
    const p = this.career.profile, lv = levelProgress(this.career.xp)
    const { daily } = challengesOf(this.career, localDay())
    const done = daily.filter(c => c.done).length
    this.strip.innerHTML = `<span class="csFace">${avatarSvg(p)}</span>
      <span class="csText"><b>${p.pseudo || bi('Crée ton profil', 'Create your profile')}</b>
        <small>${bi('Niveau', 'Level')} ${lv.level} · ${this.career.coins} POTO COINS</small>
        <i class="csBar" style="--p:${Math.round(lv.ratio * 100)}%"></i></span>
      <span class="csDaily" title="${bi('Défis du jour', 'Daily challenges')}"><b>${done}/3</b><small>${bi('défis', 'challenges')}</small></span>`
    this.strip.setAttribute('aria-label', `${p.pseudo || bi('Profil', 'Profile')} · ${bi('Niveau', 'Level')} ${lv.level} · ${bi('Défis du jour', 'Daily challenges')} ${done}/3`)
  }

  open(tab: Tab = 'profile', onClose: () => void = () => {}) {
    this.career = loadCareer()
    this.tab = tab
    this.onClose = onClose
    this.root.showModal()
    this.render(`[data-tab="${tab}"]`)
  }

  close() {
    if (this.root.open) this.root.close()
    this.root.replaceChildren()
    this.refresh()
    this.onClose()
  }

  read(input: ControlsState) {
    if (document.activeElement instanceof HTMLInputElement) return
    if (input.back || input.pause) this.close()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX, input.navY)
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
  }

  key(e: KeyboardEvent) {
    if (!e.key.startsWith('Arrow') || e.target instanceof HTMLInputElement) return
    e.preventDefault()
    moveFocus(this.root, Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'), Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'))
  }

  private save() { saveCareer(this.career) }

  private edit(input: HTMLInputElement) {
    const p = this.career.profile
    if (input.name === 'pseudo') { p.pseudo = cleanPseudo(input.value); input.value = p.pseudo }
    if (input.name === 'number') { const n = Math.round(Number(input.value)); p.number = n >= 1 && n <= 99 ? n : p.number; input.value = String(p.number) }
    this.save()
    this.render(`[name="${input.name}"]`)
  }

  private async action(btn: HTMLButtonElement) {
    const { tab, act, quartier, field, value, share, theme } = btn.dataset
    if (theme) {
      // Thème de carte : acheté en POTO COINS s'il le faut, puis choisi.
      if (!unlocked(this.career, 'theme', theme) && !buy(this.career, 'theme', theme)) return
      this.career.profile.theme = theme as Theme; this.save()
      return this.render(`[data-theme="${theme}"]`)
    }
    if (act === 'close') return this.close()
    if (tab) { this.tab = tab as Tab; return this.render(`[data-tab="${tab}"]`) }
    if (quartier) { this.career.profile.quartier = quartier as Quartier; this.save(); return this.render(`[data-quartier="${quartier}"]`) }
    if (field) {
      if (value && !unlocked(this.career, field as keyof Look, Number(value) || value) && !buy(this.career, field as keyof Look, Number(value) || value)) return
      const look: Look = { ...this.career.profile.look }
      if (value === '') delete look[field as keyof Look]
      else (look as Record<string, unknown>)[field] = field === 'shade' || field === 'face' ? Number(value) : value
      this.career.profile.look = look
      this.save()
      return this.render(`[data-field="${field}"][data-value="${value}"]`)
    }
    if (share != null) {
      const match = this.career.history[Number(share)]
      if (match && await shareCard(this.career, match) !== 'cancel') measure({ name: 'share' })
    }
  }

  private render(focus = '') {
    const c = this.career, p = c.profile, lv = levelProgress(c.xp)
    const tabs = ([['profile', bi('Profil', 'Profile')], ['progress', bi('Progression', 'Progress')], ['history', bi('Historique', 'History')]] as const)
      .map(([id, label]) => `<button data-tab="${id}" aria-pressed="${this.tab === id}">${label}</button>`).join('')
    this.root.setAttribute('aria-label', bi('Ton profil', 'Your profile'))
    this.root.innerHTML = `<div class="cdHead"><span class="cdFace">${avatarSvg(p)}</span>
        <div><h2>${p.pseudo || bi('Nouveau joueur', 'New player')}</h2>
        <p>${bi('Niveau', 'Level')} ${lv.level} · ${p.quartier} · N° ${p.number} · ${c.coins} POTO COINS</p>
        <i class="csBar" style="--p:${Math.round(lv.ratio * 100)}%"></i><small>${c.xp - lv.from} / ${lv.to - lv.from} XP</small></div>
        <button class="cdClose" data-act="close" aria-label="${bi('Fermer', 'Close')}">✕</button></div>
      <nav class="cdTabs">${tabs}</nav>
      <section class="cdBody">${this.tab === 'profile' ? this.profile() : this.tab === 'progress' ? this.progress() : this.history()}</section>`
    ;(focus ? this.root.querySelector<HTMLElement>(focus) : null)?.focus({ preventScroll: true })
  }

  private profile() {
    const p = this.career.profile, look = p.look
    const pressed = (field: keyof Look, value: string | number) => (look[field] ?? '') === value
    // Élément verrouillé : niveau à atteindre (bouton inactif) ou prix en POTO COINS (achat au clic).
    const lockTag = (field: keyof Look, value: string | number) => {
      if (value === '' || unlocked(this.career, field, value)) return { tag: '', off: false }
      const lock = lockOf(field, value)!
      return lock.level ? { tag: `<span class="cdLock">🔒 ${bi('Niv.', 'Lv')} ${lock.level}</span>`, off: true }
        : { tag: `<span class="cdLock">${lock.coins} 🪙</span>`, off: this.career.coins < lock.coins! }
    }
    const chip = (field: keyof Look, value: string | number, label: string) => {
      const { tag, off } = lockTag(field, value)
      return `<button data-field="${field}" data-value="${value}" aria-pressed="${pressed(field, value)}"${off ? ' disabled' : ''}>${label}${tag}</button>`
    }
    const dot = (field: keyof Look, value: string | number, color: string, label: string) => {
      const { tag, off } = lockTag(field, value)
      return `<button class="cdDot${tag ? ' locked' : ''}" data-field="${field}" data-value="${value}" aria-pressed="${pressed(field, value)}" title="${label}" aria-label="${label}"${off ? ' disabled' : ''}><i style="background:${color}"></i>${tag}</button>`
    }
    const themes = THEMES.map(t => {
      const free = unlocked(this.career, 'theme', t.id), lock = lockOf('theme', t.id)
      const tag = free ? '' : `<span class="cdLock">${lock?.level ? `🔒 ${bi('Niv.', 'Lv')} ${lock.level}` : `${lock?.coins} 🪙`}</span>`
      const off = !free && (!!lock?.level || this.career.coins < (lock?.coins ?? 0))
      return `<button class="cdTheme" data-theme="${t.id}" aria-pressed="${p.theme === t.id}"${off ? ' disabled' : ''}><i style="background:linear-gradient(135deg,${t.colors[0]},${t.colors[1]},${t.colors[2] || '#e85d2a'})"></i>${t.label()}${tag}</button>`
    }).join('')
    return `<p class="cdCoins">${bi('Tes POTO COINS', 'Your POTO COINS')} : <b>${this.career.coins} 🪙</b> · ${bi('gagnés en jouant et avec les défis, pour débloquer des styles. Aucun achat réel.', 'earned by playing and with challenges, to unlock styles. No real purchases.')}</p>
      <div class="cdForm">
        <label>${bi('Pseudo', 'Nickname')}<input name="pseudo" maxlength="16" value="${p.pseudo}" autocomplete="off" spellcheck="false" placeholder="RODRIGUE_10"></label>
        <label>${bi('Numéro', 'Number')}<input name="number" type="number" min="1" max="99" value="${p.number}"></label>
      </div>
      <h3>${bi('Ton quartier', 'Your neighbourhood')}</h3>
      <div class="cdRow">${QUARTIERS.map(q => `<button data-quartier="${q}" aria-pressed="${p.quartier === q}">${q}</button>`).join('')}</div>
      <h3>${bi('Teint', 'Skin tone')}</h3>
      <div class="cdRow">${dot('shade', '', skinSwatch(5), bi('Par défaut', 'Default'))}${Array.from({ length: 10 }, (_, k) => dot('shade', k + 1, skinSwatch(k + 1), bi('Teint ', 'Tone ') + (k + 1))).join('')}</div>
      <h3>${bi('Coiffure', 'Hairstyle')}</h3>
      <div class="cdRow">${chip('hair', '', bi('Par défaut', 'Default'))}${CUTS.map(cut => chip('hair', cut, bi(...cutNames[cut]))).join('')}</div>
      <h3>${bi('Visage', 'Face')}</h3>
      <div class="cdRow">${chip('face', '', bi('Par défaut', 'Default'))}${Array.from({ length: 5 }, (_, k) => chip('face', k + 1, bi('Visage ', 'Face ') + (k + 1))).join('')}</div>
      <h3>${bi('Couleur des cheveux', 'Hair colour')}</h3>
      <div class="cdRow">${dyes.map(([color, fr, en]) => dot('dye', color, color, bi(fr, en))).join('')}</div>
      <h3>${bi('Thème de la carte de résultat', 'Result image theme')}</h3>
      <div class="cdRow">${themes}</div>
      <h3>${bi('Accessoire', 'Accessory')}</h3>
      <div class="cdRow">${chip('accessory', '', bi('Aucun', 'None'))}${chip('accessory', 'headband', bi('Bandeau', 'Headband'))}
        ${bands.map(([color, fr, en]) => dot('band', color, color, bi(fr, en))).join('')}</div>`
  }

  private progress() {
    const c = this.career, t = c.totals, { daily, weekly } = challengesOf(c, localDay())
    const row = (ch: ReturnType<typeof challengesOf>['weekly']) => `<li class="${ch.done ? 'done' : ''}"><span>${ch.label}</span>
      <i class="csBar" style="--p:${Math.round(ch.value / ch.goal * 100)}%"></i><b>${ch.done ? '✓' : `${ch.value}/${ch.goal}`}</b><small>+${ch.xp} XP · +${ch.coins}</small></li>`
    const stat = (label: string, value: number | string) => `<div><strong>${value}</strong><small>${label}</small></div>`
    return `<h3>${bi('Défis du jour', 'Daily challenges')}</h3><ul class="cdChallenges">${daily.map(row).join('')}</ul>
      <h3>${bi('Défi de la semaine', 'Weekly challenge')}</h3><ul class="cdChallenges">${row(weekly)}</ul>
      <h3>${bi('Statistiques', 'Stats')}</h3>
      <div class="cdStats">${stat(bi('Matchs', 'Matches'), t.matches)}${stat(bi('Victoires', 'Wins'), t.wins)}${stat(bi('Nuls', 'Draws'), t.draws)}${stat(bi('Défaites', 'Losses'), t.losses)}
        ${stat(bi('Buts', 'Goals'), t.goals)}${stat(bi('Passes déc.', 'Assists'), t.assists)}${stat('Combos', t.combos)}${stat(bi('Cages inviolées', 'Clean sheets'), t.cleanSheets)}</div>
      <p class="cdNote">${bi('L’XP des matchs est plafonnée à 1 200 par jour : reviens demain pour de nouveaux défis.', 'Match XP is capped at 1,200 a day: come back tomorrow for new challenges.')}</p>`
  }

  private history() {
    const list = this.career.history.slice(0, 20)
    if (!list.length) return `<p class="cdNote">${bi('Joue ton premier match pour remplir ton historique.', 'Play your first match to start your history.')}</p>`
    return `<ol class="cdHistory">${list.map((m, i) => `<li class="${m.result}"><b>${m.result === 'win' ? bi('V', 'W') : m.result === 'draw' ? 'N' : bi('D', 'L')}</b>
      <span><strong>${m.goals} – ${m.conceded}</strong> ${m.teams[0]} · ${m.teams[1]}</span><small>${modeName(m.mode)} · ${m.day} · +${m.xp} XP</small>
      <button data-share="${i}">${bi('Partager', 'Share')}</button><a class="cdWa" data-wa="${i}" href="${whatsappLink(m)}" target="_blank" rel="noopener">WhatsApp</a></li>`).join('')}</ol>`
  }
}
