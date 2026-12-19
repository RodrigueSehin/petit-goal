// « Le quartier s'allume » — composition originale pour la bande-annonce.
// La fondamentale vient du terrain, les quatre rapports et l'attaque du carillon
// de Sound.jingle. Sur le logo, les quatre notes retrouvent leurs 119 ms d'écart.
import {CHANTS} from '../../../src/stadiumAudio.ts'
import {track,play,room,grain,pulse,fade,sample,rand,tau,sin,exp,clamp} from './synth.mjs'
const root=CHANTS.biyem.chime, motif=[1,1.25,1.5,2]
const hz=n=>root*2**(n/12)
const kit=track(), harmony=track(), lead=track()

function kick(t,v=1){
  const click=grain(2400,1)
  play(kit,t,.36,v,0,s=>pulse(s,.001,.086)*
    (.61*Math.tanh(1.8*sin(tau*(53*s+2.65*(1-exp(-s/.013)))))+.42*click()*exp(-s/.01)))
}
function snare(t,v){
  const body=grain(1860,.72), wire=grain(5310,.89)
  play(kit,t,.22,v,.09,s=>pulse(s,.001,.045)*(.3*sin(tau*(188*s+.51*(1-exp(-s/.006))))+.76*body()+.27*wire()))
  for(let i=0;i<4;i++){
    const hand=grain(rand(985,1440),1.1)
    play(kit,t+rand(-.009,.014),.135,.49*v,rand(-.53,.53),s=>hand()*pulse(s,.0018,.022))
  }
}
function seedPod(t,v,pan,open){
  const dry=grain(open?7200:5850,1.7),fine=grain(9860,1.9)
  const ring=open?.048:.021
  play(kit,t,ring*6,v,pan,s=>pulse(s,.003,ring)*(.75*dry()+.53*fine()))
}
function handDrum(t,v,f,pan){
  const tap=grain(928,1.1)
  play(kit,t,.29,v,pan,s=>pulse(s,.0013,.059)*(
    .32*sin(tau*(s*f+.42*(1-exp(-s/.014))))+.17*sin(tau*f*s*1.505)*exp(-s/.026)+.68*tap()*exp(-s/.013)))
}
function bass(at,n,d,v){
  const f=hz(n)
  play(harmony,at,d+.06,.48*v,0,t=>{
    const x=tau*(t*f+.061*(1-exp(-t/.011))), pluck=exp(-t/.058)
    const tone=sin(x+.23*pluck*sin(x*2))+.43*sin(2*x)+.19*sin(3*x)+pluck*.12*sin(4*x)
    return Math.tanh(tone*1.39)*pulse(t,.004,.36)*clamp((d+.06-t)/.07)
  })
}
// Cordes pincées en contretemps. Les quatre cordes ne commencent jamais ensemble.
function chord(at,notes,v,long=false){
  notes.forEach((n,i)=>{
    const f=hz(n)*rand(.998,1.002), duration=long?.64:.185, pick=grain(2700,1.4)
    play(harmony,at+i*.0045,duration,v*.17,(i-1.5)*.29,t=>{
      const x=tau*f*t+.1*(1-exp(-t/.034))
      const a=sin(x+.66*exp(-t/.035)*sin(x*2.01))+.38*sin(x*2)+.19*sin(x*3.002)+.08*sin(x*5.01)
      return pulse(t,.002,long?.21:.061)*clamp((duration-t)/.043)*(a+1.17*pick()*exp(-t/.009))
    })
  })
}
function key(at,f,v,pan=0,tail=.16){
  for(const [lag,gain,x] of [[0,1,pan],[.177,.19,-.53],[.354,.09,.56]]){
    play(lead,at+lag,tail*4,.265*v*gain,x,t=>{
      const y=tau*f*t, attack=exp(-t/.036)
      const wood=sin(y+.46*attack*sin(y*3.01))+.21*attack*sin(4.02*y)+.095*sin(y*2)
      return pulse(t,.005,tail)*(wood+.13*sin(2.006*y))
    })
  }
}
function call(at,step,v,transpose=1){
  motif.forEach((r,i)=>key(at+i*step,transpose*r*root,v*(i===3?1.18:1),(i-1.5)*.16,i===3?.246:.122))
}
// Ensemble de cuivres court pour le retour du thème. Les harmoniques supérieurs
// s'ouvrent légèrement après la fondamentale et s'assombrissent en fin de tenue.
function horn(at,notes,d,v){
  notes.forEach((n,i)=>{
    const f=hz(n)*rand(.996,1.004)
    play(harmony,at+rand(0,.012),d,v*.125,(i-1.4)*.34,(t,x)=>{
      const a=Math.min(1,t/.04,(1-x)*4)
      const z=tau*f*(t-.0018*(1-exp(-t/.03)))+.054*sin(33*t)
      return a*(sin(z)+.51*sin(2*z)+a*(.35*sin(3*z)+.21*sin(4*z)+.14*sin(5*z)))
    })
  })
}
const E=[-5,0,4,11],A=[-7,-3,0,7],Cs=[-8,-5,0,4],Bs=[-5,-3,2,7],B=[-5,-1,2,5],Fs=[-7,-3,0,2]

