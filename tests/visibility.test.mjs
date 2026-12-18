import {test} from 'node:test'
import assert from 'node:assert/strict'
import {overlapsButton} from '../src/visibility.ts'

test('un bouton au milieu du corps ou sur une balle passe en transparence',()=>{
  const left={x:45,y:310,r:22}
  const right={...left,x:799}
  const head={x:42,y:265},foot={x:47,y:352}
  assert.ok(overlapsButton(left,head,foot))
  assert.ok(!overlapsButton(right,head,foot))
  const ball={x:784,y:310}
  assert.ok(overlapsButton(right,ball,ball))
  assert.ok(!overlapsButton(left,ball,ball))
  assert.ok(!overlapsButton({x:45,y:180,r:22},head,foot))
})
