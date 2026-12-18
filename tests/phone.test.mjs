import test from 'node:test'
import assert from 'node:assert/strict'
import { privateAddress, wifiPorts, wifiNetwork, makeTicket, responder, terminalQR, isGame, lifetime } from '../scripts/phone.mjs'

// Toutes les adresses et toutes les requêtes sont simulées. Aucun port ouvert.
const listing = `Hardware Port: Ethernet
Device: en0
Ethernet Address: xxx

Hardware Port: Wi-Fi
Device: en7
Ethernet Address: xxx

Hardware Port: Thunderbolt Bridge
Device: bridge0
Ethernet Address: xxx`
const record = (address, prefix = 24) => ({
  address, family: 'IPv4', cidr: address + '/' + prefix, internal: false,
})
const ip = '192.168.2.55'
const port = 43210
const host = ip + ':' + port
const ticket = makeTicket()
const html = Buffer.from('<title>Petit Goal · Football de quartier</title><script>window.__pg={}</script>')

test('Wi-Fi, le service ne choisit ni la première carte ni les adaptateurs VPN', () => {
  assert.deepEqual(wifiPorts(listing), ['en7'])
  assert.deepEqual(wifiPorts('Port matériel : Wi‑Fi\r\nAppareil : en2\r\n'), ['en2'])
  assert.deepEqual(wifiPorts('Hardware Port: AirPort\nDevice: en1'), ['en1'])
  assert.deepEqual(wifiPorts('Hardware Port: Ethernet\nDevice: en0'), [])
  const fake = {
    en0: [record('10.1.2.3')],
    utun1: [record('10.3.2.1')],
    en7: [{ family: 'IPv6', address: 'fe80::1' }, record('169.254.1.7'), record(ip)],
  }
  assert.deepEqual(wifiNetwork(wifiPorts(listing), fake), { device: 'en7', host: ip, prefix: 24 })
  delete fake.en7
  assert.equal(wifiNetwork(wifiPorts(listing), fake), null)
})

test('IPv4 Wi-Fi, seuls les trois espaces privés usuels sont admis', () => {
  for (const ip of ['10.0.0.2', '10.199.7.13', '172.16.0.1', '172.31.254.17', '192.168.5.4']) {
    assert.ok(privateAddress(ip))
  }
  for (const ip of ['172.15.0.2', '172.32.0.2', '192.169.5.4', '192.168.4.999', '0.0.0.0', '127.0.0.1',
    '169.254.1.2', '100.65.0.1', '203.0.113.15', '::1', 'fd00::1234', '']) {
    assert.equal(privateAddress(ip), false)
    assert.equal(wifiNetwork(['en0'], { en0: [record(ip)] }), null)
  }
  assert.equal(wifiNetwork(['en0'], { en0: [record(ip, 0)] }), null)
  assert.equal(wifiNetwork(['en0'], { en0: [{ ...record(ip), internal: true }] }), null)
})

function request({ method = 'GET', path = ticket, authority = host, remote = '192.168.2.20',
  local = ip, expires = Date.now() + lifetime, prefix = 24 } = {}) {
  const serve = responder({ host: ip, prefix, ticket, expires, html })
  const result = {}
  const req = { method, url: path, headers: { host: authority },
    socket: { remoteAddress: remote, localAddress: local, localPort: port } }
  serve(req, {
    writeHead(code, headers) { Object.assign(result, { code, headers }) },
    end(body) { result.body = body },
  })
  return result
}

test('GET renvoie uniquement le jeu embarqué, HEAD uniquement les en-têtes', () => {
  assert.ok(isGame(html))
  assert.equal(isGame(Buffer.from('')), false)
  assert.equal(isGame(Buffer.from('<title>Petit Goal</title>')), false)
  const get = request()
  assert.equal(get.code, 200)
  assert.deepEqual(get.body, html)
  assert.equal(get.headers['Content-Type'], 'text/html; charset=utf-8')
  assert.equal(get.headers['Cache-Control'], 'no-store')
  assert.equal(get.headers['Content-Length'], html.byteLength)
  const head = request({ method: 'HEAD' })
  assert.equal(head.code, 200)
  assert.equal(head.body, undefined)
})

test('une autre ressource, un autre réseau ou un lien expiré ne renvoient aucun contenu', () => {
  for (const options of [
    { method: 'POST' }, { method: 'OPTIONS' }, { path: '/' }, { path: '/favicon.ico' },
    { path: '/Petit-Goal.html' }, { path: ticket + '/' }, { path: ticket + '?source=qr' },
    { path: ticket + '/../README.md' }, { path: ticket + '%2f..%2f.env' },
    { path: makeTicket() }, { expires: Date.now() - 1 },
    { remote: '192.168.3.21' }, { remote: '127.0.0.1' }, { remote: '198.51.100.1' },
    { remote: '192.168.2.40', prefix: 28 }, { local: '0.0.0.0' },
    { authority: 'example.invalid:43210' }, { authority: ip + ':8888' },
  ]) {
    const result = request(options)
    assert.equal(result.code, 404)
    assert.equal(result.body, undefined)
  }
  assert.equal(request({ remote: '192.168.2.50', prefix: 28 }).code, 200)
})

test('code QR rendu localement, chemin différent à chaque lancement et durée limitée', async () => {
  assert.equal(lifetime, 900_000)
  assert.match(ticket, /^\/p\/[A-Za-z0-9_-]{24}$/)
  assert.notEqual(makeTicket(), ticket)
  const qr = await terminalQR('http://' + host + ticket)
  assert.ok(qr.split('\n').length > 10)
  assert.ok(qr.includes('█'))
})
