import { chromium } from 'playwright'
import { mkdirSync,writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { recorder } from './recorder.mjs'
import assert from 'node:assert/strict'

// A real-time route. All game inputs are keyboard, wheel, drag or click.
// The diagnostic API is read-only here. Never load a staged subject, set
// a position, edit a journal record, pause the engine or change its clock.
export async function film(url,mode='walk'){
  if(process.platform==='darwin'){
    // Suppress idle sleep only while this timed capture is in progress.
    spawn('caffeinate',['-i','-w',String(process.pid)],{stdio:'ignore'}).unref()
  }
  const quick=mode!=='walk',short=mode==='sample'
  const folder='.work/take-'+mode
  const output=quick?folder:'evidence'
  mkdirSync(output,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const width=1440,height=900
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const camera=await recorder(page,folder)
  const errors=[],timeline=[]
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const wait=ms=>page.waitForTimeout(ms)
  const read=ms=>wait(quick?Math.min(580,ms):ms)
  const key=k=>page.keyboard.press(k)
  const field=()=>page.evaluate(()=>window.marsh.snapshot())
  const act=s=>page.locator('[data-act="'+s+'"]').first().click()
  const sheet=s=>page.locator('[open][data-page="'+s+'"]').waitFor()
  const moveOff=()=>page.mouse.move(width/2,height*.4)
  const outdoors=async seconds=>page.waitForFunction(target=>window.marsh.snapshot().tick>=target,Math.round(seconds*30),{timeout:30000})
  async function label(name){
    const {tick}=await field()
    timeline.push({seconds:+camera.elapsed().toFixed(2),tick,name})
    console.log(timeline.at(-1))
  }
  async function still(id){
    await page.screenshot({path:output+'/'+id+'.png'})
  }
  async function shot(subject){
    await key('Space')
    await sheet('review')
    const event=await page.evaluate(()=>window.marsh.trace().events.at(-1))
    assert.equal(event.type,'photo')
    assert.equal(event.detail,subject)
    await label('Photograph · '+subject)
    await read(2700)
  }
  async function identify(id){
    await act(id)
    await read(1340)
    await act('save')
    await sheet('entry')
    await moveOff()
    await label('Study · '+id)
    await wait(590)
  }
  async function drag(x,y,dx,dy,duration){
    if(Math.hypot(dx,dy)<7)return
    await page.mouse.move(x,y)
    await page.mouse.down()
    const start=performance.now()
    let t=0
    do{
      t=Math.min(1,(performance.now()-start+7)/duration)
      const f=t*t*(3-2*t)
      await page.mouse.move(x+dx*f,y+dy*f)
      if(t<1)await wait(6)
    }while(t<1)
    await page.mouse.up()
  }
  async function turn(dx,dy,ms=1900){
    const r=await page.locator('#specimen').boundingBox()
    const x=r.x+r.width/2-dx/2,y=r.y+r.height/2-dy/2
    await drag(x,y,dx,dy,quick?500:ms)
    await wait(280)
  }
  async function egret(){
    await outdoors(.61)
    await still('marsh')
    await outdoors(1.83)
    await key('b')
    await outdoors(4.06)
    await still('binoculars')
    await shot('shallows')
    await act('enlarge')
    await read(2960)
    await act('enlarge')
    await read(960)
    await identify('egret')
    await still('inspector')
    await read(4640)
    await turn(182,29,2650)
    await read(1330)
    await turn(-257,-36,2610)
    await read(1680)
    await act('feed')
    await read(3070)
    await act('glide')
    await read(2510)
    await turn(206,37,2460)
    await read(1820)
    await act('rest')
    await read(1360)
    await key('Escape')
    await moveOff()
  }

  async function face(yaw,pitch,ms=1450){
    const {player,power}=await field()
    const unit=height/(2*Math.atan(.465/power))
    const dist=Math.atan2(Math.sin(yaw-player.yaw),Math.cos(yaw-player.yaw))
    const dx=-dist*unit*Math.cos(player.pitch)/1.16
    const dy=(pitch-player.pitch)*unit/1.12
    const portions=Math.ceil(Math.max(1,Math.abs(dx)/1000,Math.abs(dy)/515))
    for(let i=0;i<portions;i++){
      await drag((width-dx/portions)/2,(height-dy/portions)/2,dx/portions,dy/portions,ms/portions)
    }
  }
  async function center(id,ms=1650){
    const {birds,player}=await field()
    const b=birds.find(b=>b.id===id)
    const dx=b.x-player.x,dz=b.z-player.z
    const y=b.y+(b.species==='egret'?.28:b.species==='wagtail'?.053:.18)
    await face(Math.atan2(dx,dz),Math.atan2(y-player.y,Math.hypot(dx,dz)),ms)
  }
  async function zoom(level,ms=270){
    await moveOff()
    const current=Math.round((await field()).power)
    const sign=Math.sign(level-current)
    for(let i=0;i<Math.abs(level-current);i++){
      await page.mouse.wheel(0,-125*sign)
      await wait(ms)
    }
    await wait(589)
    assert.ok(Math.abs(level-(await field()).power)<.1)
  }
  async function b(){
    await key('b')
    await wait(928)
  }
  async function cormorant(){
    await b()
    await wait(540)
    await center('timber',1720)
    await wait(1020)
    await b()
    await zoom(11)
    await wait(920)
    await key('[')
    await key('[')
    await key('[')
    await wait(875)
    await key('f')
    await wait(1520)
    await still('timber')
    await shot('timber')
    await identify('cormorant')
    await read(4920)
    await turn(-150,26,2200)
    await read(1350)
    await act('dry')
    await read(1100)
    await moveOff()
    await still('drying')
    await read(2840)
    await turn(213,33,3540)
    await read(1900)
    await act('glide')
    await read(2150)
    await turn(162,-31,2480)
    await read(2100)
    await act('dry')
    await read(2140)
    await key('Escape')
    await moveOff()
  }
  async function watchWater(){
    await wait(1650)
    await b()
    await label('A swimmer in open water')
    await face(1.739,-.094,1700)
    await outdoors(21.6)
    await b()
    await zoom(8)
    await outdoors(24.5)
    await still('swimmer')
    await outdoors(28)
    await b()
    await center('timber',1360)
    await b()
    await zoom(5,166)
    await face(1.263,-.003,540)
    await outdoors(33.05)
    await label('Takeoff')
    await outdoors(33.93)
    await still('takeoff')
    await face(1.365,-.091,1170)
    await outdoors(37.75)
    await b()
    await wait(690)
    await key('m')
    await sheet('trail')
    await label('Reading the trail sketch')
    await read(9090)
    await still('trail')
  }
  async function wagtail(){
    await act('north')
    await moveOff()
    await wait(1000)
    await label('Walking to Mudflat bend')
    // Keep to the landward side until clear of the feeding egret.
    await page.keyboard.down('a')
    await page.keyboard.down('w')
    await wait(1600)
    await page.keyboard.up('a')
    await page.waitForFunction(()=>window.marsh.snapshot().player.z>=-32.7,null,{timeout:18000})
    await page.keyboard.up('w')
    await wait(475)
    await still('path')
    await center('mudflat',1130)
    await wait(730)
    await b()
    await wait(1040)
    await b()
    // Take a few more steps up the trail. Keep a safe margin.
    await key('m')
    await sheet('trail')
    await read(2860)
    await act('north')
    await moveOff()
    await wait(690)
    await page.keyboard.down('w')
    await page.waitForFunction(()=>window.marsh.snapshot().player.z>=-29.04,null,{timeout:9000})
    await page.keyboard.up('w')
    await wait(680)
    await center('mudflat',2060)
    await wait(783)
    await b()
    await zoom(12)
    await outdoors(67.14)
    await center('mudflat',873)
    await outdoors(68.29)
    await center('mudflat',376)
    await wait(633)
    await still('mudflat')
    await shot('mudflat')
    await act('later')
    await label('Save an uncertain photograph')
    await wait(3700)
    await center('mudflat',791)
    await wait(771)
    await b()
    await wait(770)
    await key('j')
    await sheet('journal')
    await read(3410)
    await act('photo-0')
    await sheet('review')
    await read(1640)
    await act('enlarge')
    await read(3670)
    await act('enlarge')
    await read(1160)
    await identify('wagtail')
    await still('wagtail')
    await read(4390)
    await turn(205,47,3220)
    await read(1970)
    await turn(-252,-35,2760)
    await act('feed')
    await read(2960)
    await act('glide')
    await read(2160)
    await turn(158,21,2590)
    await read(1770)
    await act('rest')
    await read(1780)
    await act('journal')
    await sheet('journal')
    await label('Three species recorded')
    await moveOff()
    await wait(565)
    await still('journal')
  }
  async function journal(){
    await read(4600)
    await act('photo-2')
    await sheet('record')
    await read(2100)
    const note='Waited in the shallows, then lifted a tiny fish from the water in one strike.'
    const delay=quick?3:93
    const text=page.locator('textarea')
    await text.pressSequentially(note,{delay,timeout:6000+note.length*delay})
    assert.equal(await text.inputValue(),note)
    await read(1190)
    await act('note')
    await page.getByText('Notes saved on this device.').waitFor()
    await read(2350)
    await still('notes')
    await act('back')
    await sheet('journal')
    await read(1500)
    await act('guide')
    await sheet('guide')
    await read(760)
    await moveOff()
    await still('guide')
    await read(3110)
    await act('species-cormorant')
    await sheet('entry')
    await read(1500)
    await act('dry')
    await read(2990)
    await turn(199,16,2450)
    await read(1160)
    await act('back')
    await sheet('guide')
    await read(1990)
    await key('Escape')
    await moveOff()
  }
  async function ending(){
    await label('The marsh beyond the bend')
    await face(1.77,-.138,2370)
    await wait(1800)
    await face(2.12,-.06,2250)
    await wait(2330)
    await key('m')
    await sheet('trail')
    await read(3370)
    await act('north')
    await moveOff()
    await wait(800)
    await page.keyboard.down('w')
    await wait(1600)
    await face(-.34,-.123,2140)
    await face(-.55,-.106,2330)
    await page.waitForFunction(()=>window.marsh.snapshot().player.z>=-7,null,{timeout:14000})
    await page.keyboard.up('w')
    await wait(650)
    await still('walkway')
    await label('Sunrise over the channel')
    await face(1.69,-.086,5300)
    await wait(1470)
    await still('channel')
    await face(2.07,-.076,2110)
    await wait(1720)
    await key('m')
    await sheet('trail')
    await read(1850)
    await act('home')
    await moveOff()
    await label('Back at the shallows')
    await wait(2060)
    await b()
    await zoom(6,180)
    await wait(2180)
    await b()
    await wait(1130)
    if(quick)return
    const remaining=299-camera.elapsed()
    if(remaining>17){
      await key('j')
      await sheet('journal')
      await wait(4100)
      await act('photo-1')
      await sheet('record')
      await wait(2100)
      await act('enlarge')
      await wait(3550)
      await act('enlarge')
      await wait(810)
      await key('Escape')
      await moveOff()
    }
    await face(1.802,-.097,2300)
    await wait(Math.max(1200,(299-camera.elapsed())*1000))
  }
  async function restOfWalk(){
    await cormorant()
    await watchWater()
    await wagtail()
    await journal()
    await ending()
  }

  let started=false,done=false
  try {
    await page.goto(url+'?dev=1&hideDev')
    await page.locator('#app[data-ready]').waitFor({timeout:16000})
    await camera.start()
    started=true
    await egret()
    if(!short){
      await restOfWalk()
    }
    await wait(1250)
    const trace=await page.evaluate(()=>window.marsh.trace())
    assert.deepEqual(trace.actions.filter(a=>['stage','view','clock','weather'].includes(a.action.type)),[])
    assert.deepEqual(errors,[])
    writeFileSync(output+'/recording-trace.json',JSON.stringify(trace,null,2)+'\n')
    done=true
  }catch(error){
    console.error('Playthrough stopped',errors,error)
    await page.screenshot({path:folder+'/problem.png'})
    console.log('State',await page.evaluate(()=>[window.marsh?.snapshot().tick,window.marsh?.frame().map(b=>b.id),document.getElementById('toast')?.textContent]))
    throw error
  }finally{
    try{
      if(started){
        const file=done?output+'/first-light.mp4':folder+'/diagnostic.mp4'
        const meta=await camera.finish(file)
        writeFileSync((done?output:folder)+'/timeline.json',JSON.stringify({...meta,timeline},null,2)+'\n')
      }
    }finally{await browser.close()}
  }
}
