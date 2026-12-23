// Profil du joueur (plan produit, phase 1) : bandeau d'accueil (avatar, niveau, défis du jour) et
// fenêtre en quatre onglets : profil et avatar, progression et défis, historique des matchs,
// et (phase 2) profil en ligne avec les classements des joueurs et des quartiers.
import { bi } from '../i18n.ts'
import type { ControlsState } from '../controls.ts'
import { moveFocus } from '../cup/desk.ts'
import { CUTS, skinSwatch, type Look } from '../squads.ts'
import { bands, cutNames, dyes } from '../maracana/lookEditor.ts'
import { measure } from '../audience.ts'
import { QUARTIER_COLORS, avatarSvg } from './avatar.ts'
import { levelProgress, localDay } from './progress.ts'
import { QUARTIERS, challengesOf, cleanPseudo, exportCareer, importCareer, loadCareer, saveCareer, type Career, type Quartier } from './store.ts'
import { modeName, shareCard, whatsappLink } from './resultImage.ts'
import { THEMES, buy, lockOf, shopItems, unlocked, wear, type Theme } from './unlocks.ts'
import { describe, freshShop, shopMarkup } from './shop.ts'
import { claimProfile, fetchBoard, fetchMe, goOnline, loadOnline, moveQuartier, renameOnline, transferCode, type Board, type BoardData, type CupRound, type CupTeam, type Me, type Period } from './online.ts'
import { DIVISIONS, divisionOf, seasonName } from './divisions.ts'
import { calendar, range as eventRange, when } from './calendar.ts'
import { JERSEYS, awardBadge, has, mergeAwards, type Jersey } from './rewards.ts'
import './profile.css'

type Tab = 'profile' | 'progress' | 'history' | 'online' | 'shop'

const escape = (v: string) => v.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

// Messages des routes en ligne, selon le statut HTTP (0 : pas de réseau ou service absent).
const netMessage = (status: number) =>
  status === 409 ? bi('Ce pseudo est déjà pris en ligne : change-le dans l’onglet Profil.', 'This nickname is already taken online: change it in the Profile tab.')
  : status === 400 ? bi('Pseudo refusé : 2 à 16 lettres ou chiffres, sans gros mots.', 'Nickname refused: 2 to 16 letters or digits, no rude words.')
  : status === 404 ? bi('Code inconnu ou expiré.', 'Unknown or expired code.')
  : status === 429 ? bi('Trop d’essais : attends une minute.', 'Too many tries: wait a minute.')
  : status === 403 ? bi('Ce profil a été récupéré sur un autre appareil.', 'This profile was moved to another device.')
  : bi('Le jeu en ligne ne répond pas pour le moment. Réessaie plus tard.', 'Online play is not answering right now. Try again later.')

export class CareerDesk {
  private root = document.createElement('dialog')
  private strip = document.createElement('button')
  private tab: Tab = 'profile'
  private career: Career = loadCareer()
  private onClose: () => void = () => {}
  // Boutique : article à l'essai, achat en attente de confirmation, dernier message.
  private shop = freshShop()
  /** Sauvegarde du profil : texte affiché, note, et sauvegarde relue en attente de confirmation. */
  private backup: { text: string; note: string; pending: Career | null } = { text: '', note: '', pending: null }
  // État de l'onglet En ligne.
  private net: { busy: boolean; note: string; code: string; board: Board | 'calendar'; period: Period; rows: BoardData | null | 'error'; me: Me | null } =
    { busy: false, note: '', code: '', board: 'quartiers', period: 'season', rows: null, me: null }

  /** Ouvre le menu Deux joueurs (onglet En ligne), fourni par le jeu. */
  private playOnline: () => void