// La durée d'une noire est définie par groupe de plans. Durées de 475 à 500 ms.
// Les anticipations de grosse caisse et le balancement des graines restent hors grille.
function phrase(start,end,beats,changes,weight=1,fill=false){
  const step=(end-start)/beats
  if(step<.46875-1e-8||step>.500001)throw Error('Tempo hors plage')
  const at=i=>start+i*step
  for(let b=0;b<beats-.02;b+=.25){
    const pulse=b%4, k=Math.round(4*pulse)
    const jitter=rand(-.004,.004)+(k%2?.011:0)
    if(k%2===0||weight>.77)seedPod(at(b)+jitter,[.29,.12,.4,.2][k%4]*weight,k%2?.35:-.27,k===6||k===14)
    if([0,6,8,11].includes(k))kick(at(b),weight*(k%8===0?.98:.68))
    if(k===4||k===12)snare(at(b)+.005,.79*weight)
    if([3,7,10,14,15].includes(k)){
      handDrum(at(b)+jitter,k===14?.68*weight:.44*weight,k===10?162:k===7?315:236,k%2?-.37:.38)
    }
  }
  for(let j=0;j<changes.length;j++){
    const [b,n,voicing]=changes[j], span=(changes[j+1]?.[0]??beats)-b
    bass(at(b),n,Math.min(.39,span*step*.7),.97)
    if(span>=1.5)bass(at(b+.76),n+12,.134,.59)
    if(span>=2)bass(at(b+1.5),n+7,.15,.74)
    if(span>=2.75)bass(at(b+2.26),n,.192,.78)
    if(span>=3.5)bass(at(b+3.04),n+12,.19,.64)
    for(const off of [.5,1.25,2.5,3.5])if(span-off>.15)chord(at(b+off),voicing,off%1===.5?.98:.65)
  }
  if(fill)for(let i=0;i<5;i++)handDrum(end-step*(5-i)/4,.58+.102*i,[304,290,233,195,143][i],(i-2)*.24)
}

// Appel, réponse du clavier et premier match en mi majeur.
phrase(0,1.2,2.5,[[0,-24,E]],.9)
call(.032,.119,.88)
phrase(1.2,3.2,4,[[0,-24,E],[2,-19,A]],.68)
call(1.2,.36,1.26)
key(2.365,hz(7),1);key(2.8,hz(4),1.18)
phrase(3.2,7.2,8,[[0,-24,E],[2,-19,A],[4,-27,Cs],[6,-29,Bs]],.78,true)
for(const [b,n] of [[0,0],[.75,4],[1.5,7],[2.5,12],[3.25,9],[4,7],[4.5,4],[5.25,0],[6,2],[6.75,7],[7,11]]){
  key(3.2+b*.5,hz(n),.84)
}
phrase(7.2,11,8,[[0,-24,E],[2,-19,A],[4,-22,Fs],[6,-29,B]],1,true)
call(7.2,.119,1.04)
call(8.15,.119,.93,2/3)
for(const i of [0,3,6])chord(9.1+i*.11875,i===6?B:Fs,1.13)
horn(10.05,B,.315,1.17)

// Dégagement au volet, réponse à deux voix sur les deux appareils.
phrase(11,16.3,11,[[0,-27,Cs],[3,-19,A],[6.25,-22,Fs],[8.5,-29,Bs]],.72,true)
call(11,.241,1.15,.75)
call(12.45,.12,1.02)
call(13.17,.12,.84,1.5)
for(const [at,n] of [[14,9],[14.36,4],[14.72,2],[15.1,-1],[15.34,2],[15.82,7]])key(at,hz(n),.89)
phrase(16.3,18.5,4.5,[[0,-24,E],[1.5,-19,A],[3,-27,Cs]],.91)
for(const [i,voicing] of [E,A,Cs].entries()){
  const at=16.3+i*2.2/3
  if(i===2)kick(at,.81)
  chord(at,voicing,1.45,true)
  key(at,hz([4,7,12][i]),1.26)
}
phrase(18.5,20,3,[[0,-19,A],[1.5,-22,Fs]],1)
phrase(20,21.8,3.75,[[0,-29,Bs],[2,-29,B]],1)
for(let i=0;i<8;i++)key(18.5+.25*i,hz([0,4,7,9,7,4,9,11][i]),.92)
for(let i=0;i<12;i++){
  const t=21.8-1.44+.12*i
  snare(t,.14+i*.053)
  key(t,hz([2,5,7,11][i%4]+(i>7?12:0)),.42+i*.05)
}
horn(21.19,B,.56,1.32)

// Arrêt intégral avant le tir. Retour à pleine largeur sur la carte, cadence sur le logo.
phrase(23.5,26.2,5.5,[[0,-24,E],[2.65,-19,A],[4,-29,B]],1.16,true)
horn(23.5,[-12,-5,4,7],.52,1.68)
call(23.5,.1227,1.34)
key(24.47,hz(7),1.02)
kick(24.8);horn(24.8,A,.375,1.47)
call(24.8,.1227,1.06,4/3)
horn(25.465,B,.58,1.34)
kick(26.2,1.13);bass(26.2,-24,.7,1.13);horn(26.2,[-12,-5,0,4],.646,1.38)
chord(26.2,E,1.22,true);call(26.2,.245,1.45)
handDrum(27.31,.72,217,-.29);handDrum(27.43,.77,299,.32)
kick(27.5,.77);bass(27.5,-24,.87,.94);chord(27.5,[-5,2,4,9],1.5,true)
call(27.5,.119,1.14)
key(28.24,root,.89,0,.27)
chord(28.24,[-12,-5,0,4],1.2,true)

export function score(){
  const music=room(harmony,.092,.59,.48), melody=room(lead,.109,.61,.41), drums=room(kit,.049,.37,.56)
  for(let i=0;i<music.length;i++)music[i]+=drums[i]+melody[i]
  fade(music,21.74,21.8,false)
  music.fill(0,2*sample(21.8),2*sample(23.5))
  fade(music,28.88,29,false)
  return music
}
