// Depuis Petit Poto : node scripts/verif-video.mjs (ffprobe et ffmpeg dans le PATH).
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

if(process.argv.includes('--gameplay')){
  await import('./tournage/verif8.mjs')
  process.exit(0)
}

const dossier = join(import.meta.dirname, '..', 'brand', 'video')
const planches = join(dossier, 'planches')
const { fps, frames, shots, physics } = JSON.parse(readFileSync(join(dossier, 'plans.json'), 'utf8'))
const logo = shots.find(p => p.id === 'logo').from
const affiche = 1450
const formats = { '16x9': [1920, 1080], '9x16': [1080, 1920] }
const erreurs = []

if (fps !== 60 || frames !== 1740 || shots.at(-1).to !== frames ||
    shots.some((p, i) => p.from !== (shots[i - 1]?.to ?? 0) ||
      p.to - p.from !== p.frames || p.frames < 1 ||
      !Object.keys(formats).every(f => p.formats.includes(f)))) {
  throw Error('Découpage incohérent dans plans.json')
}

function executer(outil, args) {
  const resultat = spawnSync(outil, args, { maxBuffer: 96 * 1024 ** 2 })
  if (resultat.error) throw resultat.error
  if (resultat.status !== 0) throw Error(outil + ' ' + resultat.stderr.toString().slice(-1500))
  return resultat
}

// Lire les boîtes ISO BMFF de premier niveau. Le mot « moov » peut aussi figurer dans les données.
function faststart(fichier) {
  const octets = readFileSync(fichier)
  let indexPresent = false
  for (let i = 0; i + 8 <= octets.length;) {
    const type = octets.toString('ascii', i + 4, i + 8)
    if (type === 'moov') indexPresent = true
    if (type === 'mdat') return indexPresent
    let taille = octets.readUInt32BE(i)
    if (taille === 1) taille = Number(octets.readBigUInt64BE(i + 8))
    if (taille < 8) break
    i += taille
  }
  return false
}

function cadence(valeur) {
  const [a, b] = valeur.split('/').map(Number)
  return a / b
}

function intervalles(journal, cle, fin) {
  const liste = []
  const motif = new RegExp('lavfi[.]' + cle + '_(start|end)=([0-9.e+-]+)', 'g')
  for (const [, evenement, date] of journal.matchAll(motif)) {
    const image = Math.round(Number(date) * fps)
    // FFmpeg laisse ouvert le dernier intervalle si le défaut persiste jusqu'à la fin.
    if (evenement === 'start') liste.push({ debut: image, fin })
    else liste.at(-1).fin = image
  }
  return liste
}

function coupes(scores) {
  const seuil = 0.15
  const tolerance = 6
  const prevues = shots.slice(1).map(p => p.from)
  // Le sous-menu Wi-Fi s'ouvre et se ferme dans une même prise au clavier.
  // Conserver ces changements d'écran à part, au pas de simulation indiqué dans plans.json.
  const menu = shots.find(p => p.id === 'menu')
  const touches = menu.inputs.filter(([, , touche]) => /Entrée|Échap/.test(touche))
    .map(([pas]) => menu.from + Math.round(pas * fps / physics))
  const absentes = [], releve = [], supplementaires = [], navigation = []
  const pics = scores.map((score, image) => ({ image, score }))
    .filter(p => p.score >= seuil).sort((a, b) => b.score - a.score)
  // Un volet ou un flash peut produire plusieurs pics pour une seule coupe.
  for (const attendue of prevues) {
    const pic = pics.find(p => Math.abs(p.image - attendue) <= tolerance &&
      !releve.some(c => c.image === p.image))
    if (pic) releve.push({ attendue, ...pic })
    else absentes.push(attendue)
  }
  for (const pic of pics) {
    if (prevues.some(n => Math.abs(pic.image - n) <= tolerance)) continue
    if (touches.includes(pic.image)) {
      navigation.push(pic)
      continue
    }
    if (!supplementaires.some(p => Math.abs(pic.image - p.image) <= tolerance)) supplementaires.push(pic)
  }
  supplementaires.sort((a, b) => a.image - b.image)
  return { seuil, tolerance, prevues: prevues.length, detectees: releve.length + supplementaires.length,
    releve, absentes, supplementaires, navigation }
}

function reparties(plan, nombre) {
  return Array.from({ length: nombre }, (_, i) => plan.from + Math.round(i * (plan.frames - 1) / (nombre - 1)))
}

