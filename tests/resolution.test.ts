import assert from 'node:assert/strict'
import {test} from 'node:test'
import {PhoneResolution,fieldSettings,iPhoneSafari,initialQuality} from '../src/render/resolution'

const ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Mobile/15E148 Safari/604.1'

test('only high density touch Safari on iPhone opts into Automatic',()=>{
  assert.equal(iPhoneSafari(ua,true,3),true)
  assert.equal(iPhoneSafari(ua,true,2),true)
  assert.equal(iPhoneSafari(ua,false,3),false)
  assert.equal(iPhoneSafari(ua,true,1),false)
  assert.equal(iPhoneSafari(ua.replace(/iPhone/g,'iPad'),true,3),false)
  assert.equal(iPhoneSafari(ua.replace('Version/26.4','CriOS/131.0'),true,3),false)
  assert.equal(iPhoneSafari(ua.replace('Version/26.4','FxiOS/130'),true,3),false)
  assert.equal(initialQuality(null,true,true),'auto')
  assert.equal(initialQuality('auto',false,false),'high')
  assert.equal(initialQuality('auto',true,false),'light')
  for(const q of ['light','balanced','high'] as const)assert.equal(initialQuality(q,true,true),q)
})

test('the original desktop settings and the Safari light option stay intact',()=>{
  assert.deepEqual(fieldSettings('light',false,3),{scale:1,pixels:760000,mirror:.32,samples:1})
  assert.deepEqual(fieldSettings('balanced',false,3),{scale:1.25,pixels:1550000,mirror:.48,samples:2})
  assert.deepEqual(fieldSettings('high',false,3),{scale:1.5,pixels:2800000,mirror:.64,samples:4})
  assert.deepEqual(fieldSettings('light',true,3),fieldSettings('light',false,1))
  for(const q of ['auto','balanced','high'] as const){
    const s=fieldSettings(q,true,3)
    assert.equal(s.samples,1)
    assert.ok(s.pixels<=3000000)
    assert.equal(s.scale,q==='balanced'?2:3)
  }
})

function simulate(controller:PhoneResolution,fps:number,seconds:number){
  const changes:number[]=[]
  for(let i=0;i<fps*seconds;i++)if(controller.sample(1/fps))changes.push(controller.scale)
  return changes
}

test('30 Hz, a single long frame and a brief stutter leave iPhone detail at full resolution',()=>{
  const r=new PhoneResolution(3)
  assert.deepEqual(simulate(r,30,16),[])
  assert.equal(r.sample(2),false)
  assert.deepEqual(simulate(r,60,4),[])
  assert.deepEqual(simulate(r,18,1),[])
  assert.deepEqual(simulate(r,60,3),[])
  assert.equal(r.scale,3)
})

test('sustained pressure reduces detail in stages, with slow recovery and no repeated resizes at the limits',()=>{
  const r=new PhoneResolution(3)
  assert.deepEqual(simulate(r,20,3),[2])
  assert.deepEqual(simulate(r,30,8),[])
  assert.deepEqual(simulate(r,20,8),[1.5,1])
  assert.deepEqual(simulate(r,12,10),[])
  assert.deepEqual(simulate(r,60,12),[])
  assert.deepEqual(simulate(r,60,44),[1.5,2,3])
  assert.deepEqual(simulate(r,60,24),[])
  const older=new PhoneResolution(2)
  assert.equal(older.scale,2)
  assert.deepEqual(simulate(older,18,4),[1.5,1])
  assert.deepEqual(simulate(older,60,65),[1.5,2])
})

test('manual modes report real intervals, including long frames, without changing resolution',()=>{
  const r=new PhoneResolution(3,false)
  assert.equal(r.fps,undefined)
  assert.deepEqual(simulate(r,4,5),[])
  assert.equal(r.fps,4)
  assert.deepEqual(simulate(r,60,5),[])
  assert.equal(Number(r.fps).toFixed(1),'60.0')
  assert.equal(r.scale,3)
})
