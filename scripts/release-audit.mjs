// Verify the local release after packaging and the browser playthroughs.
// Run from the project root. This only reads the archive and writes the report.
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {register} from 'tsx/esm/api'
import {isDeepStrictEqual} from 'node:util'
import assert from 'node:assert/strict'
register()
const {replay}=await import('../src/sim/marsh.ts')
const files=dir=>readdirSync(dir,{recursive:true}).filter(path=>statSync(dir+'/'+path).isFile()).sort()
const read=path=>readFileSync(path,'utf8')
const json=path=>JSON.parse(read('evidence/'+path+'.json'))
const hash=data=>createHash('sha256').update(data).digest('hex')
const sha=path=>hash(readFileSync(path))
const info=path=>({path,bytes:statSync(path).size,sha256:sha(path)})
const zip='evidence/rising-web.zip'
const entries=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n').filter(s=>!s.endsWith('/'))
const bundle=files('dist')
assert.deepEqual(entries.sort(),[...bundle,'START-HERE.txt'].sort())
const contents=[]
for(const entry of entries){
  assert.ok(!/\.(heic|tiff?|mov|wav|log|mp4|map)$/i.test(entry),entry)
  const path=(entry==='START-HERE.txt'?'docs/':'dist/')+entry
  const bytes=execFileSync('unzip',['-p',zip,entry],{maxBuffer:32<<20})
  assert.equal(hash(bytes),sha(path),entry)
  contents.push({path:entry,bytes:bytes.length,sha256:hash(bytes)})
}
const baseline=read('evidence/first-light-tests.sha256').trim().split('\n')
assert.equal(baseline.length,17)
for(const line of baseline){
  const [expected,path]=line.split('  ')
  assert.equal(sha(path),expected,path)
}
// The original Long Pool assertions fixed exact collection sizes. Check that
// only these six counts changed across the four archived verification files.
const earlier='evidence/pre-tree-line-tests.zip'
assert.equal(sha(earlier),'8e5e1e6139427c84ed90361d7c17f35821470d4af92131f841e57c961188f1f3')
const changes={
  'tests/plumage.test.ts':[['species.length,36','species.length,40']],
  'tests/field-archive.test.ts':[['m.birds.length,187','m.birds.length,247']],
  'tests/e2e/rising.spec.ts':[['toHaveCount(37)','toHaveCount(41)'],['0 / 36','0 / 40'],['1 / 36','1 / 40']],
  'tests/e2e/plumage.spec.ts':[['1 / 36','1 / 40']]
}
for(const [name,counts] of Object.entries(changes)){
  let old=execFileSync('unzip',['-p',earlier,name],{encoding:'utf8'})
  for(const [from,to] of counts){
    assert.ok(old.includes(from),name)
    old=old.replace(from,to)
  }
  assert.equal(read(name),old,name)
}
const tests=read('evidence/rising-node.txt')
assert.match(tests,/ℹ pass 113\b/)
for(const label of ['fail','cancelled','skipped','todo'])assert.ok(tests.includes('ℹ '+label+' 0'))
const browser=json('rising-browser-tests')
assert.ok(browser.tests.length>=52&&browser.tests.every(t=>t.status==='passed'&&t.attempts===1))
const performance=json('rising-performance')
assert.ok(performance.profiles.length===3&&performance.profiles.every(p=>p.samples.length===10&&!p.errors.length
  &&p.samples.some(s=>s.action==='Tree line'&&s.finalPower>=5.99)
  &&p.samples.some(s=>s.action==='Kingfisher dive'&&s.startTick<=385&&s.fishReturned)
  &&p.samples.some(s=>s.action==='West pool takeoff'&&s.flyingWest===11)))
