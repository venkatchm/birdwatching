import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export async function player(url){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const folder='.work/watch'
  mkdirSync(folder,{recursive:true})
  const rows=[]
  try{
    for(const [kind,mode,width,height] of [
      ['http','morning',1440,900],['file','morning',390,844],
      ['http','full',1440,900],['http','trailer',390,844],
      ['file','full',1200,800],['file','trailer',844,390],
      ['http','reeds',1280,800],['file','reeds',320,640],
      ['http','trees',1440,900],['file','trees',390,844],
      ['http','dive',390,844],['file','dive',1280,870]
    ]){
      const errors=[]
      const web=kind==='http',mobile=width<900
      const root=web?url+'evidence/watch.html':pathToFileURL(resolve('evidence/watch.html')).href
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,acceptDownloads:true})
      page.setDefaultTimeout(11000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.goto(root+'?film='+mode)
      const video=page.locator('video')
      await page.waitForFunction(()=>isFinite(document.querySelector('video').duration))
      const info=await video.evaluate(v=>({duration:v.duration,pixels:[v.videoWidth,v.videoHeight],source:v.src.split('/').at(-1),layout:document.body.scrollWidth}))
      const films={
        morning:['morning.mp4','Play morning walk',300,10],
        trees:['tree-line.mp4','Play Tree line',60,9],
        dive:['kingfisher.mp4','Play the dive',27,6],
        reeds:['rising-reeds.mp4','Play Reed Walk',60,5],
        full:['rising.mp4','Play full walk',300,8],
        trailer:['rising-trailer.mp4','Play trailer',60,7]
      }
      const [source,play,duration,chapters]=films[mode]
      assert.equal(info.source,source)
      assert.ok(info.layout<=width)
      assert.ok(Math.abs(info.duration-duration)<3)
      await page.screenshot({path:folder+'/'+kind+'-'+mode+'.png',fullPage:true})
      await page.getByRole('button',{name:play}).click()
      await page.waitForFunction(()=>document.querySelector('video').currentTime>.7)
      const items=page.locator('.chapters button')
      const count=await items.count()
      assert.equal(count,chapters)
      const tested=[]
      for(const i of [count-1,3,1]){
        await items.nth(i).click()
        await page.waitForFunction(i=>{
          const v=document.querySelector('video')
          const time=window.walkChapters[document.querySelector('.switch a[aria-current]').id][i][0]
          return !v.paused&&!v.seeking&&v.currentTime>time+.3&&v.currentTime<time+2
        },i)
        tested.push(await video.evaluate(v=>Number(v.currentTime.toFixed(2))))
      }
      const decoded=await video.evaluate(v=>({videoFrames:v.getVideoPlaybackQuality().totalVideoFrames,audioBytes:v.webkitAudioDecodedByteCount}))
      assert.ok(decoded.videoFrames>10&&decoded.audioBytes>0,JSON.stringify(decoded))
      const href=await page.locator('#save').getAttribute('href')
      assert.ok(href.endsWith(info.source))
      if(web){
        const download=page.waitForEvent('download')
        await page.locator('#save').click()
        const result=await download
        assert.equal(result.suggestedFilename(),info.source)
        assert.equal(await result.failure(),null)
        await result.delete()
      }
      const row={kind,mode,width,height,...info,seekSeconds:tested,...decoded}
      if(mode==='trees'){
        await page.getByRole('link',{name:'All models'}).click()
        // The file edition embeds its plates. Its heading may be visible
        // before the parser has reached the gallery's script.
        await page.waitForLoadState('domcontentloaded')
        await page.getByRole('heading',{name:'Winter studies',exact:true}).waitFor()
        row.studies=await page.locator('.card').count()
        assert.equal(row.studies,44)
        const widths=await page.locator('.card img').evaluateAll(images=>Promise.all(images.map(async img=>{
          await img.decode()
          return img.naturalWidth
        })))
        assert.ok(widths.length===44&&widths.every(width=>width>0))
      }
      assert.deepEqual(errors,[])
      console.log(row)
      rows.push(row)
      await page.close()
    }
    writeFileSync('evidence/rising-player-tests.json',JSON.stringify(rows,null,2)+'\n')
  }finally{
    await browser.close()
  }
}
