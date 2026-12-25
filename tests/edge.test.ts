import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Marsh,replay} from '../src/sim/marsh'
import {trailOffset,trailX,ground} from '../src/sim/land'
import {distance,angle} from '../src/sim/math'
import {guide} from '../src/fieldGuide'
import {species} from '../src/sim/optics'
import {visit} from '../src/sim/route'
import {stations} from '../src/sim/perches'

const forms=['Indian Roller','Common Myna','White-throated Kingfisher','Asian Green Bee-eater']
test('the western water and the left side of the opening are occupied, with four distinct tree species',()=>{
  for(const seed of [2481,7,4173]){
    const m=new Marsh(seed)
    assert.ok(m.birds.filter(b=>trailOffset(b.x,b.z)<-6).length>=25)
    assert.ok(m.frame(1.6).some(b=>b.u<.21&&forms.includes(guide[b.species].name)))
    for(const name of forms){
      const id=species.find(s=>guide[s].name===name)
      assert.ok(id,name)
      const perched=m.birds.filter(b=>b.species===id&&b.y>1)
      assert.ok(perched.length>=2,name)
      assert.ok(perched.some(b=>trailOffset(b.x,b.z)<0),name+' on the inland side')
      assert.match(guide[id].tamil,/\p{Script=Tamil}/u)
    }
  }
})

test('the added flock leaves western water in a wave, flies together and settles, with a repeatable trace',()=>{
  const m=new Marsh(2481)
  const original=m.birds.filter(b=>b.z>-54&&b.z<-40&&trailOffset(b.x,b.z)<-6&&b.y<0)
  assert.ok(original.length>=11,'no nearby raft')
  const airborne=new Set(),first=new Set()
  let high=0,near=0,fastest=0
  for(let tick=0;tick<30*48;tick++){
    const last=original.map(b=>({x:b.x,y:b.y,z:b.z,yaw:b.yaw}))
    m.advance(1)
    let up=0
    for(const [i,b] of original.entries()){
      fastest=Math.max(fastest,distance(last[i],b)*30)
      assert.ok(Math.abs(angle(b.yaw-last[i].yaw))<.4)
      if(b.state==='fly'){
        if(!airborne.has(b.id))first.add(tick)
        airborne.add(b.id)
        if(b.y>1.6)up++
        if(distance(m.player,b)<18&&b.y>3.2)near++
      }else assert.ok(b.y>ground(b.x,b.z),'out of water at tick '+tick)
    }
    high=Math.max(high,up)
  }
  assert.ok(high>=9&&first.size>4&&near>10,'staggered close pass')
  assert.ok(fastest<24,'teleport at '+fastest+' m/s')
  assert.ok(original.every(b=>b.state!=='fly'))
  assert.deepEqual(replay(m.trace()).snapshot(),m.snapshot())
})

test('quiet footfalls leave a longer observation window, then the same roller changes branches and returns',()=>{
  function passage(quiet:boolean){
    const m=new Marsh(2481)
    const b=m.birds.find(b=>b.species==='roller')!
    const start=b.home
    m.act({type:'look',yaw:.745-m.player.yaw,pitch:0})
    m.act({type:'walk',forward:1,right:0,quiet})
    let liftedAt=0,landed=false,alert=false,returned=false
    for(let tick=0;tick<900;tick++){
      const last={x:b.x,y:b.y,z:b.z}
      m.advance(1)
      assert.ok(distance(b,last)*30<11)
      assert.ok(distance(m.player,b)>.95)
      if(b.state==='alert')alert=true
      if(b.state==='fly'){
        if(!liftedAt)liftedAt=m.steps
        assert.equal(b.hasPrey,false)
        continue
      }
      if(distance(b,start)>.01){
        assert.ok(distance(b,stations[0].b)<.0001)
        landed=true
      }else if(landed){returned=true;break}
    }
    assert.ok(alert&&landed&&returned)
    assert.deepEqual(replay(m.trace()).snapshot(),m.snapshot())
    return liftedAt
  }
  assert.ok(passage(true)>passage(false)+1)
})

test('waiting at Reed walk draws a kingfisher into the western opening without spawning or jumping',()=>{
  for(const seed of [2481,67,314]){
    const m=new Marsh(seed)
    const bird=m.birds.find(b=>b.species==='kingfisher'&&b.z>30)!
    const from={x:bird.x,y:bird.y,z:bird.z}
    // Wait somewhere outside all three duck launch areas. The default
    // starting spot is itself the first crossing's viewing window.
    visit(m,'lilies',1.6)
    m.advance(330)
    assert.equal(distance(bird,from),0,'no walk-by at a distant site')
    visit(m,'reeds',1.6)
    const far=distance(bird,m.player)
    let airborne=0
    for(let i=0;i<300;i++){
      const last={x:bird.x,y:bird.y,z:bird.z}
      m.advance(1)
      assert.ok(distance(bird,last)*30<12)
      if(bird.state==='fly')airborne++
    }
    assert.ok(airborne>=18,'no arrival')
    assert.ok(distance(bird,m.player)<far-1.5)
    assert.ok(distance(bird,stations[11].a)<.001)
    assert.equal(bird.state,'rest')
    assert.ok(!m.trace().events.some(e=>e.detail.startsWith('crossing-')&&e.detail.endsWith(' fly')))
    assert.deepEqual(replay(m.trace()).snapshot(),m.snapshot())
  }
})
