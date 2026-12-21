import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {squads} from '../src/squads.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {CHANTS,reactions,recordingKey} from '../src/stadiumAudio.ts'
import {recordings} from '../src/recordings.ts'
import {catalog} from '../src/specials/catalog.ts'
import {plays} from '../src/combos.ts'
import {setLanguage} from '../src/i18n.ts'

// Édition Côte d’Ivoire, phase 1 : l’identité des clubs et des terrains convertis.
const ivoirian=['chezln','biyem','douala','dschang','kribi','quartier','rose','abidjan']
const legacy=/Cameroun|Cameroon|Yaound|Douala|Dschang|Kribi|Biyem|New Bell|Mado\b|Mboms|Coupe-Brume|Talons de Sel|fr-CM|Chez LN|Wouri|Lobé/i

test('Édition Côte d’Ivoire • 64 prénoms, tous distincts',()=>{
  const names=squads.flatMap(c=>c.players.map(p=>p.name))
  assert.equal(names.length,64)
  assert.equal(new Set(names).size,64,names.filter((n,i)=>names.indexOf(n)!==i).join(', '))
})

test('Édition Côte d’Ivoire • clubs et terrains convertis, ids et places inchangés',()=>{
  assert.deepEqual(STADIUMS.map(s=>s.id).slice(0,5),['biyem','douala','dschang','kribi','paris'])
  const home=Object.fromEntries([0,1,2,3,4,11,12,14].map(i=>[squads[i].home,squads[i]]))
  assert.deepEqual(Object.keys(home).sort(),[...ivoirian].sort())
  for(const id of ivoirian){
    const stadium=STADIUMS.find(s=>s.id===id),club=home[id]
    assert.equal(stadium.home,club.name,id)
    assert.equal(stadium.city.length>0,true)
  }
  assert.equal(squads.length,16)
  assert.equal(squads.filter(c=>ivoirian.includes(c.home)).length,8)
})

test('Édition Côte d’Ivoire • aucun libellé camerounais visible, en français comme en anglais',t=>{
  t.after(()=>setLanguage('fr'))
  for(const language of ['fr','en']){
    setLanguage(language)
    const seen=[]
    for(const c of squads)seen.push(c.name,c.short,c.city,...c.players.map(p=>p.name))
    for(const s of STADIUMS)seen.push(s.name,s.city,s.country,s.description,s.home)
    for(const e of catalog)seen.push(e.name,e.effect,e.trigger,e.counter,e.gesture,e.motif,e.sound)
    for(const p of plays)seen.push(p.name,p.steps,p.counter,p.motif,p.sound)
    for(const line of seen)assert.doesNotMatch(String(line),legacy,language+' · '+line)
  }
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  assert.doesNotMatch(html,/Cameroun|Yaoundé|CHEZ LN|Développé par <b>LN/)
})

test('Édition Côte d’Ivoire • répliques en fr-CI, sans prise camerounaise sur les terrains convertis',()=>{
  for(const id of ivoirian){
    assert.equal(CHANTS[id].locale,'fr-CI',id)
    assert.equal(CHANTS[id].recordedAt,undefined,id)
    for(const cue of reactions){
      assert.equal(new Set(CHANTS[id].lines[cue]).size,3,id+' '+cue)
      for(let i=0;i<3;i++)assert.equal(recordings[recordingKey(id,cue,i)],undefined,id+' '+cue+' '+i)
    }
  }
  assert.ok(Object.values(CHANTS).every(c=>c.locale!=='fr-CM'))
  assert.ok(Object.keys(recordings).every(k=>!/^(biyem|douala|dschang|kribi)-/.test(k)))
})
