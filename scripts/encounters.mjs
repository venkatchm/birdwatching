import { chromium } from 'playwright'
import { mkdirSync,readFileSync,writeFileSync,renameSync,copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import assert from 'node:assert/strict'
import { recorder } from './recorder.mjs'
import {trees,dive} from './trees-chapters.mjs'

// Successive observations on the same local journal. The camera follows a
// scripted bearing or real keyboard input. No stage actions, optical overlays,
// model substitutions or time scaling. All cuts have real-time audio.
const root='.work/tree-film'
const when=([
  ['turn','Turn left from the rail',8,0],
  ['myna','A Common Myna',4,39],
  ['pair','Two bee-eaters',4,40],
  ['footsteps','Along the path',5,27],
  ['visitor','Quiet bank',7,32],
  ['flock','West pool',6,158],
  ['sky','Across the sun',4,430],
  ['mud','The frog',5,88],
  ['catch','A fish in the shallows',17,36]
]).map(([id,title,seconds,tick])=>({id,title,seconds,tick}))
const views={
  myna:[-1.24859,.05263,9],pair:[-1.911,.022,8.5],footsteps:[.72,.018],
  sky:[1.46,.137],mud:[1.578,-.054,12]
}
const stops={visitor:'quiet',flock:'west',catch:'feeding'}
const photos={turn:'roller',myna:'myna',pair:'beeEater',visitor:'kingfisher'}
const dump=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n')

async function filmOne(context,url,scene){
  const {id,seconds,tick}=scene
  const folder=root+'/'+id
  mkdirSync(folder,{recursive:true})
  const page=await context.newPage()
  page.setDefaultTimeout(8500)
  const camera=await recorder(page,folder)
  const cues=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const wait=ms=>page.waitForTimeout(ms)
  const key=k=>page.keyboard.press(k)
  const at=s=>wait(Math.max(0,1000*(s-camera.elapsed())))
  const click=name=>page.locator('[data-act="'+name+'"]').first().click()
  const still=async name=>{
    const sec=camera.elapsed()
    const tick=await page.evaluate(()=>window.marsh.snapshot().tick)
    cues.push({name,sec,tick})
    await page.screenshot({path:folder+'/'+name+'.png'})
  }
  const identify=async species=>{
    await page.locator('[data-page="review"]').waitFor()
    if(await page.locator('[data-act="'+species+'"]').count())await click(species)
    else await page.locator('#other-bird').selectOption(species)
    await click('save')
    await page.locator('[data-page="entry"] #turntable[aria-busy="false"]').waitFor()
  }
  const tickAt=t=>page.waitForFunction(t=>window.marsh.snapshot().tick>=t,t)
  // Interpolate only camera increments. Targets are composed ahead of time
  // against the path, with no automatic chasing of a live subject.
  const pan=(points)=>page.evaluate(points=>new Promise(resolve=>{
    const m=window.marsh
    let yaw=m.snapshot().player.yaw,pitch=m.snapshot().player.pitch
    const turn=()=>{
      const tick=m.snapshot().tick
      const i=points.findIndex(p=>tick<p[0])
      if(i!==0){
        const a=points[i<0?points.length-2:i-1],b=points[i<0?points.length-1:i]
        let f=Math.min(1,(tick-a[0])/(b[0]-a[0]))
        if(b[3])f=f*f*(3-2*f)
        const y=a[1]+(b[1]-a[1])*f,p=a[2]+(b[2]-a[2])*f
        m.act({type:'look',yaw:y-yaw,pitch:p-pitch})
        yaw=y;pitch=p
      }
      if(i<0)resolve()
      else requestAnimationFrame(turn)
    }
    turn()
  }),points)
  let running=false
  try{
    const stop=stops[id]
    await page.goto(url+'?dev&hideDev&pause'+(stop?'&walk='+stop:''))
    await page.locator('#app[data-ready]').waitFor({timeout:18000})
    await page.evaluate(({tick,pos})=>{
      const m=window.marsh
      if(pos){
        const [yaw,pitch,zoom]=pos
        m.act({type:'view',x:-70,z:-48,yaw,pitch})
        if(zoom){
          m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
          m.act({type:'zoom',value:zoom})
          m.act({type:'look',yaw:0,pitch:0})
        }
      }
      m.step(tick)
    },{tick,pos:views[id]})
    await wait(340)
    await camera.start()
    running=true
    await key('Shift')
    await wait(260)
    await page.evaluate(()=>window.marsh.pause(false))
    if(id==='turn'){
      await pan([[40,1.623156,-.147],[138,.39939413,.0814164,true]])
      await wait(310)
      await key('b')
      await wait(700)
      await page.mouse.wheel(0,-135)
      await wait(200)
      await page.mouse.wheel(0,-135)
      await wait(760)
      await still('roller')
    }else if(id==='footsteps'){
      await wait(830)
      await page.keyboard.down('w')
      await wait(1290)
      await still('depart')
      await wait(1610)
      await page.keyboard.up('w')
    }else if(id==='visitor'){
      await tickAt(112)
      await still('branch')
      await tickAt(191)
      await still('arrival')
    }else if(id==='flock'){
      await pan([[232,-1.548,-.051],[258,-1.525,-.033],[287,-1.349,.114],[314,-1.035,.391],[327,-.878,.464]])
      await still('overhead')
    }else if(id==='sky'){
      await pan([[430,1.46,.137],[500,1.565,.113,true],[548,1.643,.083,true]])
      await still('sunrise')
    }else if(id==='mud'){
      await tickAt(173)
      await still('frog')
    }else if(id==='catch'){
      await tickAt(115)
      await key('p')
      await page.locator('[data-page="review"]').waitFor()
      await wait(660)
      await still('review')
      await wait(355)
      await identify('egret')
      await wait(1340)
      await click('journal')
      await wait(1150)
      await still('journal')
      const names=await page.locator('.print-title').allTextContents()
      assert.equal(names.length,5)
      await click('photo-0')
      await wait(650)
      await still('record')
      assert.match(await page.locator('.observation').innerText(),/Catching a fish/)
      await wait(1110)
      await click('back')
      await wait(880)
      await click('photo-4')
      await wait(975)
      await click('guide')
      await page.locator('#turntable[aria-busy="false"]').waitFor()
      assert.equal(await page.locator('#dialog-title').textContent(),'Indian Roller')
      await wait(840)
      await still('inspector')
      const {x,y,width,height}=await page.locator('#specimen').boundingBox()
      await page.mouse.move(x+width*.35,y+height*.5)
      await page.mouse.down()
      for(let i=1;i<=57;i++){
        await page.mouse.move(x+width*.35+125*(.5-.5*Math.cos(i*Math.PI/57)),y+height*.5+12*i/57)
        await wait(12)
      }
      await page.mouse.up()
      await wait(485)
      await click('glide')
    }else{
      await at(2)
      await still(id)
    }
    await at(seconds+.72)
    // Keep enough handles for the cut. A saved photo after the handle is
    // the real in-game source of the thumbnails in the final journal.
    if(photos[id]){
      await key('p')
      await identify(photos[id])
    }
    const trace=await page.evaluate(()=>window.marsh.trace())
    assert.ok(trace.actions.every(a=>a.action.type!=='stage'))
    writeFileSync(folder+'/trace.json',JSON.stringify(trace)+'\n')
    assert.deepEqual(errors,[])
    running=false
    const result=await camera.finish(folder+'/source.mp4')
    assert.ok(result.frames>=seconds*30+8)
    dump(folder+'/timeline.json',{...scene,...result,cues})
    console.log(id,cues)
  }finally{
    if(running){
      console.error(id,errors)
      await page.screenshot({path:folder+'/error.png'}).catch(()=>{})
      await camera.finish(folder+'/failed.mp4').catch(()=>{})
    }
    await page.close()
  }
}

export async function encounters(url,mode){
  mkdirSync(root,{recursive:true})
  if(mode!=='cut'){
    const browser=await chromium.launch({channel:'chrome',headless:true})
    try{
      const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})
      for(const scene of when){
        console.log('Filming',scene.title)
        await filmOne(context,url,scene)
      }
      await context.close()
    }finally{await browser.close()}
  }
  assemble()
}

