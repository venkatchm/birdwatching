// An offline set of stills for reviewers, entirely outside the game.
// The acquisition page imports the very same WebGL inspector and GLBs.
// No persistence, live game state or photo library is involved.
import {chromium} from 'playwright'
import {register} from 'tsx/esm/api'
import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
register()
const {guide}=await import('../src/fieldGuide.ts')
const {paired}=await import('../src/sim/plumage.ts')
const {chapters,members}=await import('../src/chapters.ts')
const {hasVoice}=await import('../src/sim/sounds.ts')
const clips=JSON.parse(readFileSync('public/assets/sound/recordings.json','utf8'))
const root='.work/study-book'
const filename='evidence/winter-studies.html'
const webdir='evidence/studies'
const width=792,height=704
const checksum=bytes=>createHash('sha256').update(bytes).digest('hex')

async function bounds(source){
  const data=await sharp(source).removeAlpha().raw().toBuffer()
  assert.equal(data.length,width*height*3)
  const bg=[239,237,223]
  let count=0,l=width,t=height,r=0,b=0
  for(let y=0,i=0;y<height;y++){
    for(let x=0;x<width;x++,i+=3){
      const difference=Math.max(Math.abs(data[i]-bg[0]),Math.abs(data[i+1]-bg[1]),Math.abs(data[i+2]-bg[2]))
      if(difference<=7)continue
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);count++
    }
  }
  return {count,margin:Math.min(l,t,width-1-r,height-1-b),bounds:[l,t,r,b]}
}
async function acquire(browser,url){
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(url+'scripts/plates.html')
  await page.waitForFunction(()=>window.plate)
  await page.addStyleTag({content:'*{background:transparent}html{background:#efeddf}p{display:none}canvas{display:block}'})
  const results=[]
  for(const {title:chapter,entries} of chapters){
    for(const key of Object.keys(entries)){
      const {name,tamil,latin,marks,size}=guide[key]
      for(const female of paired(key)?[false,true]:[false]){
        const id=key+(female?'-female':'')
        const form=paired(key)?female?'Female':'Male':key==='harrier'?'Female':''
        const poses=['Resting',key==='cormorant'?'Drying':key==='harrier'?'Searching':'Feeding','In flight']
        const images=[],stats=[]
        for(const pose of ['rest',key==='cormorant'?'dry':'feed','glide']){
          let zoom=1,source,result
          while(zoom>=.72){
            const yaw=pose==='rest'?-.075:0
            await page.evaluate(params=>window.plate(...params),[id,pose,yaw,0,zoom])
            source=await page.screenshot()
            result=await bounds(source)
            assert.ok(result.count>2500&&result.count<width*height*.65,id+' '+pose+' coverage '+JSON.stringify(result))
            if(result.margin>=14)break
            zoom=+(zoom-.07).toFixed(2)
          }
          assert.ok(result.margin>=14,id+' '+pose+' crop '+JSON.stringify(result))
          const bytes=await sharp(source).webp({quality:94,effort:4}).toBuffer()
          images.push('data:image/webp;base64,'+bytes.toString('base64'))
          stats.push({id,pose,zoom,...result,sha256:checksum(bytes)})
        }
        let clip
        if(hasVoice(key)){
          const {author,page,where,outputHash}=clips[key]
          const bytes=readFileSync('public/assets/sound/'+key+'.mp3')
          assert.equal(checksum(bytes),outputHash)
          clip={author,page,where,sound:'data:audio/mpeg;base64,'+bytes.toString('base64')}
        }
        results.push({id,form,chapter,poses,name,tamil,latin,marks,size,clip,images,stats})
        console.log(id,stats.map(s=>s.margin))
      }
    }
  }
  await page.close()
  assert.deepEqual(errors,[])
  assert.equal(chapters.flatMap(members).length,40)
  assert.equal(results.length,44)
  const frames=results.flatMap(r=>r.stats)
  assert.equal(new Set(frames.map(row=>row.sha256)).size,132,'Two pose images are identical')
  writeFileSync(root+'/frames.json',JSON.stringify({width,height,frames},null,2)+'\n')
  writeFileSync(root+'/data.json',JSON.stringify(results.map(({stats,...item})=>item)))
}
function assemble(){
  const html=readFileSync('scripts/study-book.html','utf8')
  const data=readFileSync(root+'/data.json','utf8')
  assert.ok(!data.includes('</script'))
  writeFileSync(root+'/book.html',html.replace('STUDY_DATA',()=>data))
  renameSync(root+'/book.html',filename)
  // Serve a small HTML index with cacheable assets on the web. Finder
  // still gets a single portable HTML document with identical media.
  mkdirSync(webdir,{recursive:true})
  const web=JSON.parse(data)
  for(const bird of web){
    function asset(name,uri){
      const bytes=Buffer.from(uri.split(',')[1],'base64')
      writeFileSync(webdir+'/'+name,bytes)
      return './'+name
    }
    bird.images=bird.images.map((uri,i)=>asset(bird.id+'-'+i+'.webp',uri))
    if(bird.clip)bird.clip.sound=asset(bird.id.split('-')[0]+'.mp3',bird.clip.sound)
  }
  writeFileSync(webdir+'/index.html',html.replace('STUDY_DATA',()=>JSON.stringify(web)))
}

