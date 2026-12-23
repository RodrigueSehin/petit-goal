// Carte de résultat partageable (plan produit, phase 1) : pseudo, avatar, score, équipes,
// compétition, date, statistiques et XP gagnée, à l'identité de Petit Poto. Partage par le menu
// natif du téléphone quand il accepte les images, sinon enregistrement de l'image.
import { bi, english } from '../i18n.ts'
import { SITE_URL } from '../site.ts'
import { awardBadge, bestAward } from './rewards.ts'
import { avatarSvg, QUARTIER_COLORS } from './avatar.ts'
import { levelOf } from './progress.ts'
import type { Career, HistoryEntry } from './store.ts'
import type { MetricMode } from '../audience.ts'
import { THEMES } from './unlocks.ts'

const logo = new URL('../logo.webp', import.meta.url).href

export const modeName = (mode: MetricMode) => ({
  timed: bi('La Santé', 'La Santé'), mini: 'Petit Poto', maracana: 'Maracana', cup: bi('Coupe TCHIN-TCHIN', 'TCHIN-TCHIN Cup'),
  worldcup: bi('Coupe du Monde de Maracana', 'Maracana World Cup'), duo: bi('À deux', 'Two players'), training: bi('Entraînement', 'Training'),
})[mode]

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src })

export async function drawCard(career: Career, match: HistoryEntry) {
  // Les polices du jeu doivent être chargées avant de dessiner dans le canevas.
  await Promise.all(['96px "Permanent Marker"', '150px Anton', 'bold 44px "Barlow Condensed"'].map(f => document.fonts?.load(f).catch(() => [])))
  const size = 1080, c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  // Thème de carte choisi (Nuit par défaut, aux couleurs du quartier ; les autres se débloquent).
  const theme = THEMES.find(t => t.id === career.profile.theme) ?? THEMES[0]
  const color = theme.colors[2] || QUARTIER_COLORS[career.profile.quartier]
  const bg = ctx.createLinearGradient(0, 0, size, size)
  bg.addColorStop(0, theme.colors[0]); bg.addColorStop(.6, theme.colors[1]); bg.addColorStop(1, color)
  ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size)
  // Bandes aux couleurs du drapeau, en bas.
  for (const [i, col] of ['#f77f00', '#ffffff', '#009e60'].entries()) { ctx.fillStyle = col; ctx.fillRect(i * size / 3, size - 18, size / 3, 18) }
  const svg = avatarSvg(career.profile).replace('<svg ', '<svg width="400" height="400" ')
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const [mark, face] = await Promise.all([load(logo), load(url)])
    ctx.drawImage(mark, 60, 50, 360, 360 * mark.height / mark.width)
    ctx.save()
    ctx.beginPath(); ctx.arc(size - 210, 210, 150, 0, Math.PI * 2); ctx.closePath()
    ctx.fillStyle = '#ffffff22'; ctx.fill(); ctx.clip()
    ctx.drawImage(face, size - 360, 60, 300, 300)
    ctx.restore()
  } finally { URL.revokeObjectURL(url) }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'; ctx.font = '64px Anton'
  ctx.fillText((career.profile.pseudo || bi('Joueur', 'Player')).toUpperCase(), size - 210, 410, 380)
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 34px "Barlow Condensed"'
  ctx.fillText(`${bi('Niveau', 'Level')} ${levelOf(career.xp)} · ${career.profile.quartier} · N° ${career.profile.number}`, size - 210, 462, 420)
  // Plus beau titre gagné en ligne, sous le niveau.
  const best = bestAward(career.awards)
  if (best) { const b = awardBadge(best); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px "Barlow Condensed"'; ctx.fillText(`${b.icon} ${b.title.toUpperCase()} · ${b.when.toUpperCase()}`, size - 210, 505, 420) }
  const verdict = match.result === 'win' ? bi('Victoire !', 'Victory!') : match.result === 'draw' ? bi('Match nul', 'Draw') : bi('Défaite', 'Defeat')
  ctx.fillStyle = match.result === 'win' ? '#ffd23f' : '#ffffff'; ctx.font = '96px "Permanent Marker"'
  ctx.fillText(verdict, size / 2, 590, size - 120)
  ctx.fillStyle = '#ffffff'; ctx.font = '150px Anton'
  ctx.fillText(`${match.goals} – ${match.conceded}`, size / 2, 740)
  ctx.font = 'bold 44px "Barlow Condensed"'; ctx.fillStyle = '#bfe3d6'
  ctx.fillText(`${match.teams[0].toUpperCase()}   ·   ${match.teams[1].toUpperCase()}`, size / 2, 840, size - 120)
  if (match.penalties) { ctx.font = 'bold 34px "Barlow Condensed"'; ctx.fillText(`${bi('Tirs au but', 'Penalties')} ${match.penalties[0]} – ${match.penalties[1]}`, size / 2, 885) }
  const stats = [[bi('Buts', 'Goals'), match.goals], [bi('Passes déc.', 'Assists'), match.assists], ['Combos', match.combos], ['XP', '+' + match.xp]] as const
  stats.forEach(([label, value], i) => {
    const x = 150 + i * 260
    ctx.fillStyle = '#00000044'; ctx.fillRect(x - 110, 925, 220, 90)
    ctx.fillStyle = '#ffd23f'; ctx.font = '48px Anton'; ctx.fillText(String(value), x, 958)
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px "Barlow Condensed"'; ctx.fillText(label.toUpperCase(), x, 997)
  })
  const date = new Date(match.day + 'T12:00:00').toLocaleDateString(english ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  ctx.fillStyle = '#ffffffcc'; ctx.font = 'bold 28px "Barlow Condensed"'
  ctx.fillText(`${modeName(match.mode).toUpperCase()} · ${date.toUpperCase()} · ${new URL(SITE_URL).host}`, size / 2, 1045, size - 80)
  return c
}

/** Partage la carte : menu natif si possible, sinon image enregistrée. Renvoie la méthode utilisée. */
export async function shareCard(career: Career, match: HistoryEntry): Promise<'share' | 'download' | 'cancel'> {
  const canvas = await drawCard(career, match)
  const blob = await new Promise<Blob | null>(ok => canvas.toBlob(ok, 'image/png'))
  if (!blob) return 'cancel'
  const name = `Petit-Poto-${match.day}.png`
  const file = new File([blob], name, { type: 'image/png' })
  const text = bi(`${match.goals}-${match.conceded} sur Petit Poto ! Viens me défier : ${SITE_URL}`, `${match.goals}-${match.conceded} on Petit Poto! Come and challenge me: ${SITE_URL}`)
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return 'share' } catch { return 'cancel' }
  }
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 4000)
  return 'download'
}

/** Lien de partage WhatsApp avec le score et l'adresse du jeu. */
export const whatsappLink = (match: HistoryEntry) =>
  'https://wa.me/?text=' + encodeURIComponent(bi(`J'ai fait ${match.goals}-${match.conceded} sur Petit Poto ! Viens me défier : ${SITE_URL}`,
    `I just went ${match.goals}-${match.conceded} on Petit Poto! Come and challenge me: ${SITE_URL}`))
