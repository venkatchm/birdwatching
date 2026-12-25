// Combine the two real depth-buffer trials with a different browser session
// using the checked-in trail positions. Keep the independent fixture read-only.
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import original from '../tests/fixtures/winter-positions.json' with {type:'json'}
import branches from '../tests/fixtures/branches-positions.json' with {type:'json'}
assert.equal(original.length,36)
assert.equal(branches.length,4)
const stops=[...original,...branches]

const json=path=>JSON.parse(readFileSync(path,'utf8'))
assert.equal(stops.length,40)
assert.equal(new Set(stops.map(s=>s.name)).size,40)
const root='.work/almanac-release/'
const collection=json(root+'survey.json')
assert.equal(collection.root,'http://127.0.0.1:4173/')
assert.deepEqual(collection.errors,[])
const names=stops.map(s=>[s.name,s.id])
assert.deepEqual(collection.visits.map(s=>[s.name,s.id]),names)
assert.equal(collection.visits.filter(v=>v.alternate).length,4)
assert.equal(collection.visits.filter(v=>v.hasVoice).length,5)
const measurements=[]
for(const [folder,width,height] of [['habitats',1280,800],['habitats-mobile',390,844]]){
  const rows=json('.work/'+folder+'/walk.json')
  assert.deepEqual(rows.map(s=>[s.name,s.id]),names)
  const subjects=rows.map(({candidates,...item},i)=>{
    assert.equal(candidates.length,1)
    assert.equal(item.winner,stops[i].id)
    assert.ok(item.visible&&item.pixels>=5,item.name+' visibility')
    assert.equal(item.z,stops[i].z)
    assert.ok(Math.abs(item.x-stops[i].x)<.01)
    return item
  })
  measurements.push({width,height,deviceScaleFactor:1,subjects})
}
writeFileSync('evidence/rising-visibility.json',JSON.stringify({
  seed:2481,tick:78,zoom:11,
  method:'On-trail views at walking height with manual focus. The camera uses the world position to aim. The shutter uses normal geometry, visibility, water, depth and selection. No birds were moved or staged.',
  measurements
},null,2)+'\n')
for(const [from,to] of [['survey.json','collection.json'],['complete.png','all.png'],['rising.png','chapter.png']]){
  copyFileSync(root+from,'evidence/rising-'+to)
}
for(const name of ['waterhen','swamphen','stork']){
  copyFileSync('.work/habitats/'+name+'.png','evidence/rising-'+name+'.png')
}
console.log('Matched 80 on-trail exposures with 40 recorded targets and a 40-photo journal.')
