import {test,expect,openMarsh,sheet,step,action} from './field'

test.describe('Photographs of groups',()=>{
  test.use({viewport:{width:402,height:714},hasTouch:true,isMobile:true,deviceScaleFactor:3})
  test('a portrait flock photo keeps its subject corners at the same scale as the bird across crops and reloads',async({page})=>{
    await openMarsh(page,'?dev&pause&hideDev&walk=rising')
    await page.locator('#optics').tap()
    await step(page,36)
    const subject=(await page.evaluate(()=>window.marsh.capture())).target!
    expect(subject.species).toBe('egret')
    await page.locator('#shoot').tap()
    async function checkCrop(){
      await sheet(page,'review')
      await expect(page.locator('.subject-box')).toBeVisible()
      const shown=await page.evaluate(async()=>{
        const img=document.querySelector<HTMLImageElement>('.print-scene img')!
        await img.decode()
        const image=img.getBoundingClientRect()
        const marker=document.querySelector('.subject-box')!.getBoundingClientRect()
        return {w:image.width,h:image.height,
          renderedHeight:Math.max(image.height,image.width*img.naturalHeight/img.naturalWidth),
          x:(marker.left+marker.width/2-image.left)/image.width,
          y:(marker.top+marker.height/2-image.top)/image.height,
          width:marker.width,height:marker.height}
      })
      expect(shown.x).toBeCloseTo(subject.u,2)
      expect(shown.y).toBeCloseTo(subject.v,2)
      expect(shown.width).toBeCloseTo(shown.height,0)
      const size=subject.extent*shown.renderedHeight
      expect(shown.height).toBeGreaterThan(size)
      expect(shown.height).toBeLessThan(size*1.45)
    }
    await checkCrop()
    await action(page,'later').tap()
    await expect(page.locator('#toast')).toContainText('Saved for later')
    await page.reload()
    await page.locator('#open-journal').tap()
    await action(page,'photo-0').tap()
    await checkCrop()
    await page.setViewportSize({width:844,height:390})
    await checkCrop()
    await page.setViewportSize({width:1280,height:800})
    await checkCrop()
  })
})
