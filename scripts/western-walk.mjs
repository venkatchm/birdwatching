// Walk the entire bank, including the six sheltered perches. The two routes
// begin on the opening rail. Input is stepped for reproducibility. Aiming
// uses fixed branch coordinates and no bird coordinates or camera jumps.
import {chromium} from 'playwright'
import {register} from 'tsx/esm/api'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
register()
const {trailX}=await import('../src/sim/land.ts')
const {replay}=await import('../src/sim/marsh.ts')

// Intended individual, where to stop walking and what point to watch.
const routes={
  north:[
    ['myna-branch-9',-30.35,-60.45,2.23,-28.44],
    ['beeEater-branch-10',18.21,-74.29,1.90,20.10],
    ['kingfisher-branch-11',37.56,-69.23,1.51,39.43],
    ['roller-branch-12',61.30,-79.09,2.49,63.19],
    ['beeEater-branch-13',100.44,-76.52,1.78,102.32]
  ],
  south:[['kingfisher-branch-7',-81.16,-82.87,1.73,-83.05]]
}

// Aim at successive paving points and apply real foot speed. No view
// action. Compute the walking intervals from the length of each chord.
function path(z,to){
  const segments=[],sign=Math.sign(to-z)
  while(Math.abs(to-z)>.002){
    const end=z+sign*Math.min(1.47,Math.abs(to-z))
    segments.push([trailX(end),end])
    z=end
  }
  return segments
}
const root=process.env.GAME_URL??'http://127.0.0.1:4173/'
const folder='.work/approach'
mkdirSync(folder,{recursive:true})
const rows=[],errors=[]
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  for(const [width,height] of [[1280,800],[390,844]]){
    for(const [route,places] of Object.entries(routes)){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500})
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.goto(root+'?dev&hideDev&seed=2481&pause')
      await page.locator('#app[data-ready]').waitFor({timeout:15000})
      let z=-48
      for(const [id,stop,x,y,bz] of places){
        const arrival=await page.evaluate(async ({id,path,x,y,bz})=>{
          const m=window.marsh
          const aspect=innerWidth/innerHeight
          const aim=(x,y,z)=>{
            const p=m.snapshot().player
            const dx=x-p.x,dz=z-p.z
            m.act({type:'look',yaw:Math.atan2(dx,dz)-p.yaw,pitch:Math.atan2(y-p.y,Math.hypot(dx,dz))-p.pitch})
          }
          m.act({type:'optics',on:false,aspect})
          m.act({type:'walk',forward:1,right:0})
          for(const [u,v] of path){
            const p=m.snapshot().player
            aim(u,p.y-.16,v)
            const steps=Math.round(Math.hypot(u-p.x,v-p.z)*30/1.89)
            if(steps)m.step(steps)
          }
          m.act({type:'walk',forward:0,right:0})
          m.step(1)
          const player=m.snapshot().player
          const arrived=m.snapshot().tick
          m.act({type:'optics',on:true,aspect})
          aim(x,y,bz)
          m.act({type:'zoom',value:6})
          m.step(35)
          const before=await m.capture()
          return {player,arrived,before:before.pixels[id]??0}
        },{id,path:path(z,stop),x,y,bz})
        z=stop
        await page.screenshot({path:folder+'/'+width+'-'+id+'-empty.png'})
        const after=await page.evaluate(async id=>{
          const m=window.marsh
          m.step(158)
          const view=await m.capture()
          const b=m.snapshot().birds.find(b=>b.id===id)
          return {tick:m.snapshot().tick,target:view.target?.id,pixels:view.pixels[id]??0,
            state:b.state,range:view.target?.range,visible:view.visible.includes(id)}
        },id)
        await page.waitForTimeout(200)
        await page.screenshot({path:folder+'/'+width+'-'+id+'.png'})
        const sample={width,height,route,id,stop,...arrival,...after}
        rows.push(sample)
        console.log(width,route,id,'at',arrival.player.z,'pixels',arrival.before,'→',after.pixels,'winner',after.target)
      }
      const trace=await page.evaluate(()=>window.marsh.trace())
      const final=await page.evaluate(()=>window.marsh.snapshot())
      assert.ok(trace.actions.every(a=>['look','walk','optics','zoom','photo','stride','arrive'].includes(a.action.type)))
      assert.ok(trace.actions.every(a=>a.action.type!=='arrive'||a.tick===0))
      const check=replay(trace)
      assert.deepEqual(check.snapshot(),final)
      assert.deepEqual(check.trace().events,trace.events)
      for(const place of rows.filter(r=>r.route===route&&r.width===width)){
        const flight=trace.events.find(e=>e.type==='state'&&e.detail===place.id+' fly')
        const rest=trace.events.find(e=>e.type==='state'&&e.detail===place.id+' rest'&&e.tick>flight?.tick)
        Object.assign(place,{flight:flight?.tick,rest:rest?.tick})
      }
      await page.close()
    }
  }
  assert.deepEqual(errors,[])
  assert.equal(rows.length,12)
  const report=JSON.stringify({seed:2481,method:'Walk and turn only, stepped clock, 6×. Two independent directions from trailhead. Same branch before and after waiting. Both traces replayed for each viewport.',rows},null,2)+'\n'
  writeFileSync(folder+'/report.json',report)
  for(const r of rows){
    assert.ok(Math.abs(r.player.z-r.stop)<.052,r.id+' arrival')
    assert.ok(r.flight>r.arrived+35&&r.rest>r.flight&&r.rest<=r.tick,r.id+' arrival flight')
    assert.equal(r.before,0,r.id+' already in view')
    assert.equal(r.state,'rest',r.id+' did not land')
    assert.equal(r.target,r.id,r.id+' failed selection at '+r.width)
    assert.ok(r.visible&&r.pixels>100,r.id+' unclear at '+r.width)
  }
  writeFileSync('evidence/western-approach.json',report)
  console.log('All six sheltered perches reached on foot and photographed in both viewports.')
}finally{await browser.close()}
