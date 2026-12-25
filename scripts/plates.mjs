import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import sharp from 'sharp'

export async function plates(url,args){
  const [pose='rest',only='',az='0',el='0',zoom='1',time='0']=args
  const folder='.work/plates/'+pose
  mkdirSync(folder,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage({viewport:{width:558,height:503}})
    page.on('pageerror',e=>console.error(e))
    page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
    await page.goto(url+'scripts/plates.html')
    await page.waitForFunction(()=>window.plate)
    const ids=only&&only!=='all'?only.split(','):await page.evaluate(()=>window.ids)
    const inputs=[]
    for(const [index,name] of ids.entries()){
      await page.evaluate(a=>window.plate(...a),[name,pose,Number(az),Number(el),Number(zoom),Number(time)])
      const file=folder+'/'+name+'.png'
      const source=await page.screenshot({path:file})
      inputs.push({input:await sharp(source).resize(320,284).png().toBuffer(),left:index%4*322,top:Math.floor(index%12/4)*286})
      if(index%12===11||index===ids.length-1){
        await sharp({create:{width:1288,height:Math.ceil(inputs.length/4)*286,channels:3,background:'#e6e3d1'}})
          .composite(inputs).png().toFile(folder+'/sheet'+Math.floor(index/12)+'.png')
        inputs.length=0
      }
    }
    console.log('Inspected '+ids.length+' studies in '+pose)
  }finally{await browser.close()}
}
