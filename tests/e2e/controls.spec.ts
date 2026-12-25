import type {Page} from '@playwright/test'
import {test,expect,step,sheet,openMarsh,action} from './field'

const snap=(page:Page)=>page.evaluate(()=>window.marsh.snapshot())
test('desktop walking, optical power, misfocus, autofocus and mouse look',async ({page})=>{
  await openMarsh(page,'?dev=1&hideDev')
  await page.keyboard.press('b')
  await expect(page.locator('#mag')).toHaveText('6.0×')
  await page.mouse.move(640,400)
  await page.mouse.wheel(0,-125)
  await expect(page.locator('#mag')).toHaveText('7.0×')
  await page.locator('#autofocus').click()
  await page.locator('#focus').fill('0')
  await expect(page.locator('#focus-value')).toHaveText('1.5 m')
  await page.locator('#shoot').click()
  await expect(page.locator('#toast')).toContainText('out of focus')
  await expect(page.locator('#paper')).not.toBeVisible()
  await page.locator('#autofocus').click()
  await expect.poll(async()=>(await snap(page)).focus).toBeGreaterThan(6.7)
  await page.keyboard.press('p')
  await sheet(page,'review')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.locator('#vignette')).not.toBeVisible()
  const start=(await snap(page)).player
  await page.mouse.move(570,410)
  await page.mouse.down()
  await page.mouse.move(972,500,{steps:11})
  await page.mouse.up()
  const turned=(await snap(page)).player
  expect(turned.yaw).toBeLessThan(start.yaw-.32)
  expect(turned.pitch).toBeGreaterThan(start.pitch+.075)
  await page.keyboard.down('w')
  await expect.poll(async()=>(await snap(page)).player.z).toBeGreaterThan(start.z+.3)
  await page.keyboard.up('w')
  const timer=(await snap(page)).tick
  await page.keyboard.press('m')
  await sheet(page,'trail')
  const frozen=(await snap(page)).tick
  await page.waitForTimeout(180)
  expect((await snap(page)).tick).toBe(frozen)
  expect(frozen).toBeGreaterThanOrEqual(timer)
  await action(page,'home').click()
  expect((await snap(page)).player.z).toBe(start.z)
})

test('the developer panel steps time, changes weather, stages a subject and exports a replay',async ({page})=>{
  await openMarsh(page,'?dev=1&pause&seed=23')
  await page.locator('#dev').click()
  await page.locator('[name=weather]').selectOption('mist')
  await page.locator('[name=x]').fill('-69')
  await page.locator('[name=z]').fill('-47')
  await page.locator('[name=seconds]').fill('24803')
  await page.locator('[name=rate]').fill('2')
  await action(page,'set').click()
  let s=await snap(page)
  expect(s.weather).toBe('mist')
  expect(s.player.x).toBe(-69)
  expect(s.player.z).toBe(-47)
  await page.locator('#dev').click()
  await action(page,'step').click()
  s=await snap(page)
  expect(s.tick).toBe(30)
  expect(s.seconds).toBeCloseTo(24805)
  await page.locator('#dev').click()
  await page.locator('[name=species]').selectOption('wagtail')
  await action(page,'show').click()
  expect((await snap(page)).birds[0].species).toBe('wagtail')
  await page.locator('#dev').click()
  const download=page.waitForEvent('download')
  await action(page,'trace').click()
  const result=await download
  const data=await result.createReadStream()
  const parts=[]
  for await(const chunk of data)parts.push(chunk)
  const trace=JSON.parse(Buffer.concat(parts).toString())
  expect(trace.seed).toBe(23)
  expect(trace.ticks).toBe(30)
  expect(trace.events.some((e:{detail:string})=>e.detail==='wagtail clear')).toBe(true)
})

test.describe('touch',()=>{
  test.use({hasTouch:true,isMobile:true,deviceScaleFactor:3,viewport:{width:390,height:844}})

  test('touch the optics, pinch, photograph and review in portrait and landscape',async ({page})=>{
    await openMarsh(page)
    const touch=await page.context().newCDPSession(page)
    const pinch=(gap:number,start=false)=>touch.send('Input.dispatchTouchEvent',{
      type:start?'touchStart':gap?'touchMove':'touchEnd',
      touchPoints:gap?[{id:0,x:195-gap,y:380},{id:1,x:195+gap,y:380}]:[]
    })
    await page.locator('#optics').tap()
    await step(page,28)
    await expect(page.locator('#optics')).toHaveAttribute('aria-pressed','true')
    await pinch(55,true)
    await pinch(78)
    await pinch(0)
    await step(page,22)
    expect((await snap(page)).power).toBeGreaterThan(7.5)
    await page.locator('#autofocus').tap()
    await expect(page.locator('#focus')).toBeVisible()
    await page.locator('#autofocus').tap()
    await page.locator('#shoot').tap()
    await sheet(page,'review')
    await action(page,'egret').tap()
    await action(page,'save').tap()
    await sheet(page,'entry')
    await expect(page.locator('#dialog-title')).toHaveText('Little Egret')
    await expect(page.locator('#specimen')).toBeInViewport()
    await page.setViewportSize({width:844,height:390})
    await expect(page.locator('#specimen')).toBeInViewport()
    await action(page,'feed').tap()
    await action(page,'journal').tap()
    await expect(page.locator('.print')).toHaveCount(1)
    await action(page,'close').tap()
    for(const id of ['#optics','#shoot','#open-journal','#settings','#zoom']){
      await expect(page.locator(id)).toBeInViewport({ratio:.98})
    }
  })

  test('left stick walks, release stops and a drag pans the field view',async ({page})=>{
    await openMarsh(page,'?dev=1&hideDev')
    const t=await page.context().newCDPSession(page)
    const contact=(type:'touchStart'|'touchMove'|'touchEnd',x=0,y=0)=>t.send('Input.dispatchTouchEvent',{
      type,touchPoints:type==='touchEnd'?[]:[{id:0,x,y}]
    })
    const r=(await page.locator('#stick').boundingBox())!
    const start=(await snap(page)).player
    await contact('touchStart',r.x+r.width/2,r.y+15)
    await expect.poll(async()=>(await snap(page)).player.x).toBeGreaterThan(start.x+.42)
    await contact('touchEnd')
    await expect(page.locator('#stick')).not.toHaveClass(/active/)
    await step(page,3)
    const pos=(await snap(page)).player
    await page.waitForTimeout(200)
    expect((await snap(page)).player.x).toBeCloseTo(pos.x,2)
    await contact('touchStart',144,410)
    await contact('touchMove',290,471)
    await contact('touchEnd')
    expect((await snap(page)).player.yaw).toBeLessThan(pos.yaw-.13)
  })
})
