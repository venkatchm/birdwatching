import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,copyFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {recorder} from './recorder.mjs'

// One continuous, publicly playable view. Only the standard keyboard,
// mouse, shutter and journal controls. No encounter lab, clock controls,
// tracking or changes to the recorded footage.
export async function dive(url){
  const root='.work/quiet-film'
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(4300)
  const camera=await recorder(page,root)
  const wait=ms=>page.waitForTimeout(ms)
  const at=s=>wait(Math.max(0,1000*(s-camera.elapsed())))
  const act=s=>page.locator('[data-act="'+s+'"]').first().click()
  const cues=[],errors=[]
  const still=async name=>{
    cues.push({name,time:camera.elapsed()})
    await page.screenshot({path:root+'/'+name+'.png'})
  }
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  let filming=false
  try{
    await page.goto(url+'?walk=dive')
    await page.locator('#app[data-ready]').waitFor({timeout:17000})
    assert.equal(await page.evaluate(()=>!!window.marsh),false)
    await camera.start()
    filming=true
    await page.keyboard.press('Shift')
    await at(1.3)
    await still('empty')
    await at(6.6)
    await still('visitor')
    await at(14.61)
    await still('entry')
    await at(14.91)
    await still('splash')
    await at(15.42)
    await still('return')
    await at(16.18)
    await page.mouse.click(952,248)
    for(let i=0;i<7;i++){
      await page.mouse.wheel(0,-127)
      await wait(108)
    }
    await at(17.49)
    await still('close')
    await at(17.94)
    await page.keyboard.press('p')
    await page.locator('[data-page="review"]').waitFor()
    await wait(780)
    await act('kingfisher')
    await wait(720)
    await act('save')
    await page.locator('#turntable[aria-busy=false]').waitFor()
    assert.equal(await page.locator('#dialog-title').textContent(),'White-throated Kingfisher')
    await wait(1260)
    await act('journal')
    await wait(815)
    await act('photo-0')
    await page.locator('.observation').waitFor()
    assert.match(await page.locator('.observation').innerText(),/Catching a fish/)
    await wait(420)
    await still('photo')
    await wait(965)
    await page.keyboard.press('Escape')
    await at(26.1)
    await still('after')
    await at(27)
    assert.deepEqual(errors,[])
    filming=false
    const out=await camera.finish(root+'/game.mp4')
    const sound=JSON.parse(readFileSync('public/assets/sound/recordings.json','utf8'))
    const credits=['First Light / Quiet bank. Continuous Chrome gameplay, normal keyboard and mouse controls.',
      'Game field recordings trimmed, filtered, levelled, spatialised and encoded. Ambience loops.',
      ...Object.values(sound).map(s=>'© '+s.author+' · '+s.where+' · '+s.page+' · '+s.license)].join('\n')
    execFileSync(ffmpeg.path,['-loglevel','error','-y','-i',root+'/game.mp4','-map','0','-c','copy',
      '-metadata','title=Quiet bank · Pallikaranai Marsh','-metadata','comment='+credits,'-movflags','+faststart','evidence/kingfisher.mp4'])
    for(const name of ['close','splash','photo'])copyFileSync(root+'/'+name+'.png','evidence/kingfisher-'+name+'.png')
    writeFileSync('evidence/kingfisher-timeline.json',JSON.stringify({...out,cues},null,2)+'\n')
    console.log('Saved one uninterrupted observation',cues)
  }finally{
    if(filming){
      console.error(errors)
      await page.screenshot({path:root+'/failure.png'}).catch(()=>{})
      await camera.finish(root+'/failed.mp4').catch(()=>{})
    }
    await browser.close()
  }
}
