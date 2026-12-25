import { test } from 'node:test'
import assert from 'node:assert/strict'
import {Marsh} from '../src/sim/marsh'
import {ground} from '../src/sim/land'

test('swimmers have water below them for every dive and after landing',()=>{
  for(const seed of [2481,7,23,47,111,771,9981]){
    const m=new Marsh(seed)
    const visited=new Set<string>()
    for(let i=0;i<1800;i++){
      m.advance(5)
      for(const b of m.birds){
        if(b.state!=='dive'&&b.state!=='swim')continue
        const y=ground(b.x,b.z)
        assert.ok(y<b.y-.08,b.id+' '+b.state+' at '+[b.x,b.y,b.z]+', bed at '+y)
        visited.add(b.id)
      }
    }
    assert.ok(visited.has('diver'))
    assert.ok(visited.has('north-log'))
  }
})
test('a bird that moves away from the path can still stand at its landing spot',()=>{
  for(const species of ['egret','wagtail'] as const){
    for(const seed of [2481,7,23,47,111,125]){
      const m=new Marsh(seed)
      const b=m.birds.find(b=>b.species===species)!
      const observer={x:b.x-2.2,y:1.6,z:b.z}
      for(let i=0;i<600;i++){
        b.step(observer,i<25?1.5:0,i/30)
        if(i<120 || b.state==='fly')continue
        const y=ground(b.x,b.z)
        assert.ok(y>=(species==='egret'?-.125:0),species+' on ground '+y)
        assert.ok(Math.abs(y-b.y)<.011,species+' foot contact')
      }
    }
  }
})

test('a slow passerby at the first pool keeps a greater margin for the egret than a hurried walker',()=>{
  const pass=(quiet:boolean)=>{
    const m=new Marsh(2481)
    m.advance(1212)
    // A first-time visitor faces the NE bend at this point of the walk.
    m.act({type:'look',yaw:.747-m.player.yaw,pitch:0})
    const start=m.trace().events.length
    m.act({type:'walk',forward:1,right:0,quiet})
    let nearest=Infinity
    for(let i=0;m.player.z< -39 && i<900;i++){
      m.advance(1)
      const b=m.birds[0]
      nearest=Math.min(nearest,Math.hypot(b.x-m.player.x,b.z-m.player.z))
    }
    assert.ok(nearest<5.6)
    return m.trace().events.slice(start).filter(e=>e.detail==='shallows fly')
  }
  assert.ok(pass(false).length>0)
  assert.deepEqual(pass(true),[])
})

test('moving away after an alert gives the bird room to settle',()=>{
  const m=new Marsh()
  m.act({type:'stage',species:'egret',blocked:false,range:5.02})
  m.act({type:'walk',forward:1,right:0})
  m.advance(7)
  assert.equal(m.birds[0].state,'alert')
  m.act({type:'walk',forward:-1,right:0})
  m.advance(43)
  assert.equal(m.birds[0].state,'rest')
  assert.ok(!m.trace().events.some(e=>e.detail.endsWith(' fly')))
})

test('an uncomfortably close approach can still disturb a bird at low speed',()=>{
  const m=new Marsh()
  m.act({type:'stage',species:'wagtail',blocked:false,range:2.19})
  m.act({type:'walk',forward:.58,right:0,quiet:true})
  m.advance(4)
  assert.equal(m.birds[0].state,'fly')
})
