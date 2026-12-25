import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Marsh } from '../src/sim/marsh'
import {trailX} from '../src/sim/land'
import {visit} from '../src/sim/route'
import {horizontal} from '../src/sim/math'

function gap(){
  const marsh=new Marsh(2481)
  visit(marsh,'reeds',1.6)
  const p=marsh.player
  marsh.act({type:'look',yaw:Math.atan2(trailX(p.z+4)-p.x,4)-p.yaw,pitch:-.115-p.pitch})
  marsh.advance(30)
  marsh.act({type:'walk',forward:1,right:0})
  marsh.advance(101)
  marsh.act({type:'walk',forward:0,right:0})
  marsh.act({type:'look',yaw:1.5-p.yaw,pitch:-.258-p.pitch})
  return marsh
}

test('raising binoculars toward a reed opening must not reveal the hiding place by snapping to a concealed bittern',()=>{
  const m=gap()
  m.advance(120)
  const bittern=m.birds.find(b=>b.id==='yellowBittern-0')!
  assert.ok(horizontal(bittern,bittern.home)>1)
  assert.equal(m.frame(1.6,true)[0].id,bittern.id)
  const {yaw,pitch}=m.player
  m.act({type:'optics',on:true,aspect:1.6})
  m.advance(35)
  assert.equal(m.player.yaw,yaw)
  assert.equal(m.player.pitch,pitch)
})

test('after waiting at the gap, the returning bird can again be centred by the binocular lift',()=>{
  const m=gap()
  m.advance(45*30)
  const subject=m.birds.find(b=>b.id==='yellowBittern-0')!
  assert.ok(horizontal(subject,subject.home)<.41)
  const {x,z}=subject.subject.center
  const target=Math.atan2(x-m.player.x,z-m.player.z)
  m.act({type:'optics',on:true,aspect:1.6})
  m.advance(30)
  assert.ok(Math.abs(target-m.player.yaw)<.002)
  assert.equal(m.frame(1.6)[0].id,subject.id)
})
test('lifting again in the reed opening cannot jump to the swimming cormorant screened by the far wall of rushes',()=>{
  const m=gap()
  m.act({type:'look',yaw:1.46-m.player.yaw,pitch:-.237-m.player.pitch})
  m.advance(24*30)
  assert.deepEqual(m.frame(1.6,true).slice(0,2).map(b=>b.id),['yellowBittern-0','reed-diver'])
  const {yaw,pitch}=m.player
  const focus=m.focus
  m.act({type:'optics',on:true,aspect:1.6})
  m.advance(60)
  assert.equal(m.player.yaw,yaw)
  assert.equal(m.player.pitch,pitch)
  assert.equal(m.focus,focus)
})
