import assert from 'node:assert/strict'
import {test} from 'node:test'
import {enableAnalytics} from '../src/analytics.ts'
import {SITE_URL} from '../src/site.ts'
import {buttonIcon,glyph,hints,commands,touchLabels} from '../src/glyphs.ts'
import {setLanguage} from '../src/i18n.ts'
import {lightLevel,nextPeriod,periods,readPeriod,periodLabels} from '../src/ui/daylight.ts'
import {guidePage,devices} from '../src/guide.ts'
import {setupFullscreen} from '../src/fullscreen.ts'
import {Match} from '../src/match.ts'
import {names,squadOrder,roster} from '../src/roster.ts'
import {SIGNATURES} from '../src/signatures.ts'
import {portraits,portraitFor} from '../src/portraits.ts'
import {Practice} from '../src/training.ts'

test('Heure • préférences existantes et cycle des trois lumières',()=>{
  assert.equal(readPeriod(null),'day')
  assert.equal(readPeriod('inconnue'),'day')
  assert.deepEqual(periods.map(readPeriod),['day','afternoon','dusk'])
  assert.deepEqual(periods.map(nextPeriod),['afternoon','dusk','day'])
  assert.deepEqual(periods.map(id=>lightLevel[id]),[0,.5,1])
  assert.deepEqual(Object.values(periodLabels()),['Jour','Après-midi','Nuit'])
})

test('Heure • touche N, clic du pavé tactile et bouton Affichage',()=>{
  for(const [device,key] of [['keyboard','N'],['ps','touchpad'],['xbox','view']])
    assert.equal(glyph(device,'light'),buttonIcon(device,key))
  assert.equal(glyph('touch','light'),'Heure')
  for(const device of ['ps','xbox'])assert.doesNotMatch(glyph(device,'light'),/<text\b/)
})

test('Touches • un gabarit commun dans les commandes et les indications de match',()=>{
  for(const [page,device] of devices.entries()){
    const guide=guidePage(page)
    assert.doesNotMatch(guide,/stickSide|buttonSize|pgSpotSettings|fieldMixer/)
    for(const [a] of commands){
      const icon=glyph(device,a)
      assert.ok(guide.includes(icon))
      if(device==='touch')continue
      assert.match(icon,/viewBox="0 0 36 36"/)
      assert.match(icon,/role="img" aria-label="[^"]+"/)
      assert.doesNotMatch(icon,/✕|◯|△|□|undefined/)
    }
    const attack=hints(device,false,false,true)
    for(const action of ['move','pass','shoot','sprint','swap','through','lob'])assert.ok(attack.html.includes(glyph(device,action)))
    assert.equal(attack.names.length,7)
    assert.equal(attack.names[3],'Esquive')
    assert.equal(hints(device,false,true,false).names[3],'Poser')
    assert.ok(hints(device,true,false,false).html.includes('Tacle'))
    assert.ok(hints(device,false,true,false).html.includes('Dégager'))
  }
})

test('Combos • les raccourcis et les commandes partagent les mêmes icônes de boutons',()=>{
  for(const [device,keys] of Object.entries({
    ps:['cross','square','triangle','circle','L1','R1','L2','R2','touchpad','R3','stickL','stickR'],
    xbox:['A','B','X','Y','LB','RB','LT','RT','view','stickL','stickR'],
    keyboard:['J','K','L','Ctrl','Shift','Space','Escape','ArrowLeft','ArrowUp','ArrowRight','ArrowDown','WASD','ZQSD']
  })){
    const icons=keys.map(key=>buttonIcon(device,key))
    assert.equal(new Set(icons).size,keys.length)
    for(const icon of icons){
      assert.match(icon,/^<svg class="keycap (pad|key)".* role="img" aria-label="[^"]+"/)
      assert.doesNotMatch(icon,/undefined|NaN/)
    }
  }
  assert.equal(buttonIcon('keyboard','KeyJ'),glyph('keyboard','pass'))
  assert.equal(buttonIcon('keyboard','Maj'),glyph('keyboard','sprint'))
  assert.equal(buttonIcon('ps','stickL'),glyph('ps','move'))
  assert.equal(buttonIcon('xbox','A'),glyph('xbox','pass'))
  assert.equal(buttonIcon('touch','Passe'),'Passe')
})

