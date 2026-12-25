import { mkdirSync,writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { recorder } from './recorder.mjs'

// An uninterrupted patience test using just the ordinary game. No diagnostic
// API, pause parameter, staging, hidden code hooks for aiming, or clock changes.
// Begin at Reed walk, walk north to a fence opening and let the cover settle.
export async function watch(url,mode='scout'){
  const folder='.work/reed-'+mode
  mkdirSync(folder,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const camera=await recorder(page,folder)
  const wait=ms=>page.waitForTimeout(ms)
  const key=k=>page.keyboard.press(k)
  const frames=[]
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  const still=async name=>{
    frames.push([name,camera.elapsed()])
    await page.screenshot({path:folder+'/'+name+'.png'})
  }
  async function drag(x,y,dx,dy,duration){
    await page.mouse.move(x,y)
    await page.mouse.down()
    const start=performance.now()
    let t=0
    while(t<1){
      t=Math.min(1,(performance.now()-start+7)/duration)
      const f=t*t*(3-2*t)
      await page.mouse.move(x+dx*f,y+dy*f)
      if(t<1)await wait(7)
    }
    await page.mouse.up()
  }
  const act=s=>page.locator('[data-act="'+s+'"]').first().click({timeout:2600})
  let running=false,success=false
  try{
    await page.goto(url+'?walk=reeds')
    await page.locator('#app[data-ready]').waitFor({timeout:18000})
    await camera.start()
    running=true
    await key('Shift')
    await wait(820)
    await key('m')
    await wait(1920)
    await act('north')
    await wait(610)
    await page.keyboard.down('w')
    await wait(3365)
    await page.keyboard.up('w')
    const reached=camera.elapsed()
    const at=seconds=>wait(Math.max(0,1000*(seconds+reached-camera.elapsed())))
    await still('walk')
    await wait(540)
    await drag(1020,494,-660,-66,1170)
    await drag(1010,512,-653,-66,1260)
    await wait(820)
    await still('bay')
    await key('b')
    await at(6)
    await still('first')
    await at(8)
    await drag(647,423,176,110,4170)
    await at(15)
    await still('hide')
    await at(18)
    await key('b')
    await at(20)
    await still('bank')
    await at(24)
    await key('b')
    await at(26)
    await still('wait')
    await at(34)
    await still('gap')
    await at(39)
    await still('arrive')
    await drag(945,439,-314,-98,3430)
    await at(43)
    await still('return')
    for(let i=0;i<3;i++){
      await page.mouse.wheel(0,-126)
      await wait(243)
    }
    await at(46)
    await still('bird')
    await key('p')
    await wait(650)
    await still('exposure')
    await act('yellowBittern')
    await wait(770)
    await act('save')
    await page.locator('[data-page="entry"] #turntable[aria-busy="false"]').waitFor({timeout:3300})
    assert.equal(await page.locator('#dialog-title').textContent(),'Yellow Bittern')
    await wait(1520)
    await still('study')
    await drag(320,395,138,17,1710)
    await wait(1240)
    assert.deepEqual(errors,[])
    success=true
  }catch(e){
    console.error('Problem',errors,e.message)
    throw e
  }finally{
    try{
      if(running){
        const meta=await camera.finish(folder+'/reed-watch.mp4')
        writeFileSync(folder+'/timeline.json',JSON.stringify({...meta,timeline:frames,success},null,2)+'\n')
      }
    }finally{await browser.close()}
  }
}
