import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Marsh } from '../src/sim/marsh'

// Reproduced after a random second morning. The larger wader should
// remain the natural foreground of the first frame on a quiet arrival.
// Do not give preference to a species or an encounter ID when choosing.
test('raising the glass on arrival keeps the prominent wader across seeds and screen shapes',()=>{
  for(const aspect of [1.6,390/844,.54,.68,.94,844/390]){
    for(const seed of [1,43,848,228,232,606,2481,1129497345,4294967295]){
      for(const ticks of [0,17,42]){
        const m=new Marsh(seed)
        m.act({type:'arrive',aspect})
        m.advance(ticks)
        const label='seed '+seed+', aspect '+aspect+', tick '+ticks
        assert.equal(m.frame(aspect)[0]?.id,'shallows',label)
        m.act({type:'optics',on:true,aspect})
        m.advance(32)
        const subject=m.act({type:'photo',aspect})
        assert.equal(subject?.id,'shallows',label)
      }
    }
  }
})
test('a deliberate look at the distant swimmer still takes precedence over the wader',()=>{
  for(const seed of [1,43,848,2481]){
    const aspect=1.6,m=new Marsh(seed)
    const swimmer=m.birds.find(b=>b.id==='diver')!.subject
    const dx=swimmer.center.x-m.player.x,dz=swimmer.center.z-m.player.z
    const pitch=Math.atan2(swimmer.center.y-m.player.y,Math.hypot(dx,dz))
    m.act({type:'look',yaw:Math.atan2(dx,dz)-m.player.yaw,pitch:pitch-m.player.pitch})
    assert.ok(m.frame(aspect).some(b=>b.id==='shallows'))
    assert.equal(m.frame(aspect)[0]?.id,'diver')
    m.act({type:'optics',on:true,aspect})
    m.advance(32)
    assert.equal(m.act({type:'photo',aspect})?.id,'diver')
  }
})

test('7,200 quiet arrivals retain the main subject when lifting binoculars',()=>{
  for(const aspect of [1.6,.462,.54,.62,.7,.75,1,2.16]){
    for(let seed=0;seed<900;seed++){
      const m=new Marsh(seed)
      if(aspect<.75)m.act({type:'arrive',aspect})
      m.advance(seed%26)
      m.act({type:'optics',on:true,aspect})
      m.advance(31)
      assert.equal(m.frame(aspect)[0]?.id,'shallows','seed '+seed+', aspect '+aspect)
    }
  }
})
