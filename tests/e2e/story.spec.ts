import {test,expect,openMarsh,sheet,action,identify,step} from './field'
import positions from '../fixtures/winter-positions.json' with {type:'json'}
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'

const folder='.work/photo-story'
test('the Long Pool story contains only confirmed exposures and saves a real three-picture print after a restart',async({page})=>{
  mkdirSync(folder,{recursive:true})
  await page.setViewportSize({width:1440,height:900})
  const openStory=async()=>{
    await page.keyboard.press('j')
    await sheet(page,'journal')
    await action(page,'story').click()
    await sheet(page,'story')
  }
  await openMarsh(page)
  await openStory()
  await expect(page.locator('.study-sketch')).toHaveCount(3)
  await expect(page.locator('.field-story')).not.toContainText(/Stilt|Harrier|Sandpiper/i)
  await expect(action(page,'keep')).toHaveCount(0)
  await page.waitForTimeout(335)
  await page.screenshot({path:folder+'/clues.png'})
  await action(page,'pool').click()
  expect(await page.evaluate(()=>window.marsh.snapshot().player.z)).toBeCloseTo(-11.11)
  await page.keyboard.press('b')
  await page.evaluate(()=>window.marsh.act({type:'zoom',value:11}))
  await step(page,78)
  for(const name of ['harrier','stilt','woodSand'] as const){
    const place=positions.find(p=>p.name===name)!
    await page.evaluate(({x,z,yaw,pitch,range})=>{
      const m=window.marsh
      m.act({type:'view',x,z,yaw,pitch})
      m.act({type:'focus',value:range})
      m.step(0)
    },place)
    await page.waitForTimeout(250)
    await step(page,0)
    await page.keyboard.press('p')
    await sheet(page,'review')
    if(name==='woodSand'){
      await action(page,'later').click()
      await openStory()
      await expect(page.locator('.exposure')).toHaveCount(2)
      await expect(page.locator('.field-story')).not.toContainText(/Sandpiper/i)
      await expect(action(page,'keep')).toHaveCount(0)
      await action(page,'back').click()
      await action(page,'photo-0').click()
    }
    await identify(page,name)
    await action(page,'close').click()
  }
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await openStory()
  const images=page.locator('.exposure img')
  await expect(images).toHaveCount(3)
  await expect(page.locator('.story-cards h3')).toHaveText(['Western Marsh Harrier','Black-winged Stilt','Wood Sandpiper'])
  await expect(page.locator('.study-sketch')).toHaveCount(0)
  const stored=await images.evaluateAll(nodes=>nodes.map(n=>(n as HTMLImageElement).src))
  await expect(action(page,'keep')).toBeEnabled()
  await page.waitForTimeout(400)
  await page.screenshot({path:folder+'/complete.png'})
  const waitDownload=page.waitForEvent('download')
  await action(page,'keep').click()
  const file=await waitDownload
  expect(file.suggestedFilename()).toContain('The rising.jpg')
  const name=folder+'/story.jpg'
  await file.saveAs(name)
  const meta=await sharp(name).metadata()
  expect([meta.width,meta.height,meta.format]).toEqual([1920,1140,'jpeg'])
  // Each exported image must contain a different scene with actual detail.
  const mean=[]
  for(let i=0;i<3;i++){
    const crop=await sharp(name).extract({left:82+i*595,top:337,width:566,height:391}).toBuffer()
    const stats=await sharp(crop).stats()
    expect(stats.entropy).toBeGreaterThan(2.2)
    mean.push(Math.round(stats.channels[1].mean))
  }
  expect(new Set(mean).size).toBe(3)
  await action(page,'print-0').click()
  await sheet(page,'record')
  await expect(page.locator('.print-scene img')).toHaveAttribute('src',stored[0])
  await action(page,'guide').click()
  await sheet(page,'entry')
  await action(page,'back').click()
  await sheet(page,'record')
  await expect(action(page,'back')).toHaveText('The rising')
  await action(page,'back').click()
  await sheet(page,'story')
  await action(page,'back').click()
  await sheet(page,'journal')
  expect(await page.locator('.print img').evaluateAll(nodes=>nodes.map(n=>(n as HTMLImageElement).src))).toEqual(stored.reverse())
  await openMarsh(page,'?dev=1&seed=491&hideDev&pause')
  await openStory()
  await expect(page.locator('.study-sketch')).toHaveCount(3)
  await page.locator('#day').selectOption('1')
  await expect(page.locator('.exposure')).toHaveCount(3)
  await expect(action(page,'keep')).toBeEnabled()
})

test.describe('pocket field record',()=>{
  test.use({isMobile:true,hasTouch:true,viewport:{width:320,height:640}})
  test('the clue page is reachable by tap and fits a narrow screen',async({page})=>{
    mkdirSync(folder,{recursive:true})
    await openMarsh(page)
    await page.locator('#open-journal').tap()
    await sheet(page,'journal')
    expect(await page.locator('#paper').evaluate(d=>d.scrollWidth-d.clientWidth)).toBe(0)
    await action(page,'story').tap()
    await sheet(page,'story')
    await page.waitForTimeout(310)
    expect(await page.locator('#paper').evaluate(d=>d.scrollWidth-d.clientWidth)).toBe(0)
    await page.screenshot({path:folder+'/mobile.png'})
    await action(page,'pool').tap()
    await expect(page.locator('#paper')).toBeHidden()
    expect(await page.evaluate(()=>window.marsh.snapshot().player.z)).toBeCloseTo(-11.11)
  })
})
