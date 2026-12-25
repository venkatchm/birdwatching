import test from 'node:test'
import assert from 'node:assert/strict'
import { Marsh } from '../src/sim/marsh'
import { angle,horizontal } from '../src/sim/math'
import { ground } from '../src/sim/land'

function patrol(seed:number){
  const m=new Marsh(seed)
  const birds=m.birds.filter(b=>b.habitat==='lagoon')
  const widths=birds.map(b=>b.species==='pelican'?.565:b.species==='coot'||b.species==='garganey'?.156:.194)
  let least=99,where='',speed=0,spin=0,clearance=99
  let prev=birds.map(b=>({x:b.x,y:b.y,z:b.z,yaw:b.yaw}))
  for(let tick=1;tick<30*98;tick++){
    m.advance(1)
    for(let i=0;i<birds.length;i++){
      const b=birds[i]
      speed=Math.max(speed,horizontal(prev[i],b)*30)
      spin=Math.max(spin,Math.abs(angle(prev[i].yaw-b.yaw))*30)
      if(tick%12===0)clearance=Math.min(clearance,b.y-ground(b.x,b.z))
      prev[i].x=b.x;prev[i].z=b.z;prev[i].yaw=b.yaw
      for(let j=0;j<i;j++){
        const a=birds[j]
        if(Math.abs(a.z-b.z)>2||Math.abs(a.x-b.x)>2)continue
        const gap=horizontal(a,b)-widths[i]-widths[j]
        if(gap<least){least=gap;where=a.id+' and '+b.id+' at tick '+tick}
      }
    }
  }
  return {least,where,speed,spin,clearance}
}

const sample=[2481,388,917,10].map(patrol)
test('mixed rafts keep space between their bodies without collisions or grounding',()=>{
  for(const s of sample){
    assert.ok(s.least>.025,s.where+' gap '+s.least)
    assert.ok(s.clearance>.03,'water clearance '+s.clearance)
  }
})
test('a change of heading or feeding state keeps plausible speeds and smooth turns',()=>{
  for(const s of sample){
    assert.ok(s.speed<.91,'translation '+s.speed+' m/s')
    assert.ok(s.spin<2.3,'turn '+s.spin+' radians/s')
  }
})
