// Follow the actual visit frame by frame in the headless model. This
// checks the whole habitat, including individuals outside the camera view.
// It complements the independent photo tests, which use real WebGL pixels.
import {register} from 'tsx/esm/api'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
register()
const {Marsh}=await import('../src/sim/marsh.ts')
const file='evidence/morning-trace.json'
const input=JSON.parse(readFileSync(file,'utf8'))
assert.equal(input.version,5)
const m=new Marsh(input.seed,input.version)
const down=new Map(),species=new Set(),foods={},first={},photos=[],empty=[]
let complete=0,interrupted=0
function advance(end){
  assert.ok(end>=m.tick&&end<=input.ticks)
  while(m.tick<end){
    m.advance(1)
    for(const b of m.birds){
      // Use the reach and recovery motion to find a strike. Do not use
      // catch events to choose which attempts to count.
      if(b.state!=='feed'){
        if(down.delete(b.id))interrupted++
        continue
      }
      const reach=b.feeding
      if(reach>=.98&&!down.has(b.id))down.set(b.id,m.tick)
      if(reach>=.42||!down.has(b.id))continue
      const contact=down.get(b.id)
      down.delete(b.id)
      complete++
      species.add(b.species)
      if(!b.hasPrey||!b.meal){
        empty.push({id:b.id,contact,lift:m.tick})
        continue
      }
      const name=b.meal.kind
      foods[name]=(foods[name]??0)+1
      first[name]??={id:b.id,contact,lift:m.tick}
    }
  }
}
for(const {tick,action} of input.actions){
  advance(tick)
  m.act(action)
  if(action.type!=='photo')continue
  const event=m.trace().events.at(-1)
  assert.equal(event.type,'photo')
  const b=m.birds.find(b=>b.id===event.detail)
  assert.ok(b,'No subject at '+tick)
  photos.push({tick,id:b.id,food:b.hasPrey?b.meal?.kind:null})
}
advance(input.ticks)
assert.deepEqual(m.trace().events,input.events)
assert.equal(photos.length,8)
assert.equal(photos[0].id,'shallows')
assert.equal(photos[0].food,'fish')
assert.equal(photos[7].id,'kingfisher-branch-11')
assert.equal(photos[7].food,'fish')
assert.equal(species.size,35)
assert.ok(complete>550)
assert.deepEqual(empty,[])
assert.equal(Object.values(foods).reduce((sum,n)=>sum+n,0),complete)
const data={
  source:file,seed:input.seed,ticks:input.ticks,
  scope:'Simulated habitat during the recorded walk. Includes off-camera birds. Surface lifts exclude interrupted strikes, unfinished movements and aerial dives. Photos refer to the exact shutter tick.',
  surface:{complete,empty:empty.length,interrupted,unfinished:down.size,feedingSpecies:species.size,foods,first},
  photos
}
writeFileSync('evidence/morning-foraging.json',JSON.stringify(data,null,2)+'\n')
console.log(complete+' completed surface lifts over '+species.size+' species. Both fish held at shutter time.',foods)
