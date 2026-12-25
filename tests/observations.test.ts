import { test } from 'node:test'
import assert from 'node:assert/strict'
import { candidates, type Subject, type Lens } from '../src/sim/optics'
import { decide, type Photograph } from '../src/sim/journal'

const lens: Lens = { at:{x:0,y:1.5,z:0}, yaw:0, pitch:0, aspect:1.5, fov:Math.PI/3, power:1, focus:10 }
const wader: Subject = { id:'a', species:'egret', center:{x:0,y:1.5,z:8}, size:.55, hidden:false }
const wall = { min:{x:-1,y:0,z:3}, max:{x:1,y:2,z:4} }
test('visible, blocked and out-of-frame subjects, with the camera looking north',()=>{
  assert.equal(candidates(lens,[wader],[])[0]?.id,'a')
  assert.equal(candidates(lens,[wader],[wall]).length,0)
  assert.equal(candidates(lens,[wader],[{min:{x:-1,y:0,z:9},max:{x:1,y:2,z:10}}]).length,1)
  assert.equal(candidates({...lens,yaw:Math.PI},[wader],[]).length,0)
  assert.equal(candidates(lens,[{...wader,center:{x:9,y:1.5,z:8}}],[]).length,0)
  assert.equal(candidates(lens,[{...wader,hidden:true}],[]).length,0)
})
test('the nearer bird wins on the same line of sight independent of array order',()=>{
  const diver: Subject = {...wader,id:'b',species:'cormorant',center:{x:0,y:1.5,z:6}}
  for (const subjects of [[wader,diver],[diver,wader]]) {
    assert.equal(candidates(lens,subjects,[])[0].species,'cormorant')
  }
})
test('power helps distant marks but poor manual focus cannot earn a sighting',()=>{
  const migrant: Subject={...wader,id:'w',species:'wagtail',size:.18,center:{x:0,y:1.5,z:25}}
  assert.equal(candidates(lens,[migrant],[]).length,0)
  const high={...lens,fov:.14,power:8,focus:25}
  assert.equal(candidates(high,[migrant],[])[0]?.species,'wagtail')
  assert.equal(candidates({...high,focus:3},[migrant],[]).length,0)
})
const shot: Photograph = { key:'visit/a', subject:'egret', taken:312, seconds:24000, at:'Shallows', image:'data:image/jpeg;base64,AA', power:6, range:11, behavior:'rest' }
test('unconfirmed observations have no ID and can be confirmed only against the original bird',()=>{
  const held=decide(shot,null)
  assert.equal(held.kind,'saved')
  if(held.kind!=='saved')throw new Error()
  assert.equal(held.record.identified,false)
  for(const id of ['wagtail','cormorant'] as const) assert.equal(decide(shot,id,held.record).kind,'mismatch')
  const verified=decide(shot,'egret',held.record)
  assert.equal(verified.kind,'saved')
  if(verified.kind!=='saved')throw new Error()
  assert.equal(verified.record.identified,true)
  assert.equal(verified.record.image,shot.image)
  assert.equal(decide({...shot,taken:337},'egret',verified.record).kind,'duplicate')
  assert.equal(decide(shot,null,verified.record).kind,'duplicate')
  assert.equal(decide({...shot,key:'visit2/a'},'egret').kind,'saved')
})