function assemble(){
  const filters=[],inputs=[],cuts=[],traces=[]
  let sec=0,join=''
  for(const [i,{id,seconds}] of when.entries()){
    const folder=root+'/'+id
    const result=JSON.parse(readFileSync(folder+'/timeline.json','utf8'))
    const trace=JSON.parse(readFileSync(folder+'/trace.json','utf8'))
    assert.equal(result.fps,30)
    assert.ok(result.sourceFrames>seconds*12)
    const first=9,end=first+seconds*30
    assert.ok(result.frames>=end)
    inputs.push('-i',folder+'/source.mp4')
    filters.push('['+i+':v]trim=start_frame='+first+':end_frame='+end+',setpts=PTS-STARTPTS[v'+i+']')
    filters.push('['+i+':a]aresample=48000:first_pts=0,atrim=start_sample='+(first*1600)+':end_sample='+(end*1600)+',asetpts=PTS-STARTPTS,afade=t=in:d=0.065,afade=t=out:st='+(seconds-.08)+':d=0.08[a'+i+']')
    join+='[v'+i+'][a'+i+']'
    cuts.push({...result,version:trace.version,cutTime:sec,firstFrame:first,framesInCut:seconds*30})
    traces.push({id,trace})
    sec+=seconds
  }
  assert.equal(sec,60)
  filters.push(join+'concat=n='+when.length+':v=1:a=1[video][audio]')
  const source=JSON.parse(readFileSync('public/assets/sound/recordings.json','utf8'))
  const description=['First Light / Tree line. Nine live browser observations. Camera inputs scripted. Original game audio.',
    'Game sound credits. Trimmed, filtered, levelled, spatialised and encoded. Ambience loops.',
    ...Object.values(source).map(s=>'© '+s.author+' · '+s.where+' · '+s.page+' · '+s.license)].join('\n')
  execFileSync(ffmpeg.path,['-hide_banner','-loglevel','error','-y',...inputs,
    '-filter_complex',filters.join(';'),'-map','[video]','-map','[audio]',
    '-c:v','libx264','-preset','fast','-threads','6','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709',
    '-r','30','-c:a','aac','-b:a','160k','-movflags','+faststart','-metadata','comment='+description,
    '-metadata','title=Tree line · Pallikaranai Marsh',root+'/tree-line.mp4'],{stdio:'inherit'})
  renameSync(root+'/tree-line.mp4','evidence/tree-line.mp4')
  dump('evidence/tree-line-cuts.json',cuts)
  mkdirSync('evidence/tree-line-traces',{recursive:true})
  for(const {id,trace} of traces)writeFileSync('evidence/tree-line-traces/'+id+'.json',JSON.stringify(trace)+'\n')
  for(const [shot,frame] of [['turn','roller'],['visitor','arrival'],['catch','inspector'],['catch','journal'],['catch','record'],['mud','frog']]){
    copyFileSync(root+'/'+shot+'/'+frame+'.png','evidence/tree-line-'+frame+'.png')
  }
  const file='evidence/watch-chapters.js'
  const chapters=JSON.parse(readFileSync(file,'utf8').split(' = ')[1])
  writeFileSync(file,'window.walkChapters = '+JSON.stringify({...chapters,trees,dive},null,2)+'\n')
  console.log('Saved nine observations in one minute.')
}
