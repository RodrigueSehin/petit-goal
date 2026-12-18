// Le serveur démarre exclusivement quand ce fichier est exécuté directement.
// Le jeu reste autonome. Un téléphone reçoit une unique copie de la page HTML.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { createServer } from 'node:http'
import { isIPv4 } from 'node:net'
import { networkInterfaces } from 'node:os'
import QRCode from 'qrcode'

const page = new URL('../portable/Petit-Goal.html', import.meta.url)
export const lifetime = 15 * 60 * 1000

export function privateAddress(ip) {
  if (!isIPv4(ip)) return false
  const [a, b] = ip.split('.').map(Number)
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
}

// Les libellés système peuvent changer de langue. Ne jamais présumer que la
// première carte en0 correspond au Wi-Fi, notamment sur un Mac avec Ethernet.
export function wifiPorts(list) {
  return [...list.matchAll(/:[ \t]*(?:wi[-‐‑ ]?fi|airport)[ \t]*\r?\n[^:\r\n]+:[ \t]*(en\d+)[ \t]*\r?$/gim)]
    .map(match => match[1])
}

export function wifiNetwork(ports, interfaces) {
  for (const device of ports) {
    for (const info of interfaces[device] ?? []) {
      if (info.family !== 'IPv4' || info.internal || !privateAddress(info.address)) continue
      const prefix = Number(info.cidr?.split('/')[1])
      if (!Number.isInteger(prefix) || prefix < 8 || prefix > 30) continue
      return { device, host: info.address, prefix }
    }
  }
  return null
}

export function macWifi() {
  if (process.platform !== 'darwin') throw new Error('Le lanceur Wi-Fi est prévu pour macOS.')
  let hardware
  try {
    hardware = execFileSync('/usr/sbin/networksetup', ['-listallhardwareports'], {
      encoding: 'utf8', timeout: 3500, stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    throw new Error('Impossible d’identifier la carte Wi-Fi de ce Mac.')
  }
  const ports = wifiPorts(hardware)
  if (!ports.length) throw new Error('Carte Wi-Fi introuvable. Vérifie que le Wi-Fi est activé sur le Mac.')
  const network = wifiNetwork(ports, networkInterfaces())
  if (!network) throw new Error('Aucune IPv4 privée sur le Wi-Fi. Connecte le Mac au même Wi-Fi privé que le téléphone.')
  return network
}

export function subnet(ip, prefix) {
  const bits = ip.split('.').reduce((acc, part) => (acc << 8) | Number(part), 0)
  return bits >>> (32 - prefix)
}

export function makeTicket() {
  return '/p/' + randomBytes(18).toString('base64url')
}

export async function terminalQR(url) {
  return QRCode.toString(url, { type: 'terminal', small: true, errorCorrectionLevel: 'M' })
}

export function isGame(html) {
  return html.includes('<title>Petit Goal') && html.includes('window.__pg')
}

export async function readPage() {
  let file
  try {
    file = await open(page, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    if (!(await file.stat()).isFile()) throw new Error()
    const html = await file.readFile()
    if (!isGame(html)) throw new Error()
    return html
  } catch {
    throw new Error('Page autonome introuvable ou invalide. Depuis le projet, lance npm run portable.')
  } finally {
    await file?.close()
  }
}

// Le chemin reçu n’entre jamais dans un appel au système de fichiers.
export function responder({ host, prefix, ticket, expires, html }) {
  return (req, res) => {
    const { remoteAddress, localAddress, localPort } = req.socket
    const allowed = Date.now() < expires && req.url === ticket &&
      (req.method === 'GET' || req.method === 'HEAD') &&
      localAddress === host && req.headers.host === host + ':' + localPort &&
      privateAddress(remoteAddress) && subnet(remoteAddress, prefix) === subnet(host, prefix)
    if (!allowed) {
      res.writeHead(404, { 'Cache-Control': 'no-store', Connection: 'close' })
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.byteLength,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      Connection: 'close',
    })
    res.end(req.method === 'HEAD' ? undefined : html)
  }
}

async function main() {
  const html = await readPage()
  const network = macWifi()
  const ticket = makeTicket()
  const expires = Date.now() + lifetime
  const server = createServer({ requestTimeout: 12_000, headersTimeout: 8_000 },
    responder({ ...network, ticket, expires, html }))
  server.maxConnections = 8
  // Port choisi par le système sur cette seule adresse IPv4 privée.
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen({ host: network.host, port: 0, exclusive: true }, () => {
      server.off('error', reject)
      resolve()
    })
  })
  const address = server.address()
  const url = 'http://' + network.host + ':' + address.port + ticket
  let stopped = false
  const stop = message => {
    if (stopped) return
    stopped = true
    clearTimeout(timeout)
    clearInterval(check)
    server.close()
    server.closeAllConnections()
    console.log('\n' + message)
  }
  const timeout = setTimeout(() => stop('Lien expiré. Partage arrêté.'), lifetime)
  const check = setInterval(() => {
    let current
    try {
      current = wifiNetwork([network.device], networkInterfaces())
    } catch {
      stop('Impossible de vérifier le Wi-Fi. Partage arrêté.')
      return
    }
    if (current?.host !== network.host || current?.prefix !== network.prefix) {
      stop('Le Wi-Fi a changé. Relance le partage si besoin.')
    }
  }, 5000)
  server.once('error', () => {
    stop('Erreur de connexion. Partage arrêté.')
    process.exitCode = 1
  })
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => stop('Partage arrêté.'))
  }
  try {
    console.log('\nConnecte ton téléphone au même Wi-Fi privé et scanne ce code.\n')
    console.log(await terminalQR(url))
    console.log(url)
    console.log('\nLien HTTP local valable 15 minutes, à garder privé.')
    console.log('Laisse ce Terminal ouvert pendant le chargement. Ctrl + C arrête le partage.')
  } catch {
    stop('Impossible de générer le code QR. Partage arrêté.')
    process.exitCode = 1
  }
}

if (import.meta.main) {
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
