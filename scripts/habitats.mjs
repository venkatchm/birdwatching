// Photograph the actual seed at trail height. Test all habitats without
// staging birds, removing vegetation or modifying positions in the flock.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {register} from 'tsx/esm/api'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
register()
const {trailX}=await import('../src/sim/land.ts')
const {species}=await import('../src/sim/optics.ts')
const {fauna}=await import('../src/sim/fauna.ts')

const preferred={
  roller:['roller-branch-0',-48],myna:['myna-branch-2',-48],kingfisher:['kingfisher-branch-1',-48],
  beeEater:['beeEater-branch-6',-48],
  egret:['shallows',-48],wagtail:['mudflat',-31.3],cormorant:['timber',-48],
  stilt:['stilt-4',-11.1],woodSand:['woodSand-5',-11.1],marshSand:['marshSand-4',-13.2],commonSand:['commonSand-0',-29.6],
  waterhen:['waterhen-0',6.02],swamphen:['swamphen-0',12.43],coot:['coot-0',87.68],
  greyHeron:['greyHeron-0',99.42],purpleHeron:['purpleHeron-0',67.32],pondHeron:['pondHeron-0',37.15],
  nightHeron:['nightHeron-0',107.45],yellowBittern:['yellowBittern-0',43.91],blackBittern:['blackBittern-0',54.19],cinnamon:['cinnamon-0',60.36],
  bronzeWing:['bronzeWing-0',75.53],pheasant:['pheasant-1',77.3],pelican:['pelican-0',21.76],spotDuck:['spotDuck-0',21.96],
  greatEgret:['greatEgret-1',-47],intermediate:['intermediate-0',-48],stork:['stork-2',-45.9],
  ibis:['ibis-4',-110],glossy:['glossy-1',-124.9],cattle:['cattle-0',-108.3],harrier:['watcher',-11.11],
  littleHeron:['littleHeron-0',-74.26],reef:['reef-0',-111.1],moorhen:['moorhen-0',79.83],watercock:['watercock-0',30.05]
}

export async function survey(root,args){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const mobile=args.includes('mobile')
  const width=mobile?390:1280,height=mobile?844:800,dir='.work/habitats'+(mobile?'-mobile':'')
  mkdirSync(dir,{recursive:true})
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  try {
    await page.goto(root+'?dev=1&seed=2481&pause&hideDev')
    await page.locator('#app[data-ready]').waitFor({timeout:16000})
    const names=args.find(s=>s.includes(',')||species.includes(s))?.split(',')??species
    const summary=[]
    await page.evaluate(()=>{
      const m=window.marsh
      m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
      m.act({type:'zoom',value:11})
      m.step(78)
    })
    const snap=await page.evaluate(()=>window.marsh.snapshot())
    for(const name of names){
      const others=snap.birds.filter(b=>b.species===name)
      assert.ok(others.length,name+' absent')
      const [id,defaultZ]=preferred[name]??[others[0].id,others[0].z]
      const candidates=[]
      const offsets=args.includes('probe')?[0,-.25,.25,-.6,.6,-1.2,1.2,-2,2,-3,3,-4.4,4.4,-6,6]:[0]
      for(const delta of offsets){
        const z=defaultZ+delta,x=trailX(z)
        const report=await page.evaluate(async({x,z,id})=>{
          const m=window.marsh
          m.act({type:'view',x,z,yaw:1.57,pitch:0})
          const bird=m.subjects().find(b=>b.id===id)
          const b=bird.center,p=m.snapshot().player
          const dx=b.x-x,dz=b.z-z
          const yaw=Math.atan2(dx,dz),pitch=Math.atan2(b.y-p.y,Math.hypot(dx,dz))
          const range=Math.hypot(dx,b.y-p.y,dz)
          m.act({type:'view',x,z,yaw,pitch})
          m.act({type:'focus',value:range})
          m.step(0)
          const capture=await m.capture()
          const target=m.frame().find(q=>q.id===id)
          return {id,x,z,yaw,pitch,range,visible:capture.visible.includes(id),winner:capture.target?.id??'',pixels:capture.pixels[id],extent:target?.extent??0}
        },{x,z,id})
        candidates.push(report)
      }
      const best=[...candidates].sort((a,b)=>b.pixels-a.pixels)[0]
      const worst=[...candidates].sort((a,b)=>a.pixels-b.pixels)[0]
      const chosen=args.includes('probe')?best:candidates[0]
      const {pixels,extent,winner}=chosen
      const scale=(pixels/Math.max(1,512*extent)**2).toFixed(3)
      console.log(name, id===winner?'OK':'MISS → '+winner, pixels, scale, 'at',chosen.z.toFixed(2),offsets.length>1?'min '+worst.pixels+' at '+worst.z.toFixed(2):'')
      summary.push({name,...chosen,candidates})
      if(args.includes('probe')){
        await page.evaluate(({x,z,yaw,pitch,range})=>{
          window.marsh.act({type:'view',x,z,yaw,pitch})
          window.marsh.act({type:'focus',value:range})
          window.marsh.step(0)
        },chosen)
      }
      await page.waitForTimeout(120)
      await page.evaluate(()=>window.marsh.step(0))
      await page.screenshot({path:dir+'/'+name+'.png'})
    }
    for(let at=0;at<names.length;at+=12){
      const cols=mobile?4:3,rows=12/cols,dx=mobile?215:338,dy=mobile?270:201
      const tiles=await Promise.all(names.slice(at,at+12).map(async (name,i)=>{
        const input=await sharp(dir+'/'+name+'.png').extract({left:mobile?10:225,top:mobile?182:128,width:mobile?370:830,height:mobile?480:544}).resize(dx,dy).png().toBuffer()
        return {input,left:i%cols*dx,top:Math.floor(i/cols)*dy}
      }))
      await sharp({create:{width:cols*dx,height:rows*dy,channels:3,background:'#212522'}}).composite(tiles).png().toFile(dir+'/sheet'+at/12+'.png')
    }
    const file=dir+'/'+(args.includes('probe')?'probe':'walk')+'.json'
    writeFileSync(file,JSON.stringify(summary,null,2))
    assert.deepEqual(errors,[])
    assert.ok((await page.evaluate(()=>window.marsh.trace())).actions.every(a=>a.action.type!=='stage'))
    assert.equal(summary.filter(q=>q.winner===q.id).length,names.length)
  }finally{await browser.close()}
}
