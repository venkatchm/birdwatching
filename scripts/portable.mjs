// Local handoff check for macOS. Use the system archive tools and a plain
// static file server so the test also covers raw .gz delivery outside Vite.
import {execFileSync,spawn} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

export async function portable(){
  mkdirSync('.work',{recursive:true})
  mkdirSync('evidence',{recursive:true})
  const dir=mkdtempSync('.work/static-')
  const archive=resolve(dir,'rising-web.zip')
  const root=resolve(dir,'preview')
  execFileSync('zip',['-Xqr',archive,'.','-x','*.DS_Store'],{cwd:'dist'})
  execFileSync('zip',['-Xqj',archive,'docs/START-HERE.txt'])
  execFileSync('unzip',['-tq',archive])
  execFileSync('unzip',['-q',archive,'-d',root])
  assert.ok(readFileSync(root+'/credits.html','utf8').includes('ESA WorldCover'))
  const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{cwd:root})
  server.stderr.resume()
  const line=await Promise.race([
    once(server.stdout,'data').then(([s])=>String(s)),
    once(server,'exit').then(()=>null)
  ])
  let browser
  try{
    const port=line?.match(/port (\d+)/)?.[1]
    assert.ok(port,'Static server did not report a local port')
    const site='http://127.0.0.1:'+port
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage({viewport:{width:1280,height:800}})
    const errors=[],resources=new Set()
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{
      const u=new URL(r.url())
      if(u.protocol!=='http:'&&u.protocol!=='https:')return
      if(!r.ok()||u.origin!==site)errors.push(r.status()+' '+r.url())
      resources.add(u.pathname)
    })
    page.setDefaultTimeout(15000)
    await page.goto(site)
    await page.locator('#app[data-ready]').waitFor()
    await page.keyboard.press('b')
    await page.getByText('6.0×',{exact:true}).waitFor()
    await page.keyboard.press('Space')
    const click=id=>page.locator('[data-act="'+id+'"]').first().click()
    await click('egret')
    await click('save')
    await page.locator('#specimen').waitFor()
    await click('journal')
    await page.locator('.print').waitFor()
    await page.reload()
    await page.locator('#app[data-ready]').waitFor()
    await page.keyboard.press('j')
    assert.equal((await page.locator('.print-title').innerText()).trim(),'Little Egret')
    assert.equal([...resources].filter(f=>f.endsWith('.glb.gz')).length,6)
    await page.keyboard.press('Escape')
    await page.keyboard.press('m')
    await click('visit-rising')
    await page.keyboard.press('b')
    await page.getByText('6.0×',{exact:true}).waitFor()
    await page.keyboard.press('Space')
    await click('stilt')
    await click('save')
    await page.locator('#turntable[aria-busy="false"]').waitFor()
    assert.equal(await page.locator('#dialog-title').textContent(),'Black-winged Stilt')
    for(const sex of ['male','female']){
      await click(sex)
      await page.locator('#turntable[aria-busy="false"]').waitFor()
      await page.locator('[data-act="'+sex+'"][aria-pressed="true"]').waitFor()
    }
    await click('listen')
    await page.locator('[data-act="listen"][aria-pressed="true"]').waitFor()
    await page.waitForTimeout(580)
    await page.reload()
    await page.locator('#app[data-ready]').waitFor()
    await page.keyboard.press('j')
    await page.locator('[data-act="photo-1"]').waitFor()
    assert.deepEqual((await page.locator('.print-title').allTextContents()).map(t=>t.trim()),['Black-winged Stilt','Little Egret'])
    for(const name of ['stilt.model.gz','stilt-female.model.gz','flock.pack','plumages.pack']){
      assert.ok(resources.has('/assets/birds/'+name),name)
    }
    await page.goto(site+'/?walk=trees')
    await page.locator('#app[data-ready]').waitFor()
    await page.getByText('8.0×',{exact:true}).waitFor()
    await page.keyboard.press('p')
    await click('roller')
    await click('save')
    await page.locator('#turntable[aria-busy="false"]').waitFor()
    assert.equal(await page.locator('#dialog-title').textContent(),'Indian Roller')
    assert.ok(resources.has('/assets/birds/roller.model.gz'))
    await click('glide')
    await page.goto(site+'/?walk=quiet')
    await page.locator('#app[data-ready]').waitFor()
    await page.waitForTimeout(6400)
    await page.keyboard.press('p')
    await click('kingfisher')
    await click('save')
    await page.locator('#turntable[aria-busy="false"]').waitFor()
    assert.equal(await page.locator('#dialog-title').textContent(),'White-throated Kingfisher')
    await click('journal')
    await page.locator('[data-act="photo-3"]').waitFor()
    assert.deepEqual((await page.locator('.print-title').allTextContents()).map(t=>t.trim()),
      ['White-throated Kingfisher','Indian Roller','Black-winged Stilt','Little Egret'])
    assert.deepEqual(errors,[])
    copyFileSync(archive,'evidence/rising-web.zip')
    console.log('Static archive passed. Loaded '+resources.size+' local resources, saved four birds, changed plumage, played the recording and reopened the journal.')
  }finally{
    if(browser)await browser.close()
    server.kill()
  }
}
