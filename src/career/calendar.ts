// Calendrier des événements (plan produit, phase 3) : ce qui est en cours et ce qui arrive, calculé
// à partir des mêmes règles de dates que les classements du serveur (neon/lib/periods.mjs et cup.mjs).
// Tout est en temps universel, qui est aussi l'heure d'Abidjan toute l'année. Aucun serveur : le
// calendrier se déduit de la date, comme les défis du jour.
import { bi } from '../i18n.ts'

const HOUR = 3600e3, DAY = 24 * HOUR

export type EventKind = 'weekend' | 'cup' | 'kings' | 'season' | 'holiday'
export interface CalEvent {
  id: string
  kind: EventKind
  icon: string
  title: string
  note: string
  from: Date
  /** Fin de l'événement (exclue). */
  to: Date
}

const utc = (y: number, m: number, d = 1, h = 0) => new Date(Date.UTC(y, m, d, h))
const monthStart = (d: Date, shift = 0) => utc(d.getUTCFullYear(), d.getUTCMonth() + shift)

/** Tournoi du week-end : du vendredi 18 h au lundi 0 h (celui de la semaine du jour donné). */
export function weekendWindow(at: Date) {
  const monday = utc(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()).getTime() - ((at.getUTCDay() + 6) % 7) * DAY
  const friday = monday + 4 * DAY + 18 * HOUR
  return { from: new Date(friday), to: new Date(friday + 2 * DAY + 6 * HOUR) }
}

/** Les quatre tours de la Coupe d'Abidjan d'un mois (jours 1, 8, 15 et 22). */
export function cupRounds(month: Date) {
  const y = month.getUTCFullYear(), m = month.getUTCMonth(), days = [1, 8, 15, 22]
  return days.map((day, i) => ({ from: utc(y, m, day), to: i === 3 ? utc(y, m + 1) : utc(y, m, days[i + 1]) }))
}

/** Saison : le trimestre civil du jour donné. */
export function seasonWindow(at: Date) {
  const q = Math.floor(at.getUTCMonth() / 3), y = at.getUTCFullYear()
  return { number: q + 1, year: y, from: utc(y, q * 3), to: utc(y, q * 3 + 3) }
}