const collection=json('rising-collection')
assert.equal(new Set(collection.visits.map(v=>v.english)).size,40)
assert.equal(collection.visits.filter(v=>v.alternate).length,4)
assert.equal(collection.visits.filter(v=>v.hasVoice).length,5)
assert.deepEqual(collection.errors,[])
const visibility=json('rising-visibility').measurements
const approach=json('western-approach').rows
assert.equal(approach.length,12)
for(const width of [1280,390]){
  const walk=approach.filter(row=>row.width===width)
  assert.deepEqual(walk.map(row=>row.id).sort(),[
    'beeEater-branch-10','beeEater-branch-13','kingfisher-branch-11','kingfisher-branch-7','myna-branch-9','roller-branch-12'
  ])
  for(const r of walk)assert.ok(r.before===0&&r.flight>r.arrived+35&&r.rest>r.flight&&r.rest<=r.tick&&
    r.state==='rest'&&r.pixels>100&&r.visible&&r.target===r.id,r.id+' at '+width)
}
assert.equal(visibility.length,2)
for(const v of visibility){
  assert.equal(v.subjects.length,40)
  assert.ok(v.subjects.every(t=>t.visible&&t.winner===t.id&&t.pixels>=5))
}
const glbs=files('art/models').filter(f=>f.endsWith('.glb'))
assert.equal(glbs.length,88)
const album=json('winter-studies-checks')
assert.equal(album.frames.length,132)
assert.equal(album.checks.length,4)
for(const f of album.frames){
  assert.ok(f.margin>=14)
  assert.ok(glbs.includes(f.id+'.glb'))
  const pose=['rest','feed','glide'].indexOf(f.pose==='dry'?'feed':f.pose)
  assert.equal(sha('evidence/studies/'+f.id+'-'+pose+'.webp'),f.sha256)
}
const credits=JSON.parse(read('public/assets/sound/recordings.json'))
assert.equal(Object.keys(credits).length,7)
for(const [id,credit] of Object.entries(credits)){
  assert.equal(sha('public/assets/sound/'+id+'.mp3'),credit.outputHash)
  if(!['water','grove'].includes(id))assert.equal(sha('evidence/studies/'+id+'.mp3'),credit.outputHash)
}
const players=json('rising-player-tests')
assert.equal(players.length,12)
assert.equal(players.filter(p=>p.mode==='trees'&&p.studies===44).length,2)
const videos=['morning.mp4','rising.mp4','rising-trailer.mp4','rising-reeds.mp4','tree-line.mp4','kingfisher.mp4'].map(name=>{
  const checks=players.filter(r=>r.source===name)
  assert.deepEqual(checks.map(r=>r.kind).sort(),['file','http'])
  assert.ok(checks.every(r=>r.seekSeconds.length===3&&r.audioBytes>0&&r.videoFrames>10))
  return {...info('evidence/'+name),seconds:checks[0].duration,dimensions:checks[0].pixels}
})
const cuts=json('tree-line-cuts')
assert.equal(cuts.length,9)
assert.equal(cuts.reduce((sum,cut)=>sum+cut.framesInCut,0),1800)
const observations=cuts.map(c=>{
  const trace=json('tree-line-traces/'+c.id)
  assert.ok([4,5].includes(trace.version))
  assert.equal(trace.version,c.version)
  assert.ok(trace.ticks>c.tick&&trace.actions.every(a=>a.action.type!=='stage'))
  return info('evidence/tree-line-traces/'+c.id+'.json')
})
const morning=json('morning-trace')
assert.equal(morning.version,5)
assert.equal(morning.events.filter(e=>e.type==='photo').length,8)
assert.ok(morning.actions.every(a=>!['stage','clock','weather'].includes(a.action.type)))
const meals=json('morning-foraging')
assert.equal(meals.ticks,morning.ticks)
assert.equal(meals.seed,morning.seed)
assert.equal(meals.surface.empty,0)
assert.equal(meals.surface.feedingSpecies,35)
assert.equal(meals.surface.complete,Object.values(meals.surface.foods).reduce((sum,n)=>sum+n,0))
assert.deepEqual(meals.photos.map(p=>[p.tick,p.id]),morning.events.filter(e=>e.type==='photo').map(e=>[e.tick,e.detail]))
for(const i of [0,7])assert.equal(meals.photos[i].food,'fish')
observations.push(info('evidence/morning-trace.json'))
const replays=['field-walk','recording-trace','production-trace','rising-trace','rising-production-trace','morning-trace',
  ...cuts.map(t=>'tree-line-traces/'+t.id)].map(name=>{
  const trace=json(name)
  const live=replay(trace).trace()
  assert.equal(live.ticks,trace.ticks,name)
  assert.ok(isDeepStrictEqual(live.events,trace.events),'Divergent events in '+name)
  return {...info('evidence/'+name+'.json'),version:trace.version,ticks:trace.ticks,events:trace.events.length,
    photos:trace.events.filter(e=>e.type==='photo').map(e=>e.detail)}
})
const report={
  game:'First Light · The Rising',archive:info(zip),videos,replays,earlierTests:info(earlier),
  browserTests:browser.tests.length,originalTestFiles:baseline.length,simulationAndAssetTests:113,observations,
  studies:glbs.length/2,validatedShutterAngles:visibility.reduce((s,p)=>s+p.subjects.length,0),
  walkingApproaches:approach.length,walks:info('evidence/western-approach.json'),
  foraging:info('evidence/morning-foraging.json'),
  index:info('evidence/watch.html'),review:info('evidence/winter-studies.html'),
  provenance:info('public/assets/sound/recordings.json'),
  glbs:glbs.map(name=>info('art/models/'+name)),contents
}
writeFileSync('evidence/rising-release.json',JSON.stringify(report,null,2)+'\n')
console.log('Matched '+contents.length+' ZIP members to local files, '+glbs.length+' GLBs, 132 review poses, 7 recordings, 6 videos, '+replays.length+' exact replays and all reports.')