async function extraire(fichier, format, verifier) {
  const vertical = format === '9x16'
  const [width, height] = vertical ? [375, 667] : [512, 288]
  const colonnes = vertical ? 5 : 3
  const finale = shots.map(p => p.id === 'but' ? affiche :
    p.from + Math.floor(p.frames * (p.id === 'logo' ? 0.75 : 0.5)))
  const habillage = shots.filter(p => p.source === 'montage')
    .map(p => ({ id: p.id, indices: reparties(p, vertical ? 10 : 9) }))
  const indices = [...new Set([...finale, ...habillage.flatMap(p => p.indices)])].sort((a, b) => a - b)
  // Détection pleine résolution sur toutes les images avant la réduction des seules vignettes.
  const filtres = [
    'blackdetect=d=0', 'freezedetect=n=-60dB:d=0.5', "select='gte(scene,0)'", 'metadata=mode=print',
    "select='" + indices.map(i => 'eq(n,' + i + ')').join('+') + "'",
    'scale=' + width + ':' + height + ':flags=lanczos', 'format=rgb24'
  ]
  const { stdout, stderr } = executer('ffmpeg', ['-nostdin', '-hide_banner', '-nostats', '-xerror',
    '-i', fichier, '-map', '0:v:0', '-vf', filtres.join(','), '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'])
  const journal = stderr.toString()
  const scores = Array.from(journal.matchAll(/lavfi\.scene_score=([0-9.]+)/g), m => Number(m[1]))
  const noirs = intervalles(journal, 'black', scores.length)
  const gels = intervalles(journal, 'freezedetect[.]freeze', scores.length)
  const transitions = coupes(scores)
  verifier(scores.length === frames, 'nombre d’images décodées')
  verifier(noirs.every(p => p.fin - p.debut <= 0.15 * fps), 'noir de plus de 0,15 s')
  verifier(gels.every(p => Math.min(logo, p.fin) - p.debut <= 0.5 * fps), 'gel de plus de 0,5 s avant le logo')
  verifier(transitions.absentes.length <= 2 && transitions.supplementaires.length <= 2, 'coupes hors tolérance')

  const taille = width * height * 3
  if (stdout.length !== taille * indices.length) throw Error('Vignettes incomplètes')
  const images = new Map(indices.map((n, i) => [n, stdout.subarray(i * taille, (i + 1) * taille)]))
  async function planche(nom, selection, cols, guides = false) {
    const calques = []
    for (const [i, n] of selection.entries()) {
      const position = { left: (i % cols) * width, top: Math.floor(i / cols) * height }
      calques.push({ input: images.get(n), raw: { width, height, channels: 3 }, ...position })
      if (guides) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1080 1920">
          <path fill="#031724" fill-opacity=".55" fill-rule="evenodd" d="M0 0H1080V1920H0Z M60 220H1020V1540H60Z"/>
          <rect x="60" y="220" width="960" height="1320" fill="none" stroke="#00ffda" stroke-width="5"/>
        </svg>`
        calques.push({ input: Buffer.from(svg), ...position })
      }
    }
    await sharp({ create: { width: width * cols, height: height * Math.ceil(selection.length / cols),
      channels: 3, background: '#052e38' } }).composite(calques)
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(join(planches, nom + '.jpg'))
  }
  mkdirSync(join(planches, format), { recursive: true })
  await planche('finale-' + format, finale, 5)
  if (vertical) await planche('zones-sures-9x16', finale, 5, true)
  for (const p of habillage) await planche(join(format, p.id), p.indices, colonnes)
  const { stdout: poster } = executer('ffmpeg', ['-v', 'error', '-i', fichier, '-map', '0:v:0',
    '-vf', "select='eq(n," + affiche + ")'", '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-'])
  await sharp(poster).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(join(dossier, 'poster-' + format + '.jpg'))
  return { images: scores.length, noirs, gels, coupes: transitions, affiche, vignettes: finale }
}

async function controler(format, [largeur, hauteur]) {
  const verifier = (ok, libelle) => { if (!ok) erreurs.push(format + ' · ' + libelle) }
  const nom = 'petit-goal-presentation-' + format + '.mp4'
  const fichier = join(dossier, nom)
  const info = JSON.parse(executer('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', fichier]).stdout)
  const video = info.streams.find(s => s.codec_type === 'video')
  const audio = info.streams.find(s => s.codec_type === 'audio')
  if (!video || !audio) throw Error('Piste vidéo ou audio absente')
  const duree = Number(info.format.duration)
  const octets = Number(info.format.size)
  const rapide = faststart(fichier)
  verifier(duree >= 28 && duree <= 30 && Math.abs(duree - frames / fps) <= 1 / fps, 'durée')
  verifier(octets < 50_000_000, 'taille de 50 Mo ou plus')
  verifier(rapide, 'faststart absent')
  verifier(video.width === largeur && video.height === hauteur, 'dimensions')
  verifier(cadence(video.r_frame_rate) === fps && cadence(video.avg_frame_rate) === fps, 'cadence')
  verifier(video.codec_name === 'h264' && video.profile === 'High' && video.pix_fmt === 'yuv420p', 'H.264 High yuv420p')
  verifier(audio.codec_name === 'aac' && Number(audio.sample_rate) === 48000, 'AAC 48 kHz')

  const journal = executer('ffmpeg', ['-nostdin', '-hide_banner', '-nostats', '-xerror', '-i', fichier,
    '-map', '0:a:0', '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-']).stderr.toString()
  const mesure = JSON.parse(journal.match(/\{\s*"input_i"[^}]+\}/)?.[0] ?? '{}')
  const lufs = Number(mesure.input_i), dbtp = Number(mesure.input_tp)
  verifier(Math.abs(lufs + 14) <= 1, 'niveau intégré hors cible')
  verifier(Number.isFinite(dbtp) && dbtp <= -1, 'crête vraie hors cible')
  return { nom, duree, octets, faststart: rapide, largeur: video.width, hauteur: video.height,
    codec: video.codec_name, profil: video.profile, pixels: video.pix_fmt, cadence: cadence(video.avg_frame_rate),
    audio: audio.codec_name, hz: Number(audio.sample_rate), lufs, dbtp, ...await extraire(fichier, format, verifier) }
}

const videos = {}
for (const [format, taille] of Object.entries(formats)) {
  try {
    const v = videos[format] = await controler(format, taille)
    console.log(format, v.duree, 's ·', v.images, 'images ·', v.coupes.detectees, 'coupes ·', v.lufs, 'LUFS ·', v.dbtp, 'dBTP')
  } catch (e) {
    erreurs.push(format + ' · ' + e.message)
  }
}
if (Math.abs(videos['16x9']?.duree - videos['9x16']?.duree) > 1 / fps) erreurs.push('Durées différentes de plus d’une image')
const rapport = { conforme: erreurs.length === 0, erreurs, videos }
writeFileSync(join(dossier, 'controle.json'), JSON.stringify(rapport, null, 2) + '\n')
if (erreurs.length) {
  console.error(erreurs.join('\n'))
  process.exitCode = 1
}
