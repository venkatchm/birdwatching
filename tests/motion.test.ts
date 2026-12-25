import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Marsh,replay } from '../src/sim/marsh'
import {ground} from '../src/sim/land'
import {Motion} from '../src/render/motion'

test('the view interpolates between the two most recent ticks without altering physics',()=>{
  const m=new Marsh(), view=new Motion(m)
  m.act({type:'walk',forward:1,right:0})
  view.advance(4)
  const before=m.snapshot()
  view.advance(1)
  const end=m.snapshot()
  const i=m.birds.findIndex(b=>b.id==='passage-0')
  assert.ok(i>=0)
  const x=(before.birds[i].x+end.birds[i].x)/2
  const sample=view.sample(.5)
  assert.ok(Math.abs(sample.birds[i].x-x)<1e-7)
  assert.ok(Math.abs(sample.eye.x-(before.player.x+end.player.x)/2)<1e-7)
  assert.equal(sample.time,4.5/30)
  view.sample(1)
  assert.deepEqual(m.snapshot(),end)
  assert.deepEqual(replay(m.trace()).snapshot(),end)
  m.act({type:'stage',species:'egret',blocked:false})
  assert.equal(view.sample(.12).birds[0].x,m.birds[0].x)
})

test('a walking stride has a bounded rise and settles at rest, with a steady option',()=>{
  const m=new Marsh()
  const offset=()=>Math.abs(m.player.y-ground(m.player.x,m.player.z)-1.55)
  m.act({type:'stride',enabled:true})
  m.act({type:'walk',forward:1,right:0})
  let peak=0
  for(let i=0;i<40;i++){m.advance(1);peak=Math.max(peak,offset())}
  assert.ok(peak>.004 && peak<.02)
  m.act({type:'walk',forward:0,right:0})
  m.advance(20)
  assert.ok(offset()<1e-5)
  m.act({type:'stride',enabled:false})
  m.act({type:'walk',forward:1,right:0})
  for(let i=0;i<40;i++){m.advance(1);assert.ok(offset()<1e-6)}
  assert.deepEqual(replay(m.trace()).snapshot(),m.snapshot())
})
