import {club,member,sideOf,tone,type Club} from './squads.ts'
import {palette} from './contrast.ts'
const ivory='#fff7e4'

// Un vestiaire par personne, lié à sa place dans l'équipe même après
// permutation des côtés. La coupe pilote aussi le maillage et les coutures.
type Clothes={
  top:'tank'|'stripe'|'pocket'|'plain'|'henley'|'batik'
  bottom:'joggers'|'denim'|'check'|'diamond'
  dye?:string
  shorts:string
  socks?:string
}
const outfits:Record<NonNullable<Club['key']>,[Clothes,Clothes,Clothes,Clothes]>={
  inter:[
    {top:'tank',bottom:'joggers',shorts:'#343346'},
    {top:'stripe',bottom:'denim',dye:'#1a4ac2',shorts:'#6695b0',socks:ivory},
    {top:'pocket',bottom:'check',dye:'#0a5a7a',shorts:'#d1a46b',socks:'#253348'},
    {top:'plain',bottom:'joggers',dye:'#22529a',shorts:'#826856'}
  ],
  rose:[
    {top:'pocket',bottom:'check',shorts:'#553657',socks:ivory},
    {top:'tank',bottom:'joggers',dye:'#fa4282',shorts:'#224754'},
    {top:'stripe',bottom:'denim',dye:'#f25a62',shorts:'#354c76',socks:'#ffe2bd'},
    {top:'plain',bottom:'joggers',dye:'#da6a82',shorts:'#56434e'}
  ],
  dakar:[
    {top:'henley',bottom:'diamond',shorts:'#165470',socks:'#ecdaba'},
    {top:'stripe',bottom:'joggers',dye:'#fcac08',shorts:'#283646'},
    {top:'tank',bottom:'joggers',dye:'#f0cc20',shorts:'#655567'},
    {top:'pocket',bottom:'denim',dye:'#f4ac58',shorts:'#567d8b',socks:'#394354'}
  ],
  abidjan:[
    {top:'batik',bottom:'joggers',shorts:'#393449'},
    {top:'henley',bottom:'diamond',dye:'#802484',shorts:'#9a4931',socks:ivory},
    {top:'plain',bottom:'joggers',dye:'#3c309c',shorts:'#59647a'},
    {top:'tank',bottom:'check',dye:'#703488',shorts:'#ab8063',socks:'#39253c'}
  ]
}
export function kitFor(id:number,keeper:boolean){
  const side=sideOf(id), c=club(side), motif=c.id
  const shirt=palette(club(0),club(1))[side+(keeper?2:0)]
  const number=keeper?1:member(id).number
  if(c.key){
    const outfit=outfits[c.key][id<6?id%3:3]
    const clothes:Clothes=keeper?{...outfit,top:'plain'}:outfit
    // En déplacement, respecter la couleur de repli choisie par le calcul
    // de contraste. Le gardien garde toujours sa teinte réservée.
    const dye=!keeper&&shirt===c.primary?clothes.dye??shirt:shirt
    const trim=tone(dye,clothes.top==='tank'?1.28:.79)
    const {shorts,socks=shorts}=clothes
    return {shirt:dye,trim,shorts,socks,stripe:0,number,motif,clothes}
  }
  const trim=keeper?(['#512caf','#101b30','#90272b','#4361fe','#197643','#161019','#870077','#786510'].includes(shirt)?ivory:'#101931'):
    shirt!==c.primary?c.primary:motif===0?ivory:motif===1?'#671731':c.secondary
  const shorts=keeper?'#182337':c.pattern==='atlas'?trim:[ivory,ivory,ivory,c.primary,trim,'#26383e',trim,trim,ivory,c.primary,ivory][motif]
  const socks=keeper?shirt:[3,5,9].includes(motif)?trim:shirt
  return {shirt,trim,shorts,socks,stripe:[2,10].includes(motif)?2:1,number,motif,clothes:undefined}
}