/** Événements en cours ou à venir dans les `horizon` jours, les plus proches d'abord. */
export function calendar(now = new Date(), horizon = 75, max = 9): CalEvent[] {
  const out: CalEvent[] = [], end = new Date(now.getTime() + horizon * DAY)
  const add = (e: CalEvent) => { if (e.to > now && e.from < end) out.push(e) }
  const names = [bi('Barrage', 'Play-off'), bi('Quarts de finale', 'Quarter-finals'), bi('Demi-finales', 'Semi-finals'), bi('Finale', 'Final')]
  const monthName = (d: Date) => d.toLocaleDateString(bi('fr-FR', 'en-GB'), { month: 'long', timeZone: 'UTC' })

  // Tournoi du week-end : celui de cette semaine et des suivantes.
  for (let k = -1; k * 7 * DAY < horizon * DAY; k++) {
    const w = weekendWindow(new Date(now.getTime() + k * 7 * DAY))
    add({ id: 'weekend-' + w.from.toISOString().slice(0, 10), kind: 'weekend', icon: '🔥', ...w,
      title: bi('Tournoi du week-end', 'Weekend tournament'),
      note: bi('Joue en ligne du vendredi 18 h au dimanche soir : le podium gagne un badge et un maillot.', 'Play online from Friday 6 pm to Sunday night: the podium wins a badge and a shirt.') })
  }
  for (let m = 0; m < 4; m++) {
    const month = monthStart(now, m), next = monthStart(now, m + 1)
    // Coupe d'Abidjan : un tour par semaine.
    cupRounds(month).forEach((r, i) => add({ id: `cup-${month.toISOString().slice(0, 7)}-${i}`, kind: 'cup', icon: '🏆', ...r,
      title: bi('Coupe d’Abidjan · ', 'Abidjan Cup · ') + names[i],
      note: bi('Les points des joueurs de chaque quartier décident la confrontation.', 'Each neighbourhood’s players decide the tie with their points.') }))
    // ROI DU QUARTIER : le mois entier compte, le roi est couronné à la fin.
    add({ id: 'kings-' + month.toISOString().slice(0, 7), kind: 'kings', icon: '👑', from: month, to: next,
      title: bi('ROI DU QUARTIER · ', 'NEIGHBOURHOOD KING · ') + monthName(month),
      note: bi('Le meilleur de chaque quartier (5 matchs minimum) est couronné à la fin du mois.', 'The best player of each neighbourhood (5 matches minimum) is crowned at month’s end.') })
  }
  // Saison en cours et suivante.
  for (let q = 0; q < 2; q++) {
    const s = seasonWindow(new Date(now.getTime() + q * 92 * DAY))
    add({ id: `season-${s.year}-${s.number}`, kind: 'season', icon: '📅', from: s.from, to: s.to,
      title: bi(`Saison ${s.number} · ${s.year}`, `Season ${s.number} · ${s.year}`),
      note: bi('Divisions Bronze à Légende : une nouvelle saison repart une division plus bas.', 'Bronze to Legend divisions: a new season restarts one division lower.') })
  }
  // Fêtes : repères du calendrier, jour entier.
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() + 1]) {
    add({ id: 'independence-' + year, kind: 'holiday', icon: '🇨🇮', from: utc(year, 7, 7), to: utc(year, 7, 8),
      title: bi('Fête de l’indépendance', 'Independence Day'), note: bi('7 août : la Côte d’Ivoire fête son indépendance.', '7 August: Côte d’Ivoire celebrates its independence.') })
    add({ id: 'christmas-' + year, kind: 'holiday', icon: '🎄', from: utc(year, 11, 25), to: utc(year, 11, 26),
      title: bi('Noël', 'Christmas'), note: bi('25 décembre : bonnes fêtes à tous les joueurs !', '25 December: happy holidays to all players!') })
  }
  const live = (e: CalEvent) => e.from <= now
  // En cours d'abord (ceux qui finissent le plus tôt), puis les prochains.
  const rank = (e: CalEvent) => live(e) ? 0 : 1
  const sorted = out.sort((a, b) => rank(a) - rank(b) || (live(a) ? a.to.getTime() - b.to.getTime() : a.from.getTime() - b.from.getTime()))
  // Le prochain événement de chaque sorte est toujours montré (sinon les fêtes seraient noyées par les
  // tours de coupe et les week-ends), puis la liste se complète dans l'ordre.
  const chosen = new Set<CalEvent>(), seen = new Set<EventKind>()
  for (const e of sorted) if (!seen.has(e.kind)) { seen.add(e.kind); chosen.add(e) }
  for (const e of sorted) if (chosen.size < max) chosen.add(e)
  return sorted.filter(e => chosen.has(e))
}

/** « En cours · fin dans 3 j », « Demain », « Dans 12 j ». */
export function when(e: CalEvent, now = new Date()) {
  const days = (t: Date) => Math.ceil((t.getTime() - now.getTime()) / DAY)
  if (e.from <= now) {
    const left = days(e.to)
    return bi('En cours', 'Live') + ' · ' + (left <= 1 ? bi('finit aujourd’hui', 'ends today') : bi(`fin dans ${left} j`, `ends in ${left} d`))
  }
  const to = days(e.from)
  return to <= 0 ? bi('Aujourd’hui', 'Today') : to === 1 ? bi('Demain', 'Tomorrow') : bi(`Dans ${to} j`, `In ${to} d`)
}

export function range(e: CalEvent) {
  const f = (d: Date) => d.toLocaleDateString(bi('fr-FR', 'en-GB'), { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const last = new Date(e.to.getTime() - 1)
  return f(e.from) === f(last) ? f(e.from) : `${f(e.from)} – ${f(last)}`
}
