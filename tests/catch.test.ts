import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Marsh} from '../src/sim/marsh'

test('the Great Egret opposite the starting rail lifts a catch after its first full strike',()=>{
  const marsh=new Marsh(2481)
  const bird=marsh.birds.find(b=>b.id==='greatEgret-1')!
  let contact=false
  for(let i=0;i<285;i++){
    marsh.advance(1)
    if(bird.feeding>.98)contact=true
    if(contact&&bird.feeding<.42){
      assert.equal(bird.hasPrey,true,'bill came up empty at tick '+(i+1))
      return
    }
  }
  assert.fail('no full strike and recovery')
})

// Observe the visible movement rather than assuming a particular duration
// or success rate. Scanning the ground without striking is allowed.
test('all 35 surface feeders carry food as the bill clears a completed strike, including in flocks',()=>{
  const m=new Marsh(2481)
  const down=new Set<string>(),types=new Set<string>(),failures:string[]=[]
  let completed=0,many=0
  for(let tick=1;tick<=2700;tick++){
    m.advance(1)
    let together=0
    for(const b of m.birds){
      if(b.state!=='feed'){down.delete(b.id);continue}
      if(b.feeding>=.98)down.add(b.id)
      if(b.feeding<.42&&down.delete(b.id)){
        completed++
        types.add(b.species)
        if(!b.hasPrey)failures.push(b.id+' @ '+tick)
      }
      if(b.feeding<.42&&b.hasPrey&&b.z>-55&&b.z<-41)together++
    }
    many=Math.max(together,many)
  }
  assert.equal(failures.length,0,failures.length+' of '+completed+' empty, starting with '+failures.slice(0,4))
  assert.ok(completed>=550)
  assert.equal(types.size,35)
  assert.ok(types.has('myna'))
  assert.ok(many>=2,'never saw two independent catches at the opening pool')
})

test('a bird startled during the first circuit does not drop food at the alert or retreat transition',()=>{
  const m=new Marsh(2481)
  m.act({type:'view',x:-67,z:-11.11,yaw:1.397,pitch:-.081})
  let interruptions=0
  for(let tick=0;tick<750;tick++){
    const eating=m.birds.filter(b=>b.hasPrey&&b.state==='feed')
    m.advance(1)
    for(const b of eating){
      if(b.state==='feed')continue
      interruptions++
      assert.ok(b.hasPrey,b.id+' lost food upon entering '+b.state+' at tick '+m.tick)
    }
    assert.ok(!m.birds.some(b=>b.state==='fly'&&b.hasPrey))
  }
  assert.ok(interruptions>0,'expected overlapping feeding and retreat')
})
