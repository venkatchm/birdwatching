import {test} from 'node:test'
import assert from 'node:assert/strict'
import {examine,flick,glance} from '../src/render/behaviour'
import {species} from '../src/sim/optics'

test('every study cycles through its own poses without extrapolating a shape key',()=>{
  for(const id of species){
    for(const pose of ['rest','glide',id==='cormorant'?'dry':'feed'] as const){
      let lowest=1,highest=0
      for(let i=0;i<=612;i++){
        const sample=examine(id,pose,i/100)
        for(const value of Object.values(sample))assert.ok(Number.isFinite(value))
        assert.ok(sample.feed>=0&&sample.feed<=1)
        assert.equal(sample.fly,+(pose==='glide'))
        assert.equal(sample.dry,+(pose==='dry'))
        lowest=Math.min(lowest,sample.feed)
        highest=Math.max(highest,sample.feed)
      }
      assert.equal(lowest,0)
      assert.equal(highest,+(pose==='feed'))
    }
  }
})

test('the wagtail pumps in bouts and rests. Still intervals separate scans',()=>{
  const values=Array.from({length:375},(_,i)=>flick(i/100))
  const peaks=values.filter((f,i)=>f>.225&&f>values[i-1]&&f>=values[i+1])
  assert.equal(peaks.length,3)
  assert.ok(peaks[0]>peaks[1])
  assert.ok(values.filter(v=>v<.024).length>230)
  assert.ok(Math.max(...values)<.45)
  assert.equal(glance(.84),glance(1.26))
  assert.ok(glance(2.6)<0)
  assert.equal(glance(6.43),glance(0))
})

test('quarter-speed flight retains faster shorebird wingbeats than large waders',()=>{
  const cycles=(id:'woodSand'|'stilt'|'stork')=>examine(id,'glide',4).flap/(2*Math.PI)
  assert.ok(cycles('woodSand')>cycles('stilt')&&cycles('stilt')>cycles('stork'))
  assert.ok(cycles('woodSand')>7&&cycles('woodSand')<9)
})
