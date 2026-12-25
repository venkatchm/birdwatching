// A long single-tab visit, using pre-recorded horizon angles on the trail.
// No injected sightings, species staging, journal edits or hidden scenery.
// Measure V8 storage at checkpoints. This is not a GPU or phone RAM meter.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {register} from 'tsx/esm/api'
import {writeFileSync,mkdirSync} from 'node:fs'
import original from '../tests/fixtures/winter-positions.json' with {type:'json'}
import branches from '../tests/fixtures/branches-positions.json' with {type:'json'}
assert.equal(original.length,36)
assert.equal(branches.length,4)
const stops=[...original,...branches]
register()
const {guide}=await import('../src/fieldGuide.ts')
const {paired}=await import('../src/sim/plumage.ts')
const {trailX}=await import('../src/sim/land.ts')
const {chapters}=await import('../src/chapters.ts')
export async function checkAlmanac(root,label='latest'){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true})
  const session=await page.context().newCDPSession(page)
  const folder='.work/almanac-'+label
  mkdirSync(folder,{recursive:true})
  const errors=[],visits=[],memory=[]
  const q=(id)=>page.locator('[data-act="'+id+'"]').first()
  const ready=()=>page.locator('#app[data-ready]').waitFor({timeout:16000})
  const stable=()=>page.locator('#turntable[aria-busy="false"] canvas').waitFor()
  const list=()=>page.locator('.print-title').allTextContents()
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  async function shot(name){
    await page.waitForTimeout(360)
    await page.screenshot({path:folder+'/'+name+'.png'})
  }
  async function measure(){
    await session.send('HeapProfiler.collectGarbage')
    const {usedSize,backingStorageSize}=await session.send('Runtime.getHeapUsage')
    const total=await page.evaluate(()=>performance.getEntriesByType('resource').reduce((s,e)=>s+e.encodedBodySize,0))
    const sample={sightings:visits.length,heapBytes:usedSize,arrayBuffersAndExternalStrings:backingStorageSize,encodedResourceBytes:total}
    memory.push(sample)
    console.log(sample)
  }
  try{
    await page.goto(root+'?dev=1&hideDev&seed=2481&pause')
    await ready()
    await page.evaluate(()=>{
      const m=window.marsh
      m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
      m.act({type:'zoom',value:11})
      m.step(78)
    })
    await measure()
    for(const stop of stops){
      const {name,id,z,x}=stop
      assert.ok(Math.abs(x-trailX(z))<.01)
      await page.evaluate(({x,z,yaw,pitch,range})=>{
        const m=window.marsh
        m.act({type:'view',x,z,yaw,pitch})
        m.act({type:'focus',value:range})
        m.step(0)
      },stop)
      await page.waitForTimeout(126)
      await page.evaluate(()=>window.marsh.step(0))
      await page.locator('#shoot').tap()
      const target=await page.evaluate(()=>window.marsh.trace().events.at(-1))
      assert.deepEqual(target,{tick:78,type:'photo',detail:id})
      await page.locator('#other-bird').selectOption(name)
      await q('save').tap()
      await stable()
      assert.equal(await page.locator('#dialog-title').textContent(),guide[name].name)
      assert.equal(await page.locator('.names em').textContent(),guide[name].latin)
      assert.equal(await page.locator('[lang=ta]').textContent(),guide[name].tamil)
      const hasVoice=await q('listen').count()>0
      const alternate=paired(name)
      if(alternate){
        await q('female').tap()
        await stable()
        assert.match(await page.locator('#specimen').getAttribute('aria-label'),/^Female /)
        await q('male').tap()
        await stable()
        assert.match(await page.locator('#specimen').getAttribute('aria-label'),/^Male /)
      }
      await q('glide').tap()
      await q('right').tap()
      const layout=await page.locator('#paper').evaluate(el=>el.scrollWidth-el.clientWidth)
      assert.ok(layout<2,name+' overflows by '+layout)
      await page.keyboard.press('Escape')
      visits.push({name,id,english:guide[name].name,alternate,hasVoice})
      if(visits.length%6===0||visits.length===stops.length)await measure()
    }
    assert.equal(visits.length,40)
    assert.equal(visits.filter(v=>v.hasVoice).length,5)
    assert.equal(visits.filter(v=>v.alternate).length,4)
    assert.equal((await page.evaluate(()=>window.marsh.trace().actions)).some(a=>a.action.type==='stage'),false)
    await page.locator('#open-journal').tap()
    await q('photo-39').waitFor({state:'attached'})
    assert.deepEqual((await list()).map(s=>s.trim()),visits.map(v=>v.english).reverse())
    await shot('complete')
    await q('guide').tap()
    for(let index=0;index<chapters.length;index++){
      await page.locator('#chapter').selectOption(String(index))
      const expected=Object.keys(chapters[index].entries)
      await q('species-'+expected[0]).waitFor()
      assert.equal(await page.locator('.guide-row.locked').count(),0)
      assert.equal(await page.locator('.guide-row').count(),expected.length)
      if(index===1)await shot('rising')
      await q('species-'+expected[0]).tap()
      await stable()
      await q('back').tap()
    }
    await page.reload()
    await ready()
    await page.locator('#open-journal').tap()
    await q('photo-39').waitFor({state:'attached'})
    assert.deepEqual((await list()).map(s=>s.trim()),visits.map(v=>v.english).reverse())
    assert.equal(await q('guide').innerText(),'Field guide\n40 / 40')
    assert.deepEqual(errors,[])
    console.log('All 40 species, 44 studies and 9 chapters passed in one tab.')
    writeFileSync(folder+'/survey.json',JSON.stringify({
      root,chrome:browser.version(),viewport:'390 × 844 DPR 3 emulation',
      conditions:'Fixed tick 78, seed 2481, real shutter, recorded on-trail views. The heap checkpoints use CDP Runtime.getHeapUsage after collection. They exclude GPU memory and are not measurements on a phone.',
      visits,memory,errors
    },null,2)+'\n')
  }catch(e){
    await shot('diagnostic')
    console.error('In progress',stops[visits.length]?.id,errors)
    throw e
  }finally{await browser.close()}
}
