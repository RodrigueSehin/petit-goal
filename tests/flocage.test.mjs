import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'playcanvas'
import {paintDraft,sideOf,squads} from '../src/squads.ts'
import {kitFor} from '../src/kits.ts'
import {personalize} from '../src/shirtPrint.ts'

function linear(hex){
  const {r,g,b}=new Color().fromString(hex).linear()
  return new Float32Array([r,g,b])
}
function contrast(a,b){
  const luminance=([r,g,b])=>.2126*r+.7152*g+.0722*b
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}

test('Flocage • dos et short contrastés, motifs fidèles aux couleurs du club',()=>{
  const params={},mesh={setParameter:(name,value)=>{params[name]=value}}
  for(const home of squads)for(const away of squads){
    if(home===away)continue
    paintDraft([home.id,away.id],()=>{
      for(const id of [0,1,2,3,4,5,6,7]){
        const club=sideOf(id)===0?home:away
        for(const keeper of [2,5].includes(id)?[false,true]:[false]){
          const kit=kitFor(id,keeper)
          for(const short of [false,true]){
            const label=[home.name,away.name,id,keeper?'gardien':'champ',short?'short':'dos'].join(' / ')
            personalize(mesh,id,keeper,short)
            assert.deepEqual(params.pgTrim,linear(kit.trim),label)
            assert.equal(params.pgId,club.key?0:kit.number,label)
            if(club.key)continue
            const fabric=linear(short?kit.shorts:kit.shirt)
            const ratio=contrast(params.pgInk,fabric)
            assert.ok(ratio>=4.5,`${label} • contraste ${ratio}`)
            const inks=short?[kit.shirt,kit.trim]:[kit.trim]
            const preferred=inks.map(linear).find(ink=>contrast(ink,fabric)>=4.5)
            if(preferred)assert.deepEqual(params.pgInk,preferred,label)
          }
        }
      }
    })
  }
})