  constructor(host: Element | null, playOnline: () => void = () => {}) {
    this.playOnline = playOnline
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
    this.shop = freshShop()
    this.backup = { text: '', note: '', pending: null }
    // Classement et saison relus à chaque ouverture : un match a pu être confirmé entre-temps.
    this.net.rows = null; this.net.me = null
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
    if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) return
    if (input.back || input.pause) this.close()
    else if (input.navX || input.navY) moveFocus(this.root, input.navX, input.navY)
    else if (input.confirm && document.activeElement instanceof HTMLButtonElement && this.root.contains(document.activeElement)) document.activeElement.click()
  }

  key(e: KeyboardEvent) {
    if (!e.key.startsWith('Arrow') || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
    e.preventDefault()
    moveFocus(this.root, Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'), Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'))
  }

  private save() { saveCareer(this.career) }

  private edit(input: HTMLInputElement | HTMLTextAreaElement) {
    const p = this.career.profile
    if (input.name === 'claim' || input.name === 'backup') return
    if (input.name === 'pseudo') {
      p.pseudo = cleanPseudo(input.value); input.value = p.pseudo
      if (p.pseudo && loadOnline()) void renameOnline(p.pseudo).then(status => { if (status !== 200) this.netNote(netMessage(status)) })
    }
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
    if (btn.dataset.crown) {
      this.career.profile.crown = btn.dataset.crown === 'on' && has(this.career.awards, 'king'); this.save()
      return this.render(`[data-crown="${btn.dataset.crown}"]`)
    }
    if (btn.dataset.jersey) {
      const j = JERSEYS.find(v => v.id === btn.dataset.jersey)
      if (!j || (j.needs && !has(this.career.awards, j.needs))) return
      this.career.profile.jersey = j.id as Jersey; this.save()
      return this.render(`[data-jersey="${j.id}"]`)
    }
    if (btn.dataset.shop) return this.shopAction(btn.dataset.shop)
    if (btn.dataset.backup) return this.backupAction(btn.dataset.backup)
    if (act === 'close') return this.close()
    if (tab) {
      this.tab = tab as Tab
      if (tab === 'online' && this.net.rows === null) return this.loadBoard(`[data-tab="${tab}"]`)
      return this.render(`[data-tab="${tab}"]`)
    }
    if (quartier) {
      this.career.profile.quartier = quartier as Quartier; this.save()
      void moveQuartier(quartier as Quartier)
      return this.render(`[data-quartier="${quartier}"]`)
    }
    if (btn.dataset.play != null) { this.close(); return this.playOnline() }
    if (btn.dataset.net) return this.network(btn.dataset.net)
    if (btn.dataset.board) { this.net.board = btn.dataset.board as Board | 'calendar'; return this.loadBoard(`[data-board="${this.net.board}"]`) }
    if (btn.dataset.period) { this.net.period = btn.dataset.period as Period; return this.loadBoard(`[data-period="${this.net.period}"]`) }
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
    const tabs = ([['profile', bi('Profil', 'Profile')], ['progress', bi('Progression', 'Progress')], ['history', bi('Historique', 'History')], ['online', bi('En ligne', 'Online')], ['shop', bi('Boutique', 'Shop')]] as const)
      .map(([id, label]) => `<button data-tab="${id}" aria-pressed="${this.tab === id}">${label}</button>`).join('')
    this.root.setAttribute('aria-label', bi('Ton profil', 'Your profile'))
    this.root.innerHTML = `<div class="cdHead"><span class="cdFace">${avatarSvg(p)}</span>
        <div><h2>${p.pseudo || bi('Nouveau joueur', 'New player')}</h2>
        <p>${bi('Niveau', 'Level')} ${lv.level} · ${p.quartier} · N° ${p.number} · ${c.coins} POTO COINS</p>
        <i class="csBar" style="--p:${Math.round(lv.ratio * 100)}%"></i><small>${c.xp - lv.from} / ${lv.to - lv.from} XP</small></div>
        <button class="cdClose" data-act="close" aria-label="${bi('Fermer', 'Close')}">✕</button></div>
      <nav class="cdTabs">${tabs}</nav>
      <section class="cdBody">${this.tab === 'profile' ? this.profile() : this.tab === 'progress' ? this.progress() : this.tab === 'online' ? this.online() : this.tab === 'shop' ? shopMarkup(c, this.shop) : this.history()}</section>`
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
        ${bands.map(([color, fr, en]) => dot('band', color, color, bi(fr, en))).join('')}</div>
      ${this.rewards()}
      ${this.backupBlock()}`
  }

  private backupBlock() {
    const b = this.backup
    return `<h3>${bi('Sauvegarde du profil', 'Profile backup')}</h3>
      <p class="cdNote">${bi('Ton profil vit dans ce navigateur : exporte-le pour le garder ou le copier sur un autre appareil. La clé secrète du profil en ligne n’y est pas : pour jouer en ligne ailleurs, utilise le code de transfert.', 'Your profile lives in this browser: export it to keep it or copy it to another device. The online profile secret key is not in it: to play online elsewhere, use the transfer code.')}</p>
      <textarea name="backup" class="cdBackup" rows="3" spellcheck="false" autocomplete="off" placeholder="PP1:…">${escape(b.text)}</textarea>
      <div class="cdRow"><button data-backup="export">${bi('Exporter', 'Export')}</button><button data-backup="import">${bi('Importer', 'Import')}</button>
        ${b.pending ? `<button class="cdMain" data-backup="confirm">${bi('Remplacer mon profil', 'Replace my profile')}</button><button data-backup="cancel">${bi('Annuler', 'Cancel')}</button>` : ''}</div>
      ${b.note ? `<p class="cdOnlineNote" role="status">${b.note}</p>` : ''}`
  }

  /** Titres gagnés en ligne : badges permanents, couronne et maillots spéciaux. */
  private rewards() {
    const c = this.career, p = c.profile, king = has(c.awards, 'king')
    const lock = (text: string) => `<span class="cdLock">🔒 ${text}</span>`
    const badges = c.awards.length
      ? `<ul class="cdBadges">${[...c.awards].reverse().map(a => { const b = awardBadge(a); return `<li><i>${b.icon}</i><b>${b.title}</b><small>${b.when}</small></li>` }).join('')}</ul>`
      : `<p class="cdNote">${bi('Gagne des titres en ligne pour les débloquer : ROI DU QUARTIER (le meilleur de ton quartier sur un mois), champion de saison, podium du tournoi du week-end. Ils restent à toi pour toujours.', 'Win online titles to unlock them: neighbourhood king (best of your area over a month), season champion, weekend tournament podium. They are yours forever.')}</p>`
    const crown = `<button data-crown="off" aria-pressed="${!p.crown}">${bi('Sans couronne', 'No crown')}</button>
      <button data-crown="on" aria-pressed="${p.crown}"${king ? '' : ' disabled'}>👑 ${bi('Couronne', 'Crown')}${king ? '' : lock(bi('Roi du quartier', 'Neighbourhood king'))}</button>`
    const jerseys = JERSEYS.map(j => {
      const open = !j.needs || has(c.awards, j.needs)
      return `<button class="cdTheme" data-jersey="${j.id}" aria-pressed="${p.jersey === j.id}"${open ? '' : ' disabled'}><i style="background:${j.color ?? QUARTIER_COLORS[p.quartier]}"></i>${j.label()}${open ? '' : lock(j.hint())}</button>`
    }).join('')
    return `<h3>${bi('Récompenses', 'Rewards')}</h3>${badges}
      <div class="cdRow">${crown}</div><div class="cdRow">${jerseys}</div>`
  }

  /** Sauvegarde du profil : exporter en texte, relire, remplacer après confirmation. */
  private async backupAction(verb: string) {
    const b = this.backup, box = this.root.querySelector<HTMLTextAreaElement>('[name="backup"]')
    if (verb === 'export') {
      b.text = exportCareer(this.career); b.pending = null
      b.note = bi('Sauvegarde prête. Garde ce texte : colle-le sur un autre appareil pour retrouver ton profil.', 'Backup ready. Keep this text: paste it on another device to get your profile back.')
      try { await navigator.clipboard.writeText(b.text); b.note += bi(' Elle est aussi copiée.', ' It is also copied.') } catch { /* copie impossible : le texte reste affiché */ }
    } else if (verb === 'import') {
      b.text = box?.value ?? b.text
      const next = importCareer(b.text)
      b.pending = next
      b.note = next
        ? bi('Cette sauvegarde remplacera ton profil actuel : ', 'This backup will replace your current profile: ') + `${bi('niveau', 'level')} ${levelProgress(next.xp).level}, ${next.coins} POTO COINS, ${next.totals.matches} ${bi('matchs', 'matches')}.`
        : bi('Ce texte n’est pas une sauvegarde Petit Poto valide.', 'This text is not a valid Petit Poto backup.')
    } else if (verb === 'confirm' && b.pending) {
      this.career = b.pending; this.save()
      b.note = bi('Profil remplacé : bienvenue ', 'Profile replaced: welcome ') + (this.career.profile.pseudo || '') + ' !'
      b.pending = null; b.text = ''
    } else if (verb === 'cancel') { b.pending = null; b.note = '' }
    this.render(`[data-backup="${verb === 'confirm' ? 'export' : verb}"]`)
  }

  /** Boutique : essayer, acheter (en deux temps), porter. Un essai ne s'enregistre jamais ; la fermeture le vide. */
  private shopAction(cmd: string) {
    const [verb, key] = cmd.split('|'), item = shopItems().find(i => i.key === key)
    const keep = (k: string) => `[data-item="${CSS.escape(k)}"] button`
    this.shop.note = ''
    if (verb === 'clear') { this.shop.tried = null; return this.render('[data-tab="shop"]') }
    if (!item) return
    if (verb === 'try') { this.shop.tried = this.shop.tried?.key === key ? null : item; this.shop.confirm = null }
    else if (verb === 'ask') this.shop.confirm = key
    else if (verb === 'cancel') this.shop.confirm = null
    else if (verb === 'buy') {
      this.shop.confirm = null
      // L'achat vérifie lui-même le prix et le niveau : un clic de trop ne dépense rien d'indu.
      if (buy(this.career, item.field, item.value)) {
        wear(this.career, item)
        this.shop.tried = null
        this.shop.note = bi('Acheté et porté : ', 'Bought and worn: ') + describe(item).label
        this.save()
        measure({ name: 'buy' })
      } else this.shop.note = bi('Pas assez de POTO COINS pour le moment.', 'Not enough POTO COINS yet.')
    } else if (verb === 'wear') {
      if (wear(this.career, item)) { this.shop.tried = null; this.save() }
    }
    this.render(keep(key))
  }

  private netNote(note: string) {
    this.net.note = note
    if (this.root.open && this.tab === 'online') this.render()
  }

  private async network(action: string) {
    if (this.net.busy) return
    const p = this.career.profile
    this.net.busy = true; this.net.note = ''; this.render(`[data-net="${action}"]`)
    try {
      if (action === 'join') {
        if (!p.pseudo) { this.net.note = bi('Choisis d’abord un pseudo dans l’onglet Profil.', 'Pick a nickname in the Profile tab first.'); return }
        const status = await goOnline(p.pseudo, p.quartier)
        this.net.note = status === 201 ? bi('Ton profil est en ligne. Tes matchs à deux comptent maintenant pour toi et pour ', 'Your profile is online. Your two-player matches now count for you and for ') + p.quartier + '.' : netMessage(status)
        if (status === 201) measure({ name: 'online' })
      }
      if (action === 'code') {
        const r = await transferCode()
        if (r.status === 201 && 'body' in r && r.body) this.net.code = r.body.code
        else this.net.note = netMessage(r.status)
      }
      if (action === 'claim') {
        const value = this.root.querySelector<HTMLInputElement>('[name="claim"]')?.value ?? ''
        const r = await claimProfile(value)
        if (r.status === 200) {
          if (r.pseudo) p.pseudo = r.pseudo
          if (r.quartier) p.quartier = r.quartier
          this.save()
          this.net.note = bi('Profil récupéré : bienvenue ', 'Profile restored: welcome ') + (r.pseudo ?? '') + ' !'
        } else this.net.note = netMessage(r.status)
      }
    } finally {
      this.net.busy = false
      if (this.root.open) this.render(`[data-net="${action}"]`)
    }
  }

  private async loadBoard(focus: string) {
    // Le calendrier se calcule dans le jeu : pas de requête.
    if (this.net.board === 'calendar') { this.net.rows = {}; return this.render(focus) }
    this.net.rows = null
    this.render(focus)
    const { board, period } = this.net
    // Bilan du joueur (division) chargé une fois avec le premier classement.
    if (!this.net.me && loadOnline()) void fetchMe().then(r => {
      if (r.status !== 200 || !r.body) return
      this.net.me = r.body
      const added = mergeAwards(this.career.awards, Array.isArray(r.body.awards) ? r.body.awards : [])
      if (added.length) {
        this.save()
        this.net.note = bi('🎉 Nouvelle récompense : ', '🎉 New reward: ') + added.map(a => { const b = awardBadge(a); return `${b.icon} ${b.title} (${b.when})` }).join(' · ') +
          bi('. Couronne, maillot et badge sont dans l’onglet Profil.', '. Crown, shirt and badge are in the Profile tab.')
      }
      if (this.root.open && this.tab === 'online') this.render()
    })
    const r = await fetchBoard(board, period)
    if (board !== this.net.board || period !== this.net.period) return
    this.net.rows = r.status === 200 && r.body ? r.body : 'error'
    if (this.root.open && this.tab === 'online') this.render(focus)
  }

  private online() {
    const me = loadOnline(), p = this.career.profile, n = this.net
    const account = me
      ? `<p class="cdOnline">✅ ${bi('En ligne sous le pseudo', 'Online as')} <b>${me.pseudo}</b> · ${p.quartier}</p>
        <p class="cdNote">${bi('Pour jouer avec ce profil sur un autre téléphone, demande un code de transfert (valable dix minutes, une seule fois).', 'To use this profile on another phone, get a transfer code (valid ten minutes, once).')}</p>
        <div class="cdRow"><button data-net="code"${n.busy ? ' disabled' : ''}>${bi('Code de transfert', 'Transfer code')}</button>${n.code ? `<strong class="cdCode">${n.code}</strong>` : ''}</div>`
      : `<p class="cdNote">${bi('Mets ton profil en ligne pour entrer dans les classements. Pas de compte ni d’e-mail : ton téléphone garde une clé secrète. Seuls les matchs à deux joués sur deux appareils et confirmés par les deux comptent.', 'Put your profile online to enter the rankings. No account or e-mail: your phone keeps a secret key. Only two-player matches on two devices, confirmed by both, count.')}</p>
        <div class="cdRow"><button class="cdMain" data-net="join"${n.busy ? ' disabled' : ''}>${bi('Mettre mon profil en ligne', 'Put my profile online')}</button></div>
        <h3>${bi('Déjà un profil sur un autre appareil ?', 'Already a profile on another device?')}</h3>
        <div class="cdForm"><label>${bi('Code de transfert', 'Transfer code')}<input name="claim" maxlength="8" autocomplete="off" spellcheck="false" placeholder="ABCD2345"></label>
          <button data-net="claim"${n.busy ? ' disabled' : ''}>${bi('Récupérer', 'Restore')}</button></div>`
    const toggle = (attr: string, list: [string, string][], current: string) =>
      list.map(([id, label]) => `<button data-${attr}="${id}" aria-pressed="${current === id}">${label}</button>`).join('')
    const boards = toggle('board', [['quartiers', bi('Quartiers', 'Neighbourhoods')], ['players', bi('Joueurs', 'Players')], ['kings', bi('Rois du quartier', 'Neighbourhood kings')], ['cup', bi('Coupe d’Abidjan', 'Abidjan Cup')], ['calendar', bi('Calendrier', 'Calendar')], ['hall', 'Hall of Fame']], n.board)
    const periods = n.board === 'kings' || n.board === 'hall' || n.board === 'cup' || n.board === 'calendar' ? ''
      : toggle('period', [['season', bi('Saison', 'Season')], ['weekend', bi('Week-end', 'Weekend')], ['week', bi('7 jours', '7 days')], ['month', bi('30 jours', '30 days')], ['all', bi('Toujours', 'All time')]], n.period)
    const place = (q: number | null) => q == null ? '—' : QUARTIERS[q] ?? '—'
    const data = n.rows, list = data && data !== 'error' ? data.rows ?? [] : []
    const table = n.board === 'calendar' ? this.events() : data === null ? `<p class="cdNote">${bi('Chargement…', 'Loading…')}</p>`
      : data === 'error' ? `<p class="cdNote">${netMessage(0)}</p>`
      : n.board === 'kings' ? this.kings(data)
      : n.board === 'cup' ? this.cup(data)
      : n.board === 'hall' ? this.hall(data)
      : !list.length ? `<p class="cdNote">${bi('Aucun match classé sur cette période. Invite un ami à jouer à deux !', 'No ranked match in this period. Invite a friend to play!')}</p>`
      : `<table class="cdBoard"><thead><tr><th>#</th><th>${n.board === 'players' ? bi('Joueur', 'Player') : bi('Quartier', 'Neighbourhood')}</th>
          <th>${n.board === 'players' ? bi('Quartier', 'Area') : bi('Joueurs', 'Players')}</th><th>${bi('J', 'P')}</th><th>${bi('V', 'W')}</th><th>${bi('Buts', 'Goals')}</th><th>Pts</th></tr></thead>
        <tbody>${list.map((r, i) => `<tr class="${n.board === 'players' ? (me && r.pseudo === me.pseudo ? 'me' : '') : (place(r.quartier) === p.quartier ? 'me' : '')}"><td>${i + 1}</td>
          <td>${n.board === 'players' ? escape(r.pseudo ?? '') : place(r.quartier)}</td><td>${n.board === 'players' ? place(r.quartier) : r.players}</td>
          <td>${r.played}</td><td>${r.wins}</td><td>${r.goals_for}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>`
    const window = data && data !== 'error' && n.board !== 'hall' && n.board !== 'cup' && n.board !== 'calendar' && data.id ? `<p class="cdWindow">${this.windowLabel(data)}</p>` : ''
    return `${account}${me ? this.season() : ''}${n.note ? `<p class="cdOnlineNote" role="status">${n.note}</p>` : ''}
      <h3>${bi('Classements', 'Rankings')}</h3>
      <div class="cdRow">${boards}</div>${periods ? `<div class="cdRow">${periods}</div>` : ''}${window}
      ${table}
      <p class="cdNote">${bi('3 points la victoire, 1 le nul. Au plus trois matchs par jour comptent contre le même adversaire. Les matchs contre l’ordinateur rapportent de l’XP mais restent hors classement.', '3 points a win, 1 a draw. At most three matches a day count against the same opponent. Matches against the computer earn XP but stay out of the rankings.')}</p>`
  }

  /** Carte « Ma saison » : division, points, montée ou descente, tournoi du week-end. */
  private season() {
    const me = this.net.me
    if (!me) return `<div class="cdSeason"><p class="cdNote">${bi('Chargement de ta saison…', 'Loading your season…')}</p></div>`
    const d = divisionOf(me.season.points, me.previous.points)
    const ladder = DIVISIONS.map((v, i) => `<i class="${i === d.index ? 'on' : i < d.index ? 'past' : ''}" style="--c:${v.color}" title="${v.label()} · ${v.from} pts"></i>`).join('')
    const move = d.next ? bi(`Encore ${d.missing} pts pour monter en ${d.next.label()}`, `${d.missing} more pts to reach ${d.next.label()}`) : bi('Tout en haut : défends ta place !', 'At the top: hold your place!')
    return `<div class="cdSeason" style="--c:${d.division.color}">
        <div><small>${seasonName(me.season.id)}</small><strong>${d.division.label()}</strong><span>${me.season.points} pts · ${me.season.played} ${bi('matchs', 'matches')}</span></div>
        <div class="cdLadder">${ladder}</div>
        <p>${move}${d.relegated ? ' · ' + bi(`Saison passée en ${DIVISIONS[d.floor + 1].label()} : tu repars une division plus bas.`, `Last season in ${DIVISIONS[d.floor + 1].label()}: you restart one division lower.`) : ''}</p>
        <p>${bi('Tournoi du week-end', 'Weekend tournament')} : <b>${me.weekend.points} pts</b> · ${me.weekend.played} ${bi('matchs', 'matches')}</p>
      </div>`
  }

  private windowLabel(data: BoardData) {
    const day = (iso: string) => new Date(iso).toLocaleDateString(bi('fr-FR', 'en-GB'), { day: 'numeric', month: 'long', timeZone: 'UTC' })
    if (this.net.board === 'kings') return bi(`ROI DU QUARTIER · ${day(data.since!)} – ${day(new Date(Date.parse(data.until!) - 1).toISOString())} · couronne après ${data.eligible} matchs`, `NEIGHBOURHOOD KING · ${day(data.since!)} – ${day(new Date(Date.parse(data.until!) - 1).toISOString())} · crowned after ${data.eligible} matches`)
    if (this.net.period === 'season') return seasonName(data.id!) + ' · ' + bi('jusqu’au ', 'until ') + day(new Date(Date.parse(data.until!) - 1).toISOString())
    if (this.net.period === 'weekend') return bi('Tournoi du week-end · du vendredi 18 h au dimanche soir', 'Weekend tournament · Friday 6 pm to Sunday night') + ` (${day(data.since!)})`
    return ''
  }

  private kings(data: BoardData) {
    const rows = data.rows ?? [], me = loadOnline(), p = this.career.profile
    return `<ol class="cdKings">${QUARTIERS.map((q, i) => {
      const k = rows.find(r => r.quartier === i)
      return `<li class="${q === p.quartier ? 'me' : ''}"><span>${q}</span>${k
        ? `<b>${k.eligible ? '👑 ' : ''}${escape(k.pseudo)}</b><small>${k.points} pts · ${k.played} ${bi('matchs', 'matches')}${k.eligible ? '' : ' · ' + bi(`prétendant (${k.played}/${data.eligible})`, `contender (${k.played}/${data.eligible})`)}${me && k.pseudo === me.pseudo ? ' · ' + bi('toi', 'you') : ''}</small>`
        : `<b class="cdEmpty">—</b><small>${bi('Trône libre', 'Throne open')}</small>`}</li>`
    }).join('')}</ol>`
  }

  /** Calendrier : événements en cours et à venir (tournoi du week-end, coupe, rois, saison, fêtes). */
  private events() {
    const now = new Date(), list = calendar(now)
    return `<p class="cdNote">${bi('Tout ce qui se joue en ligne et ce qui arrive, à l’heure d’Abidjan.', 'Everything that is on online and what is coming, on Abidjan time.')}</p>
      <ul class="cdEvents">${list.map(e => `<li class="${e.kind}${e.from <= now ? ' live' : ''}"><i aria-hidden="true">${e.icon}</i>
        <div><b>${e.title}</b><small>${eventRange(e)} · ${when(e, now)}</small><span>${e.note}</span></div></li>`).join('')}</ul>`
  }

  /** Coupe d'Abidjan : tableau des quatre tours entre les neuf quartiers. */
  private cup(data: BoardData) {
    const rounds = data.rounds ?? [], mine = this.career.profile.quartier
    const names: Record<CupRound['id'], string> = {
      playoff: bi('Barrage', 'Play-off'), quarters: bi('Quarts de finale', 'Quarter-finals'),
      semis: bi('Demi-finales', 'Semi-finals'), final: bi('Finale', 'Final'),
    }
    const status = { done: bi('Terminé', 'Done'), live: bi('En cours', 'Live'), soon: bi('À venir', 'Soon') }
    const day = (iso: string) => new Date(iso).toLocaleDateString(bi('fr-FR', 'en-GB'), { day: 'numeric', month: 'short', timeZone: 'UTC' })
    const last = (iso: string) => new Date(Date.parse(iso) - 1).toISOString()
    const side = (t: CupTeam | null, win: boolean, tie: { a: CupTeam | null; b: CupTeam | null; winner: number | null }) => !t
      ? `<span class="cdTeam none">${bi('À déterminer', 'To be decided')}</span>`
      : `<span class="cdTeam${win ? ' win' : ''}${QUARTIERS[t.quartier] === mine ? ' me' : ''}"><i>${t.seed}</i>${QUARTIERS[t.quartier]}${tie.a && tie.b ? `<b>${t.points ?? 0}</b>` : ''}</span>`
    const champion = data.champion != null ? `<p class="cdOnlineNote">🏆 ${bi('Champion', 'Champion')} : <b>${QUARTIERS[data.champion]}</b></p>` : ''
    const edition = data.id ? new Date(data.id + '-01T00:00:00Z').toLocaleDateString(bi('fr-FR', 'en-GB'), { month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''
    // Les points viennent des matchs à deux sur deux appareils, avec un profil en ligne.
    const play = loadOnline()
      ? `<div class="cdRow"><button class="cdMain" data-play>${bi('Jouer pour mon quartier', 'Play for my neighbourhood')} · ${mine}</button></div>
        <p class="cdNote">${bi('Joue un match à deux sur deux appareils contre un autre joueur : même Wi-Fi, un inconnu ou un salon privé avec un ami. Chaque victoire rapporte 3 points à ton quartier.', 'Play a two-player match on two devices against another player: same Wi-Fi, a stranger or a private room with a friend. Each win earns your neighbourhood 3 points.')}</p>`
      : `<div class="cdRow"><button class="cdMain" data-net="join"${this.net.busy ? ' disabled' : ''}>${bi('Mettre mon profil en ligne pour jouer', 'Put my profile online to play')}</button></div>
        <p class="cdNote">${bi('Seuls les matchs d’un profil en ligne rapportent des points à son quartier.', 'Only matches from an online profile earn points for its neighbourhood.')}</p>`
    return `<p class="cdWindow">${bi('Coupe d’Abidjan', 'Abidjan Cup')} · ${edition}</p>${play}<p class="cdNote">${bi('Une coupe par mois entre les neuf quartiers, un tour par semaine. Chaque confrontation se joue aux points gagnés en ligne par les joueurs de chaque quartier pendant le tour (3 la victoire, 1 le nul). Les têtes de série viennent du classement du mois précédent.', 'One cup a month between the nine neighbourhoods, one round a week. Each tie is decided by the points the players of each neighbourhood win online during the round (3 a win, 1 a draw). Seeds come from last month’s ranking.')}</p>${champion}
      <div class="cdCup">${rounds.map(r => `<section class="cdRound ${r.status}"><h4>${names[r.id]} <small>${day(r.since)} – ${day(last(r.until))} · ${status[r.status]}</small></h4>
        ${r.ties.map(t => `<div class="cdTie">${side(t.a, t.winner != null && t.winner === t.a?.quartier, t)}<em>vs</em>${side(t.b, t.winner != null && t.winner === t.b?.quartier, t)}${t.provisional ? `<small>${bi('provisoire', 'provisional')}</small>` : ''}</div>`).join('')}</section>`).join('')}</div>`
  }

  private hall(data: BoardData) {
    const month = (id: string) => new Date(id + '-01T00:00:00Z').toLocaleDateString(bi('fr-FR', 'en-GB'), { month: 'long', year: 'numeric', timeZone: 'UTC' })
    const kings = data.kings ?? [], champions = data.champions ?? [], weekends = data.weekends ?? []
    const cups = data.cups ?? []
    if (!kings.length && !champions.length && !weekends.length && !cups.length) return `<p class="cdNote">${bi('Le Hall of Fame se remplit à la fin de chaque mois (rois du quartier) et de chaque saison (champions).', 'The Hall of Fame fills up at the end of each month (neighbourhood kings) and each season (champions).')}</p>`
    const cupList = cups.length ? `<h3>${bi('Coupe d’Abidjan', 'Abidjan Cup')}</h3><ul class="cdHall">${cups.map(c => `<li><span>🏆 ${month(c.month)}</span><b>${QUARTIERS[c.champion]}</b><small>${bi('Finale', 'Final')} · ${c.final.map(f => `${QUARTIERS[f.quartier]} ${f.points}`).join(' – ')}</small></li>`).join('')}</ul>` : ''
    return `${cupList}${champions.length ? `<h3>${bi('Champions de saison', 'Season champions')}</h3><ul class="cdHall">${champions.map(c => `<li><span>🏆 ${seasonName(c.season)}</span><b>${escape(c.pseudo)}</b><small>${c.quartier != null ? QUARTIERS[c.quartier] + ' · ' : ''}${c.points} pts</small></li>`).join('')}</ul>` : ''}
      ${kings.length ? `<h3>${bi('Rois du quartier', 'Neighbourhood kings')}</h3><ul class="cdHall">${kings.map(k => `<li><span>👑 ${month(k.month!)}</span><b>${escape(k.pseudo)}</b><small>${QUARTIERS[k.quartier]} · ${k.points} pts</small></li>`).join('')}</ul>` : ''}
      ${weekends.length ? `<h3>${bi('Tournois du week-end', 'Weekend tournaments')}</h3><ul class="cdHall">${weekends.map(w => `<li><span>🥇 ${new Date(w.weekend + 'T12:00:00Z').toLocaleDateString(bi('fr-FR', 'en-GB'), { day: 'numeric', month: 'long', timeZone: 'UTC' })}</span><b>${escape(w.pseudo)}</b><small>${w.quartier != null ? QUARTIERS[w.quartier] + ' · ' : ''}${w.points} pts</small></li>`).join('')}</ul>` : ''}`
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
