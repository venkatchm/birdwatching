import { test } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {replay,type Trace} from '../src/sim/marsh'
import cover from '../src/sim/cover.json' with {type:'json'}

// This browser recording is an immutable reference, independent of the
// current frame timing or test runner. No test refreshes the fixture.
test('the first verified Chrome field walk still produces all 45 original events',()=>{
  const recording:Trace=JSON.parse(readFileSync(new URL('../evidence/field-walk.json',import.meta.url),'utf8'))
  assert.equal(recording.ticks,427)
  assert.equal(recording.seed,2481)
  assert.equal(recording.events.length,45)
  assert.ok(!recording.actions.some(({action})=>['stage','view','clock'].includes(action.type)))
  const walked=replay(recording)
  assert.deepEqual(walked.trace().events,recording.events)
  assert.deepEqual(walked.trace().events.filter(e=>e.type==='photo'),[
    {tick:26,type:'photo',detail:'shallows'},
    {tick:80,type:'photo',detail:'timber'},
    {tick:427,type:'photo',detail:'mudflat'}
  ])
  assert.equal(walked.snapshot().player.z,-32.99308476)
})

test('the original WorldCover crop and its attribution stay intact',()=>{
  assert.equal(cover.tile,'N12E078')
  assert.equal(cover.license,'CC BY 4.0')
  assert.equal(cover.doi,'https://doi.org/10.5281/zenodo.7254221')
  assert.match(cover.source,/Contains modified Copernicus Sentinel data/)
  assert.deepEqual(cover.crop,[26648,24626,26670,24659])
  assert.equal(cover.rows.length,33)
  assert.ok(cover.rows.every(r=>r.length===22))
  assert.deepEqual([40,80,90].map(k=>cover.rows.flat().filter(v=>v===k).length),[3,398,325])
})
