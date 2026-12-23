// Boutique en POTO COINS (plan produit, phase 4, première étape) : tout ce qui se débloque dans le jeu, au même
// endroit, avec le prix, un essai sans achat sur l'avatar et un achat en deux temps. Prix fixes, aucun tirage au
// sort, aucun achat réel, aucun avantage en match. Le jeu n'envoie rien : tout reste dans le navigateur.
import { bi } from '../i18n.ts'
import { bands, cutNames, dyes } from '../maracana/lookEditor.ts'
import { skinSwatch, type Look } from '../squads.ts'
import { avatarSvg } from './avatar.ts'
import { THEMES, shopItems, shopState, worn, type ShopItem } from './unlocks.ts'
import type { Career } from './store.ts'

/** L'essai en cours, l'article dont l'achat attend une confirmation, et le dernier message. */
export interface ShopView { tried: ShopItem | null; confirm: string | null; note: string }
export const freshShop = (): ShopView => ({ tried: null, confirm: null, note: '' })

const SECTIONS: [ShopItem['field'], () => string][] = [
  ['hair', () => bi('Coiffures', 'Hairstyles')], ['dye', () => bi('Couleurs de cheveux', 'Hair colours')], ['face', () => bi('Visages', 'Faces')],
  ['accessory', () => bi('Accessoires', 'Accessories')], ['band', () => bi('Couleurs de bandeau', 'Headband colours')], ['theme', () => bi('Thèmes de la carte de résultat', 'Result image themes')],
]

/** Nom de l'article et, s'il y en a une, sa pastille de couleur. */
export function describe(item: ShopItem): { label: string; color?: string; gradient?: string } {
  const v = String(item.value)
  if (item.field === 'hair') return { label: bi(...(cutNames[v] ?? [v, v])) }
  if (item.field === 'face') return { label: bi('Visage ', 'Face ') + v }
  if (item.field === 'accessory') return { label: bi('Bandeau', 'Headband') }
  if (item.field === 'dye') { const d = dyes.find(x => x[0] === v); return { label: d ? bi(d[1], d[2]) : v, color: v } }
  if (item.field === 'band') { const b = bands.find(x => x[0] === v); return { label: b ? bi(b[1], b[2]) : v, color: v } }
  const t = THEMES.find(x => x.id === v)
  return { label: t?.label() ?? v, gradient: t ? `linear-gradient(135deg,${t.colors[0]},${t.colors[1]},${t.colors[2] || '#e85d2a'})` : undefined }
}

const price = (n: number) => `${n} 🪙`

export function shopMarkup(career: Career, view: ShopView) {
  const tried = view.tried
  // L'essai change l'avatar sans rien enregistrer ; un thème d'image ne change pas l'avatar.
  const preview = { ...career.profile, look: tried && tried.field !== 'theme' ? { ...career.profile.look, [tried.field]: tried.value } as Look : career.profile.look }
  const head = `<div class="cdShopHead"><span class="cdShopFace">${avatarSvg(preview)}</span>
    <div><p class="cdCoins">${bi('Tes POTO COINS', 'Your POTO COINS')} : <b>${career.coins} 🪙</b></p>
      <p class="cdNote">${tried ? bi('Essai en cours : ', 'Trying: ') + `<b>${describe(tried).label}</b> · ` + bi('rien n’est acheté ni enregistré.', 'nothing is bought or saved.')
        : bi('Essaie un article sur ton avatar avant de l’acheter. Les POTO COINS se gagnent en jouant et avec les défis.', 'Try an item on your avatar before buying. POTO COINS are earned by playing and with challenges.')}</p>
      ${tried ? `<button data-shop="clear">${bi('Finir l’essai', 'Stop trying')}</button>` : ''}</div></div>
    ${view.note ? `<p class="cdOnlineNote" role="status">${view.note}</p>` : ''}`
  const sections = SECTIONS.map(([field, title]) => {
    const items = shopItems().filter(i => i.field === field)
    if (!items.length) return ''
    return `<h3>${title()}</h3><ul class="cdShop">${items.map(item => tile(career, view, item)).join('')}</ul>`
  }).join('')
  const rules = `<p class="cdNote">${bi('Prix fixes, affichés avant l’achat. Aucun tirage au sort, aucun achat avec de l’argent réel, et rien ici ne donne d’avantage en match.',
    'Fixed prices, shown before you buy. No random draws, no purchase with real money, and nothing here gives an advantage in a match.')}</p>`
  return head + sections + rules
}

function tile(career: Career, view: ShopView, item: ShopItem) {
  const { label, color, gradient } = describe(item), state = shopState(career, item), key = item.key
  const mark = color ? `<i class="cdSwatch" style="background:${color}"></i>` : gradient ? `<i class="cdSwatch wide" style="background:${gradient}"></i>`
    : item.field === 'face' ? `<i class="cdSwatch face" style="background:${skinSwatch(5)}">☺</i>` : `<i class="cdSwatch txt">${item.field === 'hair' ? '✂' : '★'}</i>`
  const need = item.coins !== undefined && state !== 'yours' ? Math.max(0, item.coins - career.coins) : 0
  const status = state === 'yours' ? (worn(career, item) ? bi('Porté', 'Worn') : bi('À toi', 'Yours'))
    : state === 'level' ? `🔒 ${bi('Niveau', 'Level')} ${item.level}`
    : state === 'poor' ? `${price(item.coins!)} · ${bi(`il te manque ${need}`, `${need} short`)}` : price(item.coins!)
  const act = (verb: string, text: string, cls = '') => `<button${cls ? ` class="${cls}"` : ''} data-shop="${verb}|${key}">${text}</button>`
  const buttons = state === 'yours' ? (worn(career, item) ? '' : act('wear', bi('Porter', 'Wear')))
    : state === 'level' ? act('try', view.tried?.key === key ? bi('En essai', 'Trying') : bi('Essayer', 'Try'))
    : view.confirm === key ? `${act('buy', bi('Confirmer', 'Confirm') + ' · ' + price(item.coins!), 'cdMain')}${act('cancel', bi('Annuler', 'Cancel'))}`
    : `${act('try', view.tried?.key === key ? bi('En essai', 'Trying') : bi('Essayer', 'Try'))}${state === 'buy' ? act('ask', bi('Acheter', 'Buy') + ' · ' + price(item.coins!)) : ''}`
  return `<li class="${state}${view.tried?.key === key ? ' tried' : ''}" data-item="${key}">${mark}<span><b>${label}</b><small>${status}</small></span><div>${buttons}</div></li>`
}