test('Guide • les schémas et les gestes utilisent les touches propres à chaque appareil',()=>{
  for(const [i,device] of devices.entries()){
    const guide=guidePage(i)
    const map=guide.slice(guide.indexOf('<svg class="controlsMap"'),guide.indexOf('<ul>'))
    const skills=guide.slice(guide.indexOf('<section class="coach">'),guide.indexOf('</section>'))
    assert.doesNotMatch(map,/×|○|△|□|undefined|NaN/)
    if(device==='ps'||device==='xbox'){
      assert.match(map,device==='ps'?/data-keycap="touchpad"/:/data-keycap="view"/)
      assert.doesNotMatch(guide,/data-keycap="(L3|LS)"/)
    }
    assert.equal(skills.match(/class="skillLine"/g)?.length,5)
    if(device==='touch'){
      assert.match(skills,/class="finger">Geste</)
      assert.match(skills,/class="finger">Tir<.*class="finger">Passe</)
      continue
    }
    const codes=device==='keyboard'?['E','P','K','J']:device==='ps'?['stickR','cross','circle']:['stickR','A','B']
    for(const key of codes){
      assert.ok(map.includes('data-keycap="'+key+'"'))
      assert.ok(skills.includes(buttonIcon(device,key)))
    }
    const buttons=map.matchAll(/<svg [^>]*class="keycap [^>]*>/g)
    for(const [tag] of buttons)assert.match(tag,/width="\d+" height="\d+"/)
  }
})

test('Langue • les libellés et les icônes déjà en cache suivent la langue active',()=>{
  const french=buttonIcon('ps','cross')
  assert.match(french,/aria-label="Croix"/)
  assert.match(glyph('ps','light'),/aria-label="Clic sur le pavé tactile"/)
  assert.match(glyph('xbox','light'),/aria-label="Bouton Affichage \(View\)"/)
  try{
    setLanguage('en')
    assert.match(glyph('ps','pass'),/aria-label="Cross".*<title>Cross<\/title>/)
    assert.match(buttonIcon('keyboard','ShiftRight'),/aria-label="Right Shift"/)
    assert.match(buttonIcon('xbox','stickR'),/aria-label="Right stick"/)
    assert.match(glyph('ps','light'),/aria-label="Touchpad click".*<title>Touchpad click<\/title>/)
    assert.match(glyph('xbox','light'),/aria-label="View button".*<title>View button<\/title>/)
    assert.equal(touchLabels.shoot,'Shoot')
    assert.equal(glyph('touch','pass'),'Pass')
    assert.equal(commands[0][1],'Move')
  }finally{setLanguage('fr')}
  assert.equal(glyph('ps','pass'),french)
  assert.equal(touchLabels.shoot,'Tir')
  assert.equal(commands[0][1],'Se déplacer')
})

test('DualSense • croix, cercle, triangle et carré correspondent aux bonnes actions',()=>{
  const keys={pass:'Croix',shoot:'Cercle',through:'Triangle',lob:'Carré',sprint:'R2',swap:'L1',camera:'R1'}
  for(const [id,label] of Object.entries(keys))assert.ok(glyph('ps',id).includes('aria-label="'+label+'"'))
  assert.equal(new Set(Object.keys(keys).map(a=>glyph('ps',a))).size,7)
  const bindings={pass:glyph('ps','pass'),shoot:glyph('ps','shoot'),run:glyph('ps','sprint'),drop:glyph('ps','swap')}
  for(const [i,a] of [[1,'pass'],[2,'shoot'],[2,'drop'],[4,'shoot'],[5,'shoot']]){
    assert.ok(new Practice(i,1).hint(bindings).includes(bindings[a]))
  }
})

test('Statistiques • un seul script sur le domaine publié, aucun en local, sur Wi-Fi ou en mode autonome',()=>{
  const tags=[]
  const origin=new URL(SITE_URL).origin
  globalThis.window={}
  globalThis.document={createElement:()=>({dataset:{}}),head:{querySelector:()=>tags[0],appendChild:s=>tags.push(s)}}
  try{
    for(const url of ['null','http://localhost:5177','http://127.0.0.1:4178','http://192.168.0.10:7777','https://preview.vercel.app']){
      enableAnalytics(true,url,false)
    }
    enableAnalytics(false,origin,false)
    enableAnalytics(true,origin,true)
    assert.equal(tags.length,0)
    assert.equal(window.va,undefined)
    enableAnalytics(true,origin,false)
    enableAnalytics(true,origin,false)
    assert.equal(tags.length,1)
    assert.equal(tags[0].src,'/_vercel/insights/script.js')
    const scrub=window.vaq.find(([cmd])=>cmd==='beforeSend')[1]
    assert.equal(scrub({url:origin+'/?test=1#info'}).url,origin+'/')
  }finally{
    delete globalThis.window;delete globalThis.document
  }
})

test('Téléphone • le plein écran reste facultatif et suit les sorties du navigateur',async()=>{
  for(const standard of [true,false]){
    let calls=0, notify
    const root={}
    const doc={documentElement:root,addEventListener(k,fn){notify=fn}}
    const prop=standard?'fullscreenElement':'webkitFullscreenElement'
    const attributes={},text={}
    const button={setAttribute(k,v){attributes[k]=v},querySelector(k){return k==='span'?text:this}}
    setupFullscreen(doc,button)
    assert.ok(button.hidden)
    assert.equal(button.onclick,undefined)
    doc[standard?'fullscreenEnabled':'webkitFullscreenEnabled']=true
    root[standard?'requestFullscreen':'webkitRequestFullscreen']=()=>{calls++;doc[prop]=root}
    doc[standard?'exitFullscreen':'webkitExitFullscreen']=()=>{calls++;doc[prop]=null}
    setupFullscreen(doc,button)
    assert.equal(calls,0)
    assert.ok(!button.hidden)
    await button.onclick()
    assert.equal(attributes['aria-label'],'Quitter le plein écran')
    assert.equal(attributes.href,'#min')
    await button.onclick()
    assert.equal(calls,2)
    assert.equal(text.textContent,'Plein écran')
    await button.onclick()
    doc[prop]=null
    notify()
    assert.equal(attributes.href,'#max')
    assert.equal(attributes['aria-label'],'Plein écran')
  }
})

test('Galerie • cartes du menu et effectifs restent synchronisés à chaque changement de mode',()=>{
  const nodes={}
  const mock=()=>({
    dataset:{},attributes:{},children:[],style:{setProperty(){}},classList:{toggle(){}},
    setAttribute(k,v){this.attributes[k]=v},replaceChildren(...buttons){this.children=buttons}
  })
  globalThis.document={getElementById:id=>nodes[id]??=mock(),createElement:mock}
  try {
    let selected=-1
    const gallery=roster(id=>{selected=id})
    assert.equal(new Set(portraits).size,8)
    assert.equal(new Set(SIGNATURES.map(v=>v.name)).size,8)
    for(const rule of ['timed','mini','timed']){
      const m=new Match({difficulty:1,control:'team',rule})
      const order=squadOrder(m.hasKeepers)
      gallery.arrange(m.hasKeepers)
      const n=m.players.length
      assert.equal(order.length,n)
      assert.equal(nodes.team.children.length,n)
      for(const [slot,id] of order.entries()){
        const expectedTeam=Number(slot>=n/2)
        assert.equal(m.players[id].team,expectedTeam)
        assert.equal(m.isKeeper(id),m.hasKeepers && (slot+1)%(n/2)===0)
        const card=nodes.team.children[slot]
        assert.equal(card.attributes['aria-label'],names[id])
        assert.equal(card.innerHTML,portraitFor(id,m.isKeeper(id)))
        assert.doesNotMatch(card.innerHTML,/undefined|NaN/)
        card.onclick()
        assert.equal(selected,id)
        gallery.display(id)
        assert.equal(nodes.name.textContent,names[id])
        assert.equal(nodes.technique.textContent,SIGNATURES[id].name)
        assert.match(nodes.club.textContent,expectedTeam?/TÊTUS D’ABOBO/:/FLAMBOYANTS DE COCODY/)
        assert.equal(gallery.cycle(id,1),order[(slot+1)%n])
        assert.equal(gallery.cycle(id,-1),order[(slot+n-1)%n])
      }
      assert.ok(order.includes(gallery.cycle(7,0)))
    }
  } finally {delete globalThis.document}
})
