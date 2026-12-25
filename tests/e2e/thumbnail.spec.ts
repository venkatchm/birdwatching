import {test,expect,openMarsh,action,sheet} from './field'
import positions from '../fixtures/winter-positions.json' with {type:'json'}
import {mkdirSync} from 'node:fs'

test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:3})
test('the close portrait Watercock keeps its crown, feet and bill in the journal before and after rotation and reload',async({page})=>{
  const folder='.work/journal-crop'
  mkdirSync(folder,{recursive:true})
  const position=positions.find(s=>s.name==='watercock')!
  await openMarsh(page,'?dev=1&hideDev&seed=2481&pause')
  await page.evaluate(({x,z,yaw,pitch,range})=>{
    const m=window.marsh
    m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
    m.act({type:'zoom',value:11})
    m.step(78)
    m.act({type:'view',x,z,yaw,pitch})
    m.act({type:'focus',value:range})
    m.step(0)
  },position)
  await page.waitForTimeout(320)
  await page.evaluate(()=>window.marsh.step(0))
  await page.locator('#shoot').tap()
  await sheet(page,'review')
  const jpeg=await page.locator('.print-scene img').getAttribute('src')
  await page.locator('#other-bird').selectOption('watercock')
  await action(page,'save').tap()
  await sheet(page,'entry')
  await action(page,'journal').tap()
  async function fits(name:string){
    await sheet(page,'journal')
    const image=page.locator('.print img')
    await expect(image).toHaveCount(1)
    const crop=await image.evaluate(async node=>{
      const img=node as HTMLImageElement
      await img.decode()
      const style=getComputedStyle(img)
      const [fx,fy]=style.objectPosition.split(' ').map(s=>parseFloat(s)*.01)
      const rect=img.getBoundingClientRect()
      const scale=Math.max(rect.width/img.naturalWidth,rect.height/img.naturalHeight)
      const width=rect.width/scale/img.naturalWidth,height=rect.height/scale/img.naturalHeight
      const left=(1-width)*fx,top=(1-height)*fy
      return {left,top,bottom:top+height,right:left+width,fit:style.objectFit}
    })
    expect(await image.getAttribute('src')).toBe(jpeg)
    await page.screenshot({path:folder+'/'+name+'.png'})
    // Landmarks on the actual seed 2481 frame at 11×. These bounds were
    // measured on the screen before adding any thumbnail metadata.
    expect(crop.fit).toBe('cover')
    expect(crop.top).toBeLessThan(.332)
    expect(crop.bottom).toBeGreaterThan(.691)
    expect(crop.left).toBeLessThan(.064)
    expect(crop.right).toBeGreaterThan(.931)
  }
  await fits('portrait')
  await page.setViewportSize({width:844,height:390})
  await fits('landscape')
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.locator('#open-journal').tap()
  await fits('reopened')
})
