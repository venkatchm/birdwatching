import test from 'node:test'
import assert from 'node:assert/strict'
import { Marsh, replay } from '../src/sim/marsh'
import { angle, distance } from '../src/sim/math'
import { trailX, ground } from '../src/sim/land'
import { species } from '../src/sim/optics'
import { guide } from '../src/fieldGuide'

const arrive=(m:Marsh)=>m.act({type:'view',x:trailX(-11),z:-11,yaw:1.55,pitch:-.11})
const perched=(m:Marsh)=>m.birds.find(b=>b.species==='harrier')!
// Cormorants from the other pools move between snags and water on
// independent clocks. Account for every airborne bird on each pass.
function flying(m:Marsh) {
  const air=m.birds.filter(b=>b.state==='fly')
  const separate=air.filter(b=>b.habitat==='sky'||b.habitat==='perch')
  assert.ok(separate.every(b=>b.species==='cormorant'))
  return air.filter(b=>!separate.includes(b))
}
const required:ReadonlyArray<typeof species[number]>=['egret','cormorant','wagtail','stilt','waterhen','swamphen','greyHeron','purpleHeron','nightHeron',
  'pondHeron','cattle','greatEgret','intermediate','blackBittern','cinnamon','yellowBittern','stork','pelican',
  'pintail','spotDuck','garganey','shoveler','whistling','harrier','marshSand','commonSand','woodSand','ibis','glossy']

test('a winter walk supports the requested diversity, individual IDs and full trilingual accounts',()=>{
  for(const seed of [7,2481,413458]){
    const m=new Marsh(seed)
    const names=new Set(m.birds.map(b=>b.species))
    assert.ok(names.size>=23)
    assert.deepEqual(names,new Set(species))
    for(const id of required)assert.ok(names.has(id),id)
    assert.equal(m.birds.length,new Set(m.birds.map(b=>b.id)).size)
    assert.ok(m.birds.length<255,'Each bird needs its own nonzero pixel ID')
    const n=m.birds.filter(b=>b.species==='stilt')
    assert.equal(n.length,26)
    assert.ok(n.every(b=>Math.abs(b.z+11)<8&&Math.abs(b.x+47)<5))
    assert.ok(m.birds.filter(b=>b.species==='egret'||b.species==='greatEgret'||b.species==='intermediate').length>=20)
    assert.ok(m.birds.filter(b=>b.species.endsWith('Sand')).length>=20)
    for(const b of m.birds){
      if(b.habitat==='lagoon')assert.ok(ground(b.x,b.z)<b.y,b.id+' on dry land')
      if(b.habitat==='cover')assert.ok(ground(b.x,b.z)>-.065,b.id+' in deep water')
    }
    for(const id of names){
      const g=guide[id]
      assert.match(g.latin,/^\w+ \w+/)
      assert.match(g.tamil,/[\u0b80-\u0bff]/)
      for(const text of [g.size,g.cue,g.hint,g.watch,g.marks,g.habitat,g.diet,g.season,g.conservation])assert.ok(text.length>4,id)
    }
    assert.equal(new Set(species.map(id=>guide[id].number)).size,species.length)
  }
})
test('watcher surveys the stilt pool, turns to leave, banks into the pass and returns to the same perch',()=>{
  const m=new Marsh()
  const b=perched(m),initial={...b}
  m.advance(30*36)
  assert.equal(m.rising.age,-1)
  assert.equal(b.state,'rest')
  const facing=(dx:number,dz:number)=>Math.abs(angle(Math.atan2(dx,dz)-b.yaw))
  assert.ok(facing(-47-b.x,-11-b.z)<.92,'perch must face the feeding line')
  arrive(m)
  let bank=0,maxTurn=0,maxSpeed=0
  for(let t=0;t<30*37;t++){
    const last={x:b.x,y:b.y,z:b.z,yaw:b.yaw}
    m.advance(1)
    maxTurn=Math.max(maxTurn,Math.abs(angle(b.yaw-last.yaw)))
    maxSpeed=Math.max(maxSpeed,30*distance(b,last))
    bank=Math.max(bank,Math.abs(b.bank))
    if(t===30*5)assert.ok(facing(-47-b.x,-11-b.z)<.92)
    if(t===30*15)assert.ok(Math.abs(b.z+11)<3&&b.y>1.3&&b.y<3.1)
  }
  assert.ok(maxTurn<.23,'abrupt turn of '+maxTurn+' radians per tick')
  assert.ok(maxSpeed<13.5,'unexpected jump of '+maxSpeed+' m/s')
  assert.ok(bank>.3)
  assert.equal(distance(initial,b),0)
  assert.equal(b.state,'rest')
})
test('flocks respond in a wave then separate and settle. Playback preserves every phase, sighting and individual',()=>{
  for(const seed of [2481,244,76428]){
    const m=new Marsh(seed)
    arrive(m)
    m.advance(1)
    assert.equal(m.rising.phase,'watch')
    m.advance(30*10)
    assert.deepEqual(flying(m).map(b=>b.species),['harrier'])
    m.advance(30*4)
    const early=flying(m)
    assert.ok(early.length>1&&early.length<27)
    assert.ok(early.every(b=>b.species==='stilt'||b.species==='harrier'))
    m.advance(30*6)
    const flight=flying(m)
    assert.equal(flight.length,55)
    assert.equal(flight.filter(b=>b.species==='stilt').length,26)
    assert.equal(flight.filter(b=>b.species.endsWith('Sand')).length,20)
    assert.ok(flight.every(b=>b.y>.42))
    m.act({type:'photo',aspect:1.7})
    m.advance(30*17)
    assert.equal(flying(m).length,0)
    assert.deepEqual(m.trace().events.filter(e=>e.type==='rising').map(e=>e.detail),['patrol','alarm','turn','landing','quiet'])
    m.advance(30*51)
    assert.equal(flying(m).length,55,'a quiet observer can watch a second pass')
    m.act({type:'view',x:-70,z:-48,pitch:-.2,yaw:1.56})
    m.advance(30*51)
    assert.equal(m.rising.age,-1)
    const trace=JSON.parse(JSON.stringify(m.trace()))
    const played=replay(trace)
    assert.deepEqual(played.trace(),trace)
    assert.deepEqual(played.snapshot(),m.snapshot())
  }
})
