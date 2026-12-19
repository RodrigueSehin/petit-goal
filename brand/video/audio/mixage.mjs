// Depuis le dépôt : node --experimental-strip-types brand/video/audio/mixage.mjs
// FFmpeg en local suffit pour décoder les tribunes, exporter et vérifier le master.
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {score} from './musique.mjs'
import {field} from './terrain.mjs'
import {plans,track,rate,length,sample,amp} from './synth.mjs'

const dir=fileURLToPath(new URL('.',import.meta.url))
const master=dir+'master.wav'
const ff=(args,input)=>{
  const run=spawnSync('ffmpeg',['-nostdin','-hide_banner','-nostats',...args],{input,maxBuffer:32000000})
  if(run.status!==0)throw Error(run.stderr.toString())
  return run
}
const pcm=['-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0']
function measure(source){
  const stream=typeof source!=='string'
  const args=stream?(source instanceof Float32Array?pcm:['-i','pipe:0']):['-i',source]
  const log=ff([...args,'-af','loudnorm=I=-14:TP=-1:LRA=11:print_format=json','-f','null','-'],stream?source:undefined).stderr.toString()
  const {input_i,input_tp,input_lra}=JSON.parse(log.slice(log.lastIndexOf('{'),log.lastIndexOf('}')+1))
  return {i:+input_i,tp:+input_tp,lra:+input_lra}
}
// Pondération K à 48 kHz, énergie sur la totalité du plan. Pas de porte
// relative qui exclurait les blancs entre deux appuis ou entre deux accords.
function weighted(input){
  const output=track()
  for(let ch=0;ch<=1;ch++){
    let s1=0,s2=0,h1=0,h2=0
    for(let i=ch;i<output.length;i+=2){
      const x=input[i]+1.69065929318241*s1-.73248077421585*s2
      const y=1.53512485958697*x-2.69169618940638*s1+1.19839281085285*s2
      s2=s1;s1=x
      const z=y+1.99004745483398*h1-.99007225036621*h2
      output[i]=z-2*h1+h2
      h2=h1;h1=z
    }
  }
  return output
}
function level(input,plan){
  const a=sample(plan.start),b=sample(plan.end)
  let sum=0
  for(let i=a*2;i<2*b;i++)sum+=input[i]*input[i]
  return 10*Math.log10(sum/(b-a))-.691
}
// Compresseur stéréo à anticipation. Le maximum glissant se calcule avant le gain.
// En sortie du mix, le même gain de protection est reporté sur les deux pistes
// pour contrôler leur écart après limitation, en conservant leur somme exacte.
function dynamics(bus,ceiling,ratio,advance,release){
  const look=sample(advance), envelope=new Float32Array(length)
  const threshold=amp(ceiling),fall=1-Math.exp(-1/sample(release))
  let gain=1
  for(let i=0;i<length;i++){
    const peak=Math.max(Math.abs(bus[2*i]),Math.abs(bus[2*i+1]))
    const bound=(threshold/peak)**(1-1/ratio)
    gain=Math.min(bound,gain+fall*(1-gain))
    envelope[i]=gain
  }
  for(let i=length-2;i>=0;i--)envelope[i]=Math.min(envelope[i],envelope[i+1]+1/look)
  return envelope
}
function apply(a,g){
  const out=track()
  for(let i=0;i<length;i++){
    out[2*i]=a[2*i]*g[i];out[2*i+1]=a[2*i+1]*g[i]
  }
  return out
}
// Objectifs d'énergie des deux pistes. Pendant l'action, la musique suit les
// effets à −9 dB. Sur les écrans et la signature elle reprend la mélodie.
const targets={
  elan:-13.4,match:-15.8,volee:-13.6,geste:-15.3,tacle:-14.6,
  triangle:-13.5,tonnerre:-12.9,thierry:-14.7,peno:-13.6,
  douala:-15.6,paris:-15.3,rio:-15,ambre:-13.4,soir:-13.5
}
const bookends={
  menu:[null,-16.4],cour:[-21,-17.2],wifi:[-21,-17.2],dos:[-12.6,null],filet:[-22,null],
  'impact-a':[-12.3,null],'impact-b':[-14.1,null],'impact-c':[-13.3,null],
  but:[-16,-12.65],trio:[-26,-14.5],logo:[null,-15]
}
const {effects,crowd}=field()
const comp=dynamics(effects,-21,3,.0023,.054)
const fx=apply(effects,comp)
const song=score(), music=apply(song,dynamics(song,-5,2,.0024,.07))
const kFx=weighted(fx),kMusic=weighted(music)
const goals=plans.map(p=>{
  const action=targets[p.id]
  const [e,m]=bookends[p.id]??[action,action-9]
  return {e:e==null?1:amp(e-level(kFx,p)),m:m==null?1:amp(m-level(kMusic,p))}
})
function ride(bus){
  const g=new Float32Array(length)
  let last=goals[0][bus]
  plans.forEach((p,i)=>{
    const a=sample(p.start),b=sample(p.end),target=goals[i][bus]
    // Changement de fader sur les 12 ms juste avant le raccord.
    const w=sample(.012)
    for(let j=0;j<w&&a>=w;j++)g[a-w+j]=last+(target-last)*(.5-.5*Math.cos(Math.PI*j/w))
    g.fill(target,a,b)
    last=target
  })
  return g
}
function mix(trim){
  const fe=ride('e'),fm=ride('m')
  const a=apply(fx,fe),b=apply(music,fm),sum=track()
  const gain=amp(trim)
  for(let i=0;i<sum.length;i++)sum[i]=(a[i]+b[i])*gain
  const envelope=dynamics(sum,-2.47,Infinity,.004,.072)
  const output=apply(sum,envelope)
  for(let i=0;i<length;i++)envelope[i]*=gain
  const crowdTrack=apply(apply(apply(crowd,comp),fe),envelope)
  const aa=weighted(apply(a,envelope)),bb=weighted(apply(b,envelope))
  const shots=plans.map(p=>({id:p.id,e:level(aa,p),m:level(bb,p)}))
  return {output,shots,crowdTrack}
}
let trim=0
for(let i=0;i<4;i++){
  const {output,shots}=mix(trim)
  const stats=measure(output)
  console.log('Passe',i+1,'loudnorm',stats)
  if(i>1&&Math.abs(stats.i+14)<.025)break
  trim+=(-14-stats.i)*1.14
  // La protection des crêtes retire plus d'énergie aux frappes qu'à l'orchestre.
  // Réajuster la musique par plan pour retrouver les 9 dB après cette étape.
  shots.forEach(({id,e,m},i)=>{if(id in targets)goals[i].m*=amp(e-m-9)})
}
const {output,shots,crowdTrack}=mix(trim)
if(!output.every(Number.isFinite)||output.length!==2*29*rate)throw Error('Rendu incomplet')
function clip(bus,start,end){
  return bus.subarray(sample(start)*2,sample(end)*2)
}
for(const p of plans){
  if(!['douala','paris','rio','soir'].includes(p.id)&&clip(crowdTrack,p.start,p.end).some(Boolean))
    throw Error('Public hors champ à '+p.start)
}
if(clip(music,21.8,23.5).some(Boolean))throw Error('Interruption musicale incomplète')
const rms=(start,end)=>{
  const a=clip(output,start,end)
  return 10*Math.log10(a.reduce((sum,x)=>sum+x*x,0)/a.length)
}
const breath=rms(22.32,22.8),blows=rms(22.8,23.5),card=rms(23.5,24.8)
if(!Number.isFinite(breath)||Math.min(blows,card)-breath<12)throw Error('Respiration insuffisante')
ff(['-y',...pcm,'-c:a','pcm_s24le','-map_metadata','-1',master],output)
const aac=ff(['-i',master,'-c:a','aac','-b:a','256k','-f','adts','pipe:1']).stdout
const wav=measure(master),test=measure(aac),stands=measure(crowdTrack)
const action=shots.filter(p=>p.id in targets)
console.table(action.map(({id,e,m})=>({id,effets:e.toFixed(2),musique:m.toFixed(2),ecart:(e-m).toFixed(2)})))
console.log({wav,test,stands})
if([wav,test].some(s=>Math.abs(s.i+14)>.25||s.tp> -1)||stands.tp>=-1)throw Error('Niveaux à vérifier')
if(action.some(({e,m})=>Math.abs(e-m-9)>1))throw Error('Écart de mixage à vérifier')
const num=x=>x.toFixed(2).replace('.',',').replace('-','−')
const row=(name,{i,tp,lra})=>'| '+name+' | '+num(i)+' | '+num(tp)+' | '+num(lra)+' |'
writeFileSync(dir+'mesures.md',[
 '# Le quartier s’allume · bande-son',
 '',
 'Depuis la racine du jeu, lancer `node --experimental-strip-types brand/video/audio/mixage.mjs` avec Node 22.22 et FFmpeg. Le rendu stéréo dure 29 s, soit 1 392 000 échantillons par canal à 48 kHz.',
 '',
 '## Mesures FFmpeg',
 '',
 'Valeurs d’entrée du filtre `loudnorm=I=-14:TP=-1:LRA=11:print_format=json`. Le test AAC réencode le WAV à 256 kbit/s et mesure le signal décodé. Les MP4 finaux font l’objet d’une mesure distincte.',
 '',
 '| Piste | LUFS intégrés | Crête vraie (dBTP) | LRA (LU) |',
 '|---|---:|---:|---:|',
 row('Master WAV 24 bits',wav),row('Essai AAC',test),row('Tribunes isolées après mixage',stands),
 '',
 '## Écart entre les pistes',
 '',
 'Énergie moyenne stéréo pondérée K sur toute la durée de chaque plan d’action, sans porte, après application du gain commun du limiteur. Les colonnes indiquent le niveau de chaque piste et leur différence.',
 '',
 '| Plan | Effets et public (dB) | Musique (dB) | Écart (dB) |',
 '|---|---:|---:|---:|',
 ...action.map(({id,e,m})=>'| '+id+' | '+num(e)+' | '+num(m)+' | '+num(e-m)+' |'),
 '',
 'L’orchestre se tait de 21,8 à 23,5 s. Après le claquement du filet, seul le souffle passe de 22,32 à 22,80 s, soit un temps à 125 BPM. Les trois impacts précèdent la reprise sur BUT ! à 23,5 s. L’accord final en mi et les quatre notes du stade accompagnent le logo et l’adresse du jeu.',
 '',
 'Le niveau RMS du souffle est de '+num(breath)+' dBFS, celui des impacts de '+num(blows)+' dBFS et celui de la carte de '+num(card)+' dBFS. Mesure sur chaque segment entier du mixage stéréo, sans pondération.',
 '',
 'Les rapports 1, 1,25, 1,5 et 2 sont ceux de `Sound.jingle` sur la fondamentale de Biyem-Assi à 330 Hz. La basse, les cordes, les percussions, les cuivres, les traits et les volets sont synthétisés localement. La pulsation varie de 120 à 126,32 BPM pour accompagner les coupes. La mélodie ponctue les choix du menu, silencieux dans le jeu.',
 '',
 'Le terrain reprend `src/sound.ts`, les signaux du catalogue des spéciales et les bruits de circulation. Les seules voix sont les chœurs et prises du jeu dans les plans de Douala, Paris, Rio et du soir à Biyem-Assi. Aucune banque de sons ni musique extérieure.',
 ''
].join('\n'))
