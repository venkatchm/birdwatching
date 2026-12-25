import assert from 'node:assert/strict'
import test from 'node:test'
import { Marsh } from '../src/sim/marsh'
import { angle, distance, horizontal } from '../src/sim/math'
import { visit } from '../src/sim/route'

// Independent conservative trunk centres and radii in metres. The simulation
// stores the position of the feet, so two species do not share a datum.
const body:Record<string,[number,number]>={
  stilt:[.233,.060], woodSand:[.086,.037], marshSand:[.114,.042],
  egret:[.241,.09], intermediate:[.284,.10], harrier:[.19,.088]
}
function circuit(seed:number) {
  const m=new Marsh(seed)
  visit(m,'rising',1.6)
  m.advance(380)
  const participants=m.birds.filter(b=>Object.hasOwn(body,b.species))
  const at=()=>participants.map(b=>({id:b.id,x:b.x,y:b.y+body[b.species][0],z:b.z,
    yaw:b.yaw,bank:b.bank,r:body[b.species][1],fly:b.state==='fly',age:b.age,remaining:b.duration-b.age}))
  let last=at()
  let velocityError=0,approach=0,launch=0,rolling=0,outward=0
  let closest=Infinity,pair='',watcher=Infinity
  for(let t=381;t<935;t++){
    m.advance(1)
    const now=at()
    for(const [i,b] of now.entries()){
      if(!b.fly)continue
      const p=last[i]
      for(let j=0;j<i;j++){
        const c=now[j]
        if(!c.fly||Math.abs(b.z-c.z)>1||Math.abs(b.x-c.x)>1)continue
        const gap=distance(b,c)-b.r-c.r
        if(b.id==='watcher'||c.id==='watcher')watcher=Math.min(watcher,gap)
        if(gap<closest){closest=gap;pair=b.id+' / '+c.id+' @ '+t}
      }
      if(b.id==='watcher')continue
      const speed=horizontal(p,b)*30
      if(speed>1.5)velocityError=Math.max(velocityError,Math.abs(angle(Math.atan2(b.x-p.x,b.z-p.z)-b.yaw)))
      if(b.age<.10)launch=Math.max(launch,speed)
      if(b.remaining<.10)approach=Math.max(approach,speed)
      const rate=angle(b.yaw-p.yaw)*30
      if(Math.abs(rate)>.21&&Math.abs(b.bank)>.12){
        rolling++
        if(rate*b.bank<0)outward++
      }
    }
    last=now
  }
  return {watcher,closest,pair,approach,launch,velocityError,rolling,outward}
}
const sample=[2481,244,76428,7,1234,1919,1165,1339,788,1513].map(circuit)
test('flying sandpipers, stilts and egrets leave space for one another through the wheel',()=>{
  for(const flight of sample)assert.ok(flight.closest>0,flight.pair+' clearance '+flight.closest)
})
test('turns bank inward and the long axis follows the horizontal velocity',()=>{
  for(const f of sample){
    assert.ok(f.rolling>5000,'a prolonged bank is expected')
    assert.ok(f.outward/f.rolling<.01,'outward bank '+f.outward+' of '+f.rolling)
    assert.ok(f.velocityError<.21,'yaw error '+f.velocityError)
  }
})
test('a launch accelerates and the final approach slows before foot contact',()=>{
  for(const f of sample){
    assert.ok(f.launch<1.6,'speed in first tenth of second '+f.launch)
    assert.ok(f.approach<1.3,'speed in last tenth of second '+f.approach)
  }
})

test('the harrier clears the rising first line even at the earliest launches',()=>{
  for(const f of sample)assert.ok(f.watcher>.65,'clearance '+f.watcher)
})
test('foot splashes stay at the water and expire after the bird departs',()=>{
  const walk=new Marsh()
  visit(walk,'rising',1.6)
  walk.advance(30*14+6)
  const b=walk.birds.find(b=>b.impact)!
  assert.equal(b.state,'fly')
  assert.equal(b.impact!.landing,false)
  const origin={...b.impact!,y:0}
  walk.advance(15)
  assert.equal(b.impact!.x,origin.x)
  assert.equal(b.impact!.z,origin.z)
  assert.ok(horizontal(origin,b)>.63)
  assert.ok(b.impact!.age>origin.age)
  walk.advance(48)
  assert.equal(b.impact,undefined)
  walk.advance(30*10)
  const landed=walk.birds.filter(b=>b.impact?.landing)
  assert.ok(landed.length>10)
  assert.ok(landed.every(b=>b.state!=='fly'))
  walk.advance(30*7)
  assert.ok(walk.birds.every(b=>!b.impact))
})
