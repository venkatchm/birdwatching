// Local Chrome contact sheets. Each argument is a route and optional action,
// for example 'pause__bin__tick=30:entry' or 'mobile:trail'.
import { chromium } from 'playwright'
import {mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
if(process.argv[2]==='study-book'){
  const {review}=await import('./study-book.mjs')
  await review('http://127.0.0.1:5173/',process.argv[3]==='reuse')
  process.exit(0)
}
if(process.argv[2]==='package'){
  const {portable}=await import('./portable.mjs')
  await portable()
  process.exit(0)
}
if(process.argv[2]==='release'){
  process.env.GAME_URL='http://127.0.0.1:4173/'
  process.argv.splice(2,1)
}
if(process.argv[2]==='dive'){
  const {dive}=await import('./dive.mjs')
  await dive(process.env.GAME_URL??'http://127.0.0.1:5173/')
  process.exit(0)
}
if(process.argv[2]==='encounters'){
  const {encounters}=await import('./encounters.mjs')
  await encounters(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv[3])
  process.exit(0)
}
if(process.argv[2]==='reed-watch'){
  const {watch}=await import('./reed-watch.mjs')
  await watch(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv[3])
  process.exit(0)
}
if(process.argv[2]==='almanac'){
  const {checkAlmanac}=await import('./almanac.mjs')
  await checkAlmanac(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv[3])
  process.exit(0)
}
if(process.argv[2]==='watch'){
  const {player}=await import('./watch-check.mjs')
  await player(process.env.GAME_URL??'http://127.0.0.1:5173/')
  process.exit(0)
}
if(['rising','morning'].includes(process.argv[2])){
  const {walk}=await import('./rising-film.mjs')
  await walk(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv[3],process.argv[2]==='morning')
  process.exit(0)
}
if(process.argv[2]==='plates'){
  const {plates}=await import('./plates.mjs')
  await plates(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv.slice(3))
  process.exit(0)
}
if(process.argv[2]==='habitats'){
  const {survey}=await import('./habitats.mjs')
  await survey(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv.slice(3))
  process.exit(0)
}
if(process.argv[2]==='interactive'){
  const {fieldSession}=await import('./field-session.mjs')
  await fieldSession(process.env.GAME_URL??'http://127.0.0.1:5173/')
  process.exit(0)
}
if(process.argv[2]==='bench'){
  const {benchmark}=await import('./benchmark.mjs')
  await benchmark(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv[3])
  process.exit(0)
}
if(process.argv[2]==='film'){
  const {film}=await import('./film.mjs')
  await film(process.env.GAME_URL??'http://127.0.0.1:5173/',process.argv[3])
  process.exit(0)
}
if(process.argv[2]==='test'){
  const r=spawnSync(process.execPath,['node_modules/@playwright/test/cli.js','test',...process.argv.slice(3)],{stdio:'inherit'})
  process.exit(r.status??1)
}
const browser=await chromium.launch({channel:'chrome',headless:true})
const url=process.env.GAME_URL??'http://127.0.0.1:5173/'
try {
  mkdirSync('.work/qa',{recursive:true})
  const cases=process.argv.length>2?process.argv.slice(2):['pause']
  for(const [i,q] of cases.entries()){
    const [params,action]=q.split(':')
    const mobile=params.includes('mobile')||params.includes('landscape')
    const [width,height]=(process.env.SIZE||(params.includes('landscape')?'844x390':mobile?'390x844':'1440x900')).split('x').map(Number)
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile})
    page.on('console',m=>{if(!['debug','log'].includes(m.type()))console.log(m.type(),m.text().slice(0,2500))})
    page.on('pageerror',e=>console.log('Page error',e))
    page.on('requestfailed',req=>console.log('Failed',req.url(),req.failure()))
    if(params.includes('stillStudy'))await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(url+'?dev=1&hideDev&'+params.replaceAll('__','&'))
    await page.locator('#app[data-ready]').waitFor({timeout:10000})
    const click=s=>page.locator(s).click({timeout:3000})
    const options=new URLSearchParams(params.replaceAll('__','&'))
    if(options.has('pos')){
      await page.evaluate(([[x,z,yaw,pitch,seconds,power],keep])=>{
        window.marsh.act({type:'view',x,z,yaw,pitch})
        if(power){
          window.marsh.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
          window.marsh.act({type:'zoom',value:power})
          if(keep)window.marsh.act({type:'look',yaw:0,pitch:0})
        }
        window.marsh.step(Math.round(30*(seconds??0)))
      },[options.get('pos').split(',').map(Number),options.has('level')])
    }
    if(options.has('walk')&&Number.isFinite(Number(options.get('walk')))){
      await click('#trail')
      await click('[data-act=north]')
      await page.evaluate(({seconds,pan,pitch,zoom,at})=>{
        const m=window.marsh
        m.step(at*30)
        m.act({type:'walk',forward:1,right:0})
        m.step(seconds*30)
        m.act({type:'walk',forward:0,right:0})
        m.act({type:'look',yaw:pan,pitch})
        if(zoom){
          m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
          m.act({type:'zoom',value:zoom})
          m.step(30)
        }
      },{seconds:Number(options.get('walk')),pan:Number(options.get('pan')),pitch:Number(options.get('tilt')),zoom:Number(options.get('power')),at:Number(options.get('at'))})
      console.log('Walk',options.get('walk'),await page.evaluate(async()=>{
        const {visible,target}=await window.marsh.capture(),snap=window.marsh.snapshot()
        return {visible,target:target?.id,at:[snap.player.x,snap.player.z],framed:window.marsh.frame().map(b=>[b.id,b.u,b.v])}
      }))
    }
    if(action==='feed'||action==='photo'||action==='entry'||action==='journal'||action==='record'||action==='guide'||action==='dry'||action==='glide'){
      const species=options.get('bird')??(params.includes('corm')?'cormorant':params.includes('wagtail')?'wagtail':'egret')
      if(species!=='egret'&&!options.has('natural')){
        await page.evaluate(species=>window.marsh.stage(species),species)
        await click('#optics')
        await page.evaluate(()=>window.marsh.step(33))
      }
      await click('#shoot')
      if(action!=='photo'){
        await click('[data-act='+species+']')
        await click('[data-act=save]')
        await page.locator('[data-page=entry]').waitFor({timeout:3000})
        if(options.has('female'))await click('[data-act=female]')
        if(['dry','glide','feed'].includes(action))await click('[data-act='+action+']')
        if(options.has('turn')){
          const turns=Number(options.get('turn'))
          for(let i=0;i<Math.abs(turns);i++)await click('[data-act='+(turns>0?'right':'left')+']')
        }
        if(options.has('orbit') || options.has('scale')){
          const {x,y,width,height}=await page.locator('#specimen').boundingBox()
          await page.mouse.move(x+width/2,y+height/2)
          if(options.has('scale'))await page.mouse.wheel(0,-Math.log(Number(options.get('scale')))*1000)
          if(options.has('orbit')){
            const [az,el]=options.get('orbit').split(',').map(Number)
            await page.mouse.down()
            await page.mouse.move(x+width/2+az/.012,y+height/2+el/.007,{steps:8})
            await page.mouse.up()
          }
        }
        if(['journal','guide','record'].includes(action)){
          await click('[data-act=journal]')
          if(action==='guide')await click('[data-act=guide]')
          if(action==='record')await click('[data-act=photo-0]')
        }
      }
    }else if(action==='trail'||action==='settings')await click('#'+action)
    else if(action==='empty')await click('#open-journal')
    if(params.includes('check')){
      console.log(await page.evaluate(async()=>{
        const cap=await window.marsh.capture()
        const t=performance.now()
        for(let i=0;i<60;i++)await new Promise(requestAnimationFrame)
        return {cap,fps:60000/(performance.now()-t),resolution:window.marsh.resolution()}
      }))
    }
    await page.waitForTimeout(Number(process.env.DELAY||550))
    await page.screenshot({path:'.work/qa/'+i+'.png'})
    await page.close()
  }
} finally {await browser.close()}
