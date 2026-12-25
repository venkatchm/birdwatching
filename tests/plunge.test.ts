import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Marsh,replay} from '../src/sim/marsh'
import {stations} from '../src/sim/perches'
import {ground} from '../src/sim/land'
import {distance} from '../src/sim/math'
import {visit} from '../src/sim/route'

test('watching a settled kingfisher earns a plunge and a fish brought back to the original branch',()=>{
  for(const [name,index] of [['quiet',11],['ducks',7]] as const){
    const m=new Marsh()
    visit(m,name,1.6)
    const bird=m.birds.find(b=>b.id==='kingfisher-branch-'+index)!
    const seat=stations[index].a
    let near=0,outbound=0,returning=0,holding=0,swallowed=false
    let impact:{x:number,z:number}|undefined
    for(let i=0;i<30*31;i++){
      const last={x:bird.x,y:bird.y,z:bird.z}
      m.advance(1)
      assert.ok(distance(last,bird)*30<10,'impossible speed at '+m.tick)
      const onBranch=distance(seat,bird)<.001
      if(onBranch&&!bird.hasPrey&&!returning)near++
      if(near&&bird.state==='fly'&&!bird.hasPrey)outbound++
      if(bird.impact){
        const {x,z}=bird.impact
        assert.ok(ground(x,z)<-.214,'dived into a bank')
        if(!impact)impact={x,z}
        assert.deepEqual({x,z},impact,'wake followed the moving bird')
      }
      if(bird.hasPrey){
        assert.ok(impact,'fish appeared before the plunge')
        assert.equal(bird.meal?.kind,'fish')
        if(bird.state==='fly')returning++
        if(onBranch)holding++
      }else if(holding)swallowed=true
      else assert.equal(returning,0,'fish fell from the bill on the way up')
    }
    assert.ok(near>160&&outbound>15,'expected a watch, then a departure')
    assert.ok(returning>20&&holding>48&&swallowed,'expected flight with a fish and a visible swallow')
    const catches=m.trace().events.filter(e=>e.type==='catch'&&e.detail===bird.id)
    assert.equal(catches.length,1)
    assert.equal(catches[0].food,'fish')
    assert.deepEqual(replay(m.trace()).snapshot(),m.snapshot())
  }
})

test('walking up on the hunting bird during its watch interrupts the strike',()=>{
  const m=new Marsh()
  visit(m,'quiet',1.6)
  const k=m.birds.find(b=>b.id==='kingfisher-branch-11')!
  m.advance(401)
  assert.ok(k.plunge&&k.plunge.tick<k.plunge.launch)
  m.act({type:'optics',on:false,aspect:1.6})
  m.act({type:'walk',forward:1,right:0})
  m.advance(90)
  assert.equal(k.plunge,undefined)
  assert.equal(k.hasPrey,false)
  assert.equal(m.trace().events.some(e=>e.type==='catch'&&e.detail===k.id),false)
  assert.ok(m.trace().events.some(e=>e.detail===k.id+' alert'))
  assert.deepEqual(replay(m.trace()).snapshot(),m.snapshot())
})

test('the flight-pose bill meets the water exactly once at the stationary splash',async()=>{
  const {Matrix}=await import('@babylonjs/core/Maths/math.vector')
  const {Bill}=await import('../src/render/bill')
  const {billLine}=await import('../src/sim/feeding')
  const {fauna,pivot}=await import('../src/sim/fauna')
  const m=new Marsh()
  visit(m,'quiet',1.6)
  const bird=m.birds.find(b=>b.id==='kingfisher-branch-11')!
  const bill=new Bill(billLine('kingfisher'),pivot(fauna.kingfisher))
  let first=0,previous=Infinity,entries=0,exits=0
  for(let i=0;i<690;i++){
    m.advance(1)
    if(!bird.plunge)continue
    const {pitch,flight,fold}=bird.plunge.attitude()
    const world=Matrix.RotationYawPitchRoll(bird.yaw,pitch,-bird.bank)
    world.setTranslationFromFloats(bird.x,bird.y,bird.z)
    bill.place(bird.meal!,bird.portion(),0,0,0,0,bird.y,world,flight)
    if(previous>0&&bill.grip.y<0){
      entries++
      assert.ok(bird.hasPrey)
      assert.equal(fold,1)
      assert.equal(flight,1)
      assert.ok(bird.impact&&bird.impact.age===0)
      assert.ok(Math.hypot(bill.grip.x-bird.impact.x,bill.grip.z-bird.impact.z)<.0001)
      assert.ok(Math.abs(bill.grip.y+.014)<.0001)
      first=i
    }
    if(previous<0&&bill.grip.y>=0){
      exits++
      assert.ok(bird.hasPrey&&bird.state==='fly')
      assert.ok(i>first+2&&i<=first+10)
    }
    previous=bill.grip.y
  }
  assert.equal(entries,1)
  assert.equal(exits,1)
})
