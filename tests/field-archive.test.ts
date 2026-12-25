import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {chapters,members,comparisons,sectionOf} from '../src/chapters'
import {species} from '../src/sim/optics'
import {guide} from '../src/fieldGuide'
import {FieldVoices,voices} from '../src/sim/sounds'
import {Marsh} from '../src/sim/marsh'
import {stops,visit} from '../src/sim/route'
import {trailOffset} from '../src/sim/land'
import {atBay} from '../src/render/trail'

test('every species belongs to one chapter, with a field cue and a selectable set of distinct comparisons',()=>{
  const entries=chapters.flatMap(members)
  assert.deepEqual(entries.sort(),[...species].sort())
  for(const id of species){
    const c=chapters[sectionOf(id)]
    const hint=c.entries[id]!
    assert.ok(hint.length>20&& !hint.toLowerCase().includes(guide[id].name.toLowerCase()))
    const set=comparisons(id)
    assert.ok(set.length>=3&&set.length<=4&&set.includes(id))
    assert.equal(new Set(set).size,set.length)
  }
})

test('each map stop leaves the player within the path and at a low observation rail',()=>{
  const m=new Marsh()
  for(const {id} of stops){
    visit(m,id,1.6)
    assert.ok(Math.abs(trailOffset(m.player.x,m.player.z))<1.38)
    assert.ok(atBay(m.player.z))
    assert.equal(m.birds.length,247)
    assert.ok(m.birds.every(b=>!b.staged))
  }
})
const clips:Record<string,[number,number,string]>={
  stilt:[219029217,1066627,'Ashwin'],waterhen:[305737687,1601771,'Ashwin A'],
  commonSand:[242012851,1202215,'Ashwin A'],nightHeron:[277280934,1430557,'Ashwin A'],
  whistling:[277031179,1428508,'Alen A P']
}
test('only credited field recordings are shipped. Validate each edit against its recorded identity and checksum',()=>{
  const root='public/assets/sound/'
  const catalog=JSON.parse(readFileSync(root+'recordings.json','utf8'))
  const credits=readFileSync('public/credits.html','utf8')
  const files=readdirSync(root).filter(f=>f.endsWith('.mp3')).sort()
  assert.deepEqual(Object.keys(voices).sort(),Object.keys(clips).sort())
  assert.deepEqual(files,['grove','water',...Object.keys(clips)].map(s=>s+'.mp3').sort())
  for(const [id,[observation,sound,author]] of Object.entries(clips)){
    assert.equal(catalog[id].soundID,sound)
    assert.equal(catalog[id].page,'https://www.inaturalist.org/observations/'+observation)
    assert.equal(catalog[id].taxon,guide[id as keyof typeof voices].latin)
    assert.equal(catalog[id].author,author)
    assert.ok(catalog[id].matchingIDs>=2)
  }
  assert.match(catalog.stilt.where,/Pallikaranai/)
  for(const file of files){
    const track=catalog[file.slice(0,-4)]
    assert.equal(createHash('sha256').update(readFileSync(root+file)).digest('hex'),track.outputHash)
    for(const term of [track.page,track.author,track.license])assert.ok(credits.includes(term),term)
    assert.ok(track.windows.every(([a,b]:number[])=>a>=0&&b>a))
  }
})
test('sound follows a documented species and place. The stilt recording plays once each pass and never in a staged case',()=>{
  const m=new Marsh()
  const score=new FieldVoices(m)
  const calls:string[]=[]
  function sample(){
    const call=score.sample()
    if(!call)return
    assert.equal(call.id,call.bird.species)
    assert.ok(!call.bird.submerged)
    calls.push(call.id)
  }
  sample()
  assert.deepEqual(calls,[])
  visit(m,'rising',1.6)
  for(let i=0;i<760;i++){m.advance(3);sample()}
  assert.deepEqual(calls,['stilt','stilt'])
  m.act({type:'stage',species:'waterhen',blocked:false})
  m.advance(10)
  sample();m.advance(110);sample()
  assert.equal(calls.length,2)
  m.act({type:'arrive'})
  m.act({type:'view',x:-71,z:6,yaw:1.6,pitch:-.12})
  sample();m.advance(60);sample()
  assert.equal(calls.at(-1),'waterhen')
})
