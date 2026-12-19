import {writeFileSync} from 'node:fs'
import {shots as a} from './rue8.mjs'
import {shots as b} from './speciales8.mjs'
import {shots as c} from './combos8.mjs'
import {shots as d} from './finale8.mjs'
import {squads} from '../../src/squads.ts'

const output='brand/video/gameplay/'
const alt=new Set('a07 a09 b04 b05 b08 c03 c07 d11'.split(' '))
const titles=[
  [240,330,'Street football.','right'],[780,870,'Skills.','right'],
  [1320,1410,'44 specials.','left'],[2280,2370,'Team plays.','right'],
  [2760,2880,'Keepers have powers too.','left'],[3240,3330,'10 stadiums.','left']
].map(([from,to,text,align])=>({from,to,text,align}))
const shots=[...a,...b,...c,...d,{id:'logo',section:'end',view:'logo',frames:120,
  reason:'Le ballon de l’emblème prend le relais de celui de la coupe. L’adresse reste visible jusqu’à la dernière image.'}]
let frames=0
const table=['# Petit Goal · Le foot de quartier, en plus grand','','Le premier numéro est inclus, le dernier est exclu. Une seconde vaut 60 images et la simulation tourne à 120 Hz. Les lettres A et B renvoient aux variantes de caméra du studio. Les coordonnées, graines, commandes et identifiants figurent dans plans.json.','','| Plan | Images | Secondes | Terrain | Clubs | Caméra | Intention |','|---|---|---|---|---|---|---|']
for(const s of shots){
  s.from=frames
  s.to=frames+=s.frames
  s.take=alt.has(s.id)?'B':'A'
  s.clubs=s.teams?.map(x=>squads[x].short)
  table.push('| '+[s.id,s.from+'–'+s.to,(s.from/60).toFixed(2)+'–'+(s.to/60).toFixed(2),s.stadium||'—',s.clubs?.join(' / ')||'—',s.view+' '+s.take,s.reason].join(' | ')+' |')
}
if(frames!==4080||shots.filter(s=>s.view==='game').length<shots.length/5)throw Error('Invalid cut')
table.push('','## Incrustations','',...titles.map(t=>'- '+t.from+'–'+t.to+' · '+t.text),
  '- 234–240 · noir sur le premier but','- 3538–3540 · éclair avant la finale',
  '- 3960–4080 · logo du jeu','- 3972–4080 · Play in your browser · petitgoal.lndev.me','')
const plan={fps:60,physics:120,frames,width:3840,height:2160,black:[234,240],flash:[3538,3540],titles,shots}
writeFileSync(output+'plans.json',JSON.stringify(plan,null,2)+'\n')
writeFileSync(output+'decoupage.md',table.join('\n'))
console.log(shots.length,frames,new Set(shots.map(s=>s.stadium).filter(Boolean)).size,'grounds',shots.filter(s=>s.take==='B').map(s=>s.id))
