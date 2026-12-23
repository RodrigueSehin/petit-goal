// Tableau de la mesure d'audience anonyme (plan produit, phase 0), lu dans Upstash.
// Usage : UPSTASH_REDIS_REST_URL=… UPSTASH_REDIS_REST_TOKEN=… node scripts/audience.mjs [jours]
// (les variables KV_REST_API_URL et KV_REST_API_TOKEN de Vercel conviennent aussi).
import {pathToFileURL} from 'node:url'
import {MODES, RETENTION} from '../server/metrics.mjs'

export function report(values, days) {
  const get = key => Number(values[key] ?? 0)
  const rows = days.map(day => {
    const starts = MODES.reduce((n, m) => n + get(`pg:m:${day}:start:${m}`), 0)
    const ends = MODES.reduce((n, m) => n + ['win', 'draw', 'loss'].reduce((k, r) => k + get(`pg:m:${day}:end:${m}:${r}`), 0), 0)
    const visits = get(`pg:m:${day}:visit`)
    return { day, visits, starts, ends, left: MODES.reduce((n, m) => n + get(`pg:m:${day}:left:${m}`), 0),
      perVisit: visits ? starts / visits : 0, completion: starts ? ends / starts : 0,
      share: get(`pg:m:${day}:share`), invite: get(`pg:m:${day}:invite`), online: get(`pg:m:${day}:online`), buy: get(`pg:m:${day}:buy`),
      retention: RETENTION.slice(1).map(n => get(`pg:r:${day}:0`) ? get(`pg:r:${day}:${n}`) / get(`pg:r:${day}:0`) : null) }
  })
  const pct = v => v === null ? '–' : Math.round(v * 100) + ' %'
  return ['| Jour | Visites | Matchs lancés | Terminés | Quittés | Matchs par visite | Taux terminés | Partages | Invitations | Profils en ligne | Achats boutique | J1 | J7 | J30 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...rows.map(r => `| ${r.day} | ${r.visits} | ${r.starts} | ${r.ends} | ${r.left} | ${r.perVisit.toFixed(2)} | ${pct(r.completion)} | ${r.share} | ${r.invite} | ${r.online} | ${r.buy} | ${r.retention.map(pct).join(' | ')} |`)].join('\n')
}

export function keysFor(days) {
  return days.flatMap(day => [`pg:m:${day}:visit`, `pg:m:${day}:share`, `pg:m:${day}:invite`, `pg:m:${day}:online`, `pg:m:${day}:buy`, ...RETENTION.map(n => `pg:r:${day}:${n}`),
    ...MODES.flatMap(m => [`pg:m:${day}:start:${m}`, `pg:m:${day}:left:${m}`, ...['win', 'draw', 'loss'].map(r => `pg:m:${day}:end:${m}:${r}`)])])
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  if (!url || !token) { console.error('Variables UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN manquantes.'); process.exit(1) }
  const count = Math.max(1, Math.min(60, Number(process.argv[2]) || 14))
  const days = Array.from({ length: count }, (_, i) => new Date(Date.now() - (count - 1 - i) * 86400000).toISOString().slice(0, 10))
  const keys = keysFor(days), values = {}
  for (let i = 0; i < keys.length; i += 200) {
    const part = keys.slice(i, i + 200)
    const response = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(['MGET', ...part]) })
    const { result } = await response.json()
    part.forEach((k, j) => { values[k] = result?.[j] })
  }
  console.log(report(values, days))
}
