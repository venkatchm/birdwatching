import sharp from 'sharp'
import {test,expect,action,openMarsh,step,sheet,identify} from './field'
import {replay} from '../../src/sim/marsh'

// Seed, frame and crops observed at the actual trailhead. No subject is
// staged and no material, scene graph, ID or stored photo is substituted.
test('the egret really lifts a silvery fish, swallows it, and its saved catch survives restart',async({page})=>{
  await openMarsh(page,'?walk=feeding&dev&hideDev&pause')
  await step(page,117)
  const shot=await page.evaluate(()=>window.marsh.capture())
  expect(shot.target?.id).toBe('shallows')
  const atBill=async()=>{
    const source=await page.screenshot()
    const pixels=await sharp(source).extract({left:793,top:244,width:53,height:73}).removeAlpha().raw().toBuffer()
    let count=0
    for(let i=0;i<pixels.length;i+=3){
      const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]]
      if(g>r+7&&b>r+4&&g>68)count++
    }
    return count
  }
  const fish=await atBill()
  expect(fish).toBeGreaterThan(30)
  await page.keyboard.press('Space')
  await identify(page,'egret')
  await expect(page.locator('#turntable')).toHaveAttribute('aria-busy','false')
  await action(page,'feed').click()
  await expect(action(page,'feed')).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Escape')
  await step(page,35)
  expect(await atBill()).toBeLessThan(fish/3)
  const trace=await page.evaluate(()=>window.marsh.trace())
  expect(trace.events.some(e=>e.type==='catch'&&e.detail==='shallows'&&e.food==='fish')).toBe(true)
  expect(replay(trace).snapshot()).toEqual(await page.evaluate(()=>window.marsh.snapshot()))
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.keyboard.press('j')
  await action(page,'photo-0').click()
  await sheet(page,'record')
  await expect(page.locator('.observation')).toContainText('Catching a fish')
})

test('the Great Egret in the mixed feeding line carries a frog and the correct individual gets the photo',async({page})=>{
  await openMarsh(page)
  await page.evaluate(()=>{
    const m=window.marsh
    m.act({type:'view',x:-70,z:-48,yaw:1.59,pitch:-.049})
    m.act({type:'optics',on:true,aspect:1.6})
    m.act({type:'zoom',value:12})
    m.act({type:'look',yaw:0,pitch:0})
    m.step(174)
  })
  const id='greatEgret-1'
  const shot=await page.evaluate(()=>window.marsh.capture())
  expect(shot.target?.id).toBe(id)
  const state=await page.evaluate(()=>window.marsh.snapshot())
  expect(state.birds.find(b=>b.id===id)?.food).toBe('frog')
  await page.locator('#shoot').click()
  await sheet(page,'review')
  await action(page,'later').click()
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.keyboard.press('j')
  await action(page,'photo-0').click()
  await identify(page,'greatEgret')
  await action(page,'journal').click()
  await action(page,'photo-0').click()
  await expect(page.locator('.observation')).toContainText('Catching a frog')
  await expect(page.locator('.names em')).toHaveText('Ardea alba')
})

test('saving a later view as uncertain cannot overwrite the identified catch',async({page})=>{
  await openMarsh(page,'?walk=feeding&dev&hideDev&pause')
  await step(page,117)
  await page.keyboard.press('Space')
  await sheet(page,'review')
  const original=await page.locator('.print-scene img').getAttribute('src')
  expect(original).toMatch(/^data:image\/jpeg;base64,/)
  await identify(page,'egret')
  await page.keyboard.press('Escape')
  await step(page,35)
  await page.keyboard.press('Space')
  await sheet(page,'review')
  expect(await page.locator('.print-scene img').getAttribute('src')).not.toEqual(original)
  await action(page,'later').click()
  await expect(page.locator('#toast')).toContainText('already in your journal')
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.keyboard.press('j')
  await expect(page.locator('.print-title')).toHaveText(['Little Egret'])
  await action(page,'photo-0').click()
  await sheet(page,'record')
  expect(await page.locator('.print-scene img').getAttribute('src')).toEqual(original)
  await expect(page.locator('.observation')).toContainText('Catching a fish')
})
