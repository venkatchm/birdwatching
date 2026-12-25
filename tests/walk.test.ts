import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Marsh, replay } from '../src/sim/marsh'
import { trailX, ground } from '../src/sim/land'
import { distance } from '../src/sim/math'

test('a normal arrival has a photographable bird and zoom preserves the subject',()=>{
  const m=new Marsh(481)
  assert.equal(m.frame(1.6)[0].species,'egret')
  m.act({type:'optics',on:true,aspect:1.6})
  m.advance(45)
  assert.ok(m.lens(1.6).fov<.18)
  assert.equal(m.frame(1.6)[0].species,'egret')
})
test('independent seeds vary the walk, recording and replay reproduce the evidence',()=>{
  const m=new Marsh(827)
  assert.notDeepEqual(m.snapshot().birds,new Marsh(892).snapshot().birds)
  m.act({type:'walk',forward:.8,right:-.25})
  m.advance(90)
  m.act({type:'walk',forward:0,right:0})
  m.act({type:'look',yaw:-.43,pitch:.04})
  m.act({type:'weather',value:'mist'})
  m.advance(128)
  m.act({type:'photo',aspect:1.6})
  m.advance(533)
  const trace=JSON.parse(JSON.stringify(m.trace()))
  const other=replay(trace)
  assert.deepEqual(other.snapshot(),m.snapshot())
  assert.deepEqual(other.trace().events,trace.events)
  assert.ok(other.trace().events.some(e=>e.type==='photo'))
})
test('staged subjects can be hidden by a screen without changing the viewport',()=>{
  const m=new Marsh(47)
  for(const bird of ['egret','cormorant','wagtail'] as const){
    m.act({type:'stage',species:bird,blocked:false})
    assert.equal(m.frame(1.5)[0].species,bird)
    const before=m.lens(1.5)
    m.act({type:'stage',species:bird,blocked:true})
    assert.deepEqual(m.lens(1.5),before)
    assert.equal(m.frame(1.5).length,0)
  }
})
test('an advancing player stays on dry ground, and can flush a bird, then see it land',()=>{
  const m=new Marsh(2)
  m.act({type:'stage',species:'egret',blocked:false,range:4.8})
  m.act({type:'walk',forward:1,right:0})
  m.advance(50)
  assert.ok(m.birds.some(b=>b.state==='fly'))
  m.act({type:'walk',forward:0,right:0})
  m.advance(300)
  assert.ok(m.birds.every(b=>b.state!=='fly'))
  m.act({type:'walk',forward:1,right:-1})
  for(let i=0;i<100;i++){
    m.advance(120)
    const {x,z}=m.player
    assert.ok(Math.abs(x-trailX(z))<=1.46 && Math.abs(z)<145)
    assert.ok(ground(x,z)>.16)
  }
})
test('a five-minute visit includes feeding, flight, swimming, diving and rest',()=>{
  const m=new Marsh(157)
  const states=new Set<string>()
  for(let i=0;i<900;i++){
    m.advance(10)
    for(const b of m.birds) {
      states.add(b.state)
      assert.ok(Number.isFinite(distance(m.player,b)))
    }
  }
  for(const s of ['feed','fly','walk','rest','swim','dive','dry'])assert.ok(states.has(s),s)
  assert.equal(m.tick,9000)
  assert.equal(Math.round(m.seconds),6*3600+47*60)
})

test('passing birds fly independently, leave the basin and return from the other side',()=>{
  const m=new Marsh()
  const flight=()=>m.birds.filter(b=>b.habitat==='sky')
  assert.ok(flight().length>=4)
  const b=flight()[0]
  const p={x:b.x,y:b.y,z:b.z}
  assert.equal(b.state,'fly')
  assert.equal(b.species,'cormorant')
  assert.ok(b.y>5)
  m.advance(30)
  assert.ok(distance(p,b)>7 && distance(p,b)<10)
  assert.ok(b.z<p.z)
  m.advance(30*38)
  assert.ok(flight().every(f=>distance(m.player,f)>145))
  m.advance(30*51)
  assert.ok(distance(m.player,b)<100)
  const z=b.z
  m.advance(30)
  assert.ok(b.z>z)
})

test('successful strikes are transient and reproduce in the trace',()=>{
  const m=new Marsh()
  const b=m.birds.find(b=>b.id==='shallows')!
  assert.equal(b.hasPrey,false)
  m.advance(124)
  assert.equal(b.hasPrey,true)
  m.advance(24)
  assert.equal(b.hasPrey,false)
  m.advance(9000)
  const catches=m.trace().events.filter(e=>e.type==='catch'&&e.detail==='shallows')
  const attempts=m.trace().events.filter(e=>e.detail==='shallows feed')
  assert.ok(catches.length>1 && catches.length<attempts.length)
  assert.deepEqual(replay(m.trace()).trace().events,m.trace().events)
})
