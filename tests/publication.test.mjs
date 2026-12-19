import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')

test('Accueil • le dépôt public et le crédit de LN restent accessibles au clavier',()=>{
  const html=read('index.html')
  const footer=html.match(/<footer>([\s\S]*?)<\/footer>/)[1]
  for(const link of ['https://github.com/ln-dev7/petit-goal','https://lndev.me/']){
    const a=footer.split('<a ').find(tag=>tag.startsWith('href="'+link+'"')||tag.includes('href="'+link+'"'))
    assert.ok(a)
    assert.match(a,/rel="noopener noreferrer"/)
    assert.match(a,/target="_blank"/)
    assert.doesNotMatch(a,/tabindex="-1"/)
  }
  assert.doesNotMatch(html,/mychariow\.shop/)
})

test('Soutien • une URL absolue littérale dans la liste custom de GitHub',()=>{
  const line=read('.github/FUNDING.yml').trim()
  assert.ok(line.startsWith('custom: '))
  const urls=JSON.parse(line.slice('custom: '.length))
  assert.deepEqual(urls,['https://lndev.mychariow.shop/prd_3cu1s0'])
})

test('Licence • la distribution embarque les mêmes termes et les notices des polices',()=>{
  assert.equal(read('LICENSE'),read('public/licenses/Petit-Goal.txt'))
  assert.match(read('LICENSE'),/Redistribution and exploitation prohibited without permission/)
  assert.match(read('docs/guide/LICENSE.fr.txt'),/Redistribution et exploitation interdites sans autorisation/)
  const pkg=JSON.parse(read('package.json'))
  assert.ok(pkg.private)
  assert.equal(pkg.license,'SEE LICENSE IN LICENSE')
  for(const name of Object.keys(pkg.dependencies).filter(n=>n.startsWith('@fontsource/'))){
    const font=name.split('/')[1]
    assert.match(read('public/licenses/'+font+'.txt'),/Open Font License|Apache License/i)
  }
})
