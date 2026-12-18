import {Match} from '../src/match.ts'
import {writeFileSync} from 'node:fs'
const table=['cas,série,x,z,vitesse,distance_initiale_joueur,distance_ligne,distance_initiale_enfant,intervenant,durée']
for(const kind of ['proches','loin'])for(let n=0;n<10;n++){
 const m=new Match({difficulty:1,control:'team',rule:'timed',seed:1017+n*151231,stadium:'biyem'})
 const x=-6+n*1.2,edge=n%2?1:-1,z=edge*(kind==='proches'?12.18:16.48)
 Object.assign(m.players[0],{x,z:edge*11.1})
 Object.assign(m.ball,{x,z,y:.18,vx:0,vz:edge*(kind==='proches'?1.4:12),vy:0})
 m.out('throw',0,true)
 const dist=p=>Math.hypot(p.x-x,p.z-z), r=m.retrieval
 table.push([n+1,kind,x,z,Math.abs(m.ball.vz),dist(m.players[m.restartPlayer]),Math.abs(z)-12,dist(m.attendants[r.child]),r.self?'joueur':'enfant',r.duration].map(k=>typeof k==='number'?k.toFixed(3):k).join(','))
}
writeFileSync('docs/sorties-'+process.argv[2]+'.csv',table.join('\n')+'\n')