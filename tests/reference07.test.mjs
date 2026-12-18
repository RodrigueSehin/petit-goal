import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reference} from '../scripts/reference.mjs'

test('24 historiques complets, mêmes scores et événements à la même image',()=>{
  const fixtures=JSON.parse(readFileSync(new URL('fixtures/biyem-080.json',import.meta.url)))
  assert.deepEqual(fixtures.map(f=>f.seed),Array.from({length:24},(_,i)=>1000+i))
  for(const row of fixtures){
    assert.deepEqual(reference(row.seed),row,'graine '+row.seed)
    assert.equal(row.log.at(-1).at(-1),'end')
  }
})
