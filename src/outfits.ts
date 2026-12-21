import type {Club} from './squads.ts'
export const ivory='#fff7e4'

// Un vestiaire par personne, lié à sa place dans l'équipe même après
// permutation des côtés. La coupe pilote aussi le maillage et les coutures.
export type Clothes={
  top:'tank'|'stripe'|'pocket'|'plain'|'henley'|'batik'
  bottom:'joggers'|'denim'|'check'|'diamond'
  dye?:string
  shorts:string
  socks?:string
}
export const outfits:Record<NonNullable<Club['key']>,[Clothes,Clothes,Clothes,Clothes]>={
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

// Teintes du vestiaire d’origine, avant l’adaptation à l’adversaire.
export function fabrics(c:Club){
  if(c.key){
    const items=outfits[c.key]
    return {tops:items.map(i=>i.dye??c.primary),bottoms:items.map(i=>i.shorts)}
  }
  const shorts=(()=>{
    switch(c.pattern){
      case 'baoulé':case 'filet':return c.primary
      case 'korhogo':case 'biais':case 'galon':case 'atlas':return c.secondary
      case 'rails':return '#26383e'
      default:return ivory
    }
  })()
  return {tops:[c.primary],bottoms:[shorts]}
}