async function verify(browser,url){
  const checks=[]
  for(const [site,w,h] of [['http',390,844],['file',1440,947],['file',320,600],['http',1280,800]]){
    console.log('Checking',site,w)
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700})
    page.setDefaultTimeout(8500)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    page.on('request',r=>{if(r.url().startsWith('https:'))errors.push(r.url())})
    const address=site==='file'?pathToFileURL(resolve(filename)).href:url+webdir+'/index.html'
    const el=s=>page.locator(s)
    const press=s=>el(s).click()
    const fits=()=>page.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('dialog[open],.grid,.card,.modes')].every(el=>el.scrollWidth<=el.clientWidth+1))
    await page.goto(address+'?bird=wagtail')
    await el('dialog[open]').waitFor()
    console.log('Loaded',site,w)
    assert.equal(await el('#detail').textContent(),'White Wagtail')
    await el('#large').evaluate(img=>img.decode())
    assert.ok(await fits(),'Detail overflows '+w)
    await page.screenshot({path:root+'/detail-'+w+'.png'})
    await press('.close')
    assert.equal(await el('.card').count(),44)
    for(const i of [0,1,2]){
      await el('#global button').nth(i).click()
      const dimensions=await el('.card img').evaluateAll(imgs=>Promise.all(imgs.map(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]})))
      assert.ok(dimensions.length===44&&dimensions.every(([x,y])=>x===width&&y===height))
      assert.ok(await fits(),'Gallery overflows '+w)
      if(w>1000||!i)await page.screenshot({path:root+'/review-'+w+'-'+i+'.png'})
    }
    await el('input').fill('Motacilla')
    assert.equal(await el('.card').count(),1)
    await el('input').fill(guide.waterhen.tamil)
    assert.equal(await el('.card').count(),1)
    await el('input').fill('')
    await el('select').selectOption({label:'The rising'})
    assert.equal(await el('.card').count(),6)
    await press('#stilt')
    assert.ok(await fits(),'Recording overflows '+w)
    await el('audio').evaluate(async a=>{a.volume=0;await a.play()})
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.12)
    await press('#next')
    assert.equal(await el('#category').textContent(),'The rising · Female')
    await press('#single button:first-child')
    await el('#large').evaluate(img=>img.decode())
    await page.screenshot({path:root+'/female-'+w+'.png'})
    console.log('Closing study',w)
    await page.keyboard.press('Escape')
    await el('dialog').waitFor({state:'hidden'})
    assert.equal(await el('audio').count(),0)
    assert.deepEqual(errors,[])
    checks.push({site,width:w,height:h,decoded:132,search:true,clip:true})
    await page.close()
    console.log('Verified',site,w)
  }
  const frameStats=JSON.parse(readFileSync(root+'/frames.json','utf8'))
  writeFileSync('evidence/winter-studies-checks.json',JSON.stringify({checks,...frameStats},null,2)+'\n')
  console.log('Passed browser checks',checks)
}
export async function review(url,reuse){
  mkdirSync(root,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    if(!reuse)await acquire(browser,url)
    assemble()
    await verify(browser,url)
  }finally{await browser.close()}
}
