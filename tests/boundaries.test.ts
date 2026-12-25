import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Marsh } from '../src/sim/marsh'
import { trailX, startZ } from '../src/sim/land'
import { candidates, type Lens, type Subject } from '../src/sim/optics'

test('a diagonal approach slides along the bank and never exceeds level walking speed',()=>{
  const m=new Marsh()
  m.act({type:'walk',forward:1,right:0})
  m.advance(120)
  assert.ok(m.player.z>startZ+2,'forward motion should slide along the NE bank')
  assert.ok(m.steps>4)
  const n=new Marsh()
  n.act({type:'look',yaw:-n.player.yaw,pitch:0})
  n.act({type:'walk',forward:1,right:0})
  for(let i=0;i<1300;i++){
    n.advance(1)
    assert.ok(n.speed<=1.891,'speed '+n.speed)
    assert.ok(Math.abs(n.player.x-trailX(n.player.z))<=1.381)
  }
})

test('a bird under the opaque binocular surround cannot be photographed',()=>{
  const lens:Lens={at:{x:0,y:1,z:0},yaw:0,pitch:0,aspect:.46,fov:2*Math.atan(.12),power:6,focus:10}
  const b:Subject={id:'a',species:'egret',size:.54,center:{x:0,y:1,z:10},hidden:false}
  assert.equal(candidates(lens,[b],[]).length,1)
  for(const dy of [-.665,.665]) {
    const subject={...b,center:{...b.center,y:b.center.y+dy}}
    assert.equal(candidates(lens,[subject],[]).length,0)
  }
})
