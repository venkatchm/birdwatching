import { chromium } from 'playwright'
import { mkdirSync,writeFileSync } from 'node:fs'
import { arch,cpus,release,platform } from 'node:os'

// Keep the game running behind a normal viewport. The timings include input,
// UI and rendering. RAF intervals measure browser cadence, not GPU timers.
export async function benchmark(url,label='current'){
  const chrome=await chromium.launch({channel:'chrome',headless:true})
  try {
    const report={
      date:new Date().toISOString(),url,
      description:'Visible headless Chrome. No CPU throttling. Each sample follows a warmup. Mobile profiles change viewport, DPR and touch capability only. All run on the host GPU.',
      hardware:cpus()[0].model,logicalCpus:cpus().length,platform:[platform(),release(),arch()].join(' '),chrome:chrome.version(),profiles:[]
    }
    for(const [name,width,height,scale] of [
      ['desktop',1440,900,1], ['portrait emulation',390,844,3], ['landscape emulation',844,390,3]
    ]){
      const touch=name!=='desktop'
      const page=await chrome.newPage({
        viewport:{width,height},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch
      })
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.goto(url+'?dev=1&hideDev')
      await page.waitForSelector('#app[data-ready]')
      const env=await page.evaluate(()=>{
        const gl=document.getElementById('scene').getContext('webgl2')
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        return {
          webGL:gl.getParameter(gl.VERSION),
          gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
          canvas:window.marsh.resolution(),
          preset:localStorage.getItem('firstLight.quality')||(matchMedia('(pointer:coarse)').matches?'light':'high'),
          readyMs:Math.round(performance.now()),
          encodedBodyBytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.encodedBodySize,0)
        }
      })
      const profile={name,width,height,deviceScaleFactor:scale,...env,samples:[],errors}
      console.log(name,env.gpu,env.canvas,env.readyMs)
      report.profiles.push(profile)
      const viewpoints={'Tree line':'trees','West pool takeoff':'west','Kingfisher dive':'dive'}
      for(const action of ['open water','binoculars','walking north','western trees','Long Pool feeding','Long Pool in flight','reed walk',...Object.keys(viewpoints)]){
        if(viewpoints[action]){
          await page.goto(url+'?dev=1&hideDev&walk='+viewpoints[action])
          await page.locator('#app[data-ready]').waitFor()
          if(action==='West pool takeoff')await page.waitForFunction(()=>window.marsh.snapshot().tick>=110)
          if(action==='Kingfisher dive')await page.waitForFunction(()=>window.marsh.snapshot().tick>=300)
        }
        if(action==='binoculars')await page.locator('#optics').click()
        if(action==='walking north'){
          await page.keyboard.press('m')
          await page.locator('[data-act=north]').click()
          await page.keyboard.down('w')
        }
        if(action==='western trees'){
          await page.keyboard.down('ArrowLeft')
          await page.waitForFunction(()=>window.marsh.snapshot().player.yaw<=-1.4,null,{timeout:5000})
          await page.keyboard.up('ArrowLeft')
        }
        if(action==='Long Pool feeding'||action==='reed walk'){
          await page.keyboard.press('m')
          await page.locator('#destinations').selectOption(action==='reed walk'?'reeds':'rising')
          await page.locator('#paper').waitFor({state:'hidden'})
        }
        if(action==='Long Pool in flight'){
          await page.waitForFunction(()=>window.marsh.passage().age>=14,null,{timeout:12000})
        }
        await page.waitForTimeout(1600)
        const stats=await page.evaluate(async duration=>{
          const frame=()=>new Promise(done=>requestAnimationFrame(()=>done(performance.now())))
          const zero=await frame(),startTick=window.marsh.snapshot().tick
          let t=zero
          const initial=window.marsh.passage()
          const intervals=[]
          while(t-zero<duration){
            const next=await frame()
            intervals.push(next-t)
            t=next
          }
          const elapsed=t-zero
          intervals.sort((a,b)=>a-b)
          const percentile=fraction=>+intervals[Math.min(intervals.length-1,Math.ceil(intervals.length*fraction)-1)].toFixed(2)
          const final=window.marsh.snapshot()
          const flyingWest=final.birds.filter(b=>b.id.startsWith('crossing-spotDuck-')&&b.state==='fly').length
          const fishReturned=final.birds.some(b=>b.id==='kingfisher-branch-11'&&b.state==='rest'&&b.food==='fish')
          return {ms:Math.round(elapsed),frames:intervals.length,fps:+(intervals.length*1000/elapsed).toFixed(1),flyingWest,fishReturned,startTick,
            medianMs:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),over40Ms:intervals.filter(n=>n>40).length,
            elapsedSimulationTicks:final.tick-startTick,finalPower:final.power,finalZ:final.player.z,finalYaw:final.player.yaw,initialPhase:initial.phase,finalPhase:window.marsh.passage().phase}
        },6000)
        if(action==='walking north')await page.keyboard.up('w')
        if(!stats.elapsedSimulationTicks||stats.ms>7000||errors.length)throw Error('Invalid sample '+JSON.stringify({stats,errors}))
        if(action==='binoculars'&&stats.finalPower<5.99)throw Error('Optics were not active')
        if(action==='Tree line'&&(stats.finalPower<5.99||Math.abs(stats.finalYaw-.399)>.03))throw Error('Missed the roller')
        if(action==='West pool takeoff'&&(stats.flyingWest!==11||Math.abs(stats.finalYaw+1.548)>.02))throw Error('Missed the western flock')
        if(action==='Kingfisher dive'&&(!stats.fishReturned||stats.startTick>385||Math.abs(stats.finalYaw+1.918)>.02))throw Error('Missed the dive or the return')
        if(action==='walking north'&&stats.finalZ< -42)throw Error('Observer was not walking')
        if(action==='western trees'&&(stats.finalYaw> -1.4||stats.finalYaw< -2))throw Error('Observer was not facing the grove')
        if(action==='Long Pool in flight'&&(!['alarm','turn'].includes(stats.initialPhase)||stats.finalPhase!=='turn'))throw Error('Missed flight window')
        profile.samples.push({action,...stats})
        console.log(action,stats.fps+' fps, p95 '+stats.p95Ms+' ms')
      }
      await page.close()
    }
    const file=label==='evidence'?'evidence/performance.json':'.work/performance-'+label+'.json'
    mkdirSync(label==='evidence'?'evidence':'.work',{recursive:true})
    writeFileSync(file,JSON.stringify(report,null,2)+'\n')
    console.log('Wrote '+file)
  }finally{await chrome.close()}
}
