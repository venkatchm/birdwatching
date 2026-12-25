import {test,expect,sheet,openMarsh,action,identify,step} from './field'

test('a fresh visit honours reduced motion, keeps developer tools out and opens all local credits',async({page,request})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await openMarsh(page,'')
  expect(await page.evaluate(()=>typeof window.marsh)).toBe('undefined')
  await expect(page.locator('#dev')).toHaveCount(0)
  await expect(page.locator('#dialog-title')).toHaveCount(0)
  await page.keyboard.press('h')
  await sheet(page,'settings')
  await expect(page.locator('#stride')).toHaveValue('off')
  await page.locator('#stride').selectOption('on')
  await action(page,'credits').click()
  await sheet(page,'about')
  const [credits]=await Promise.all([page.waitForEvent('popup'),page.getByText('Sources and licences').click()])
  await expect(credits.getByRole('heading',{name:'Sources and licences'})).toBeVisible()
  await expect(credits.locator('main')).toContainText('© ESA WorldCover project 2021')
  const files=await credits.locator('a[href^="./licenses/"]').evaluateAll(links=>links.map(l=>(l as HTMLAnchorElement).href))
  expect(files.length).toBeGreaterThanOrEqual(5)
  for(const file of files){
    const r=await request.get(file)
    expect(r.status()).toBe(200)
    expect(await r.text()).toContain('Copyright')
  }
  await credits.close()
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.keyboard.press('h')
  await expect(page.locator('#stride')).toHaveValue('on')
})

test('a new morning keeps the first sighting and permits the new encounter',async({page})=>{
  await openMarsh(page,'')
  for(let i=0;i<2;i++){
    await page.locator('#optics').click()
    await expect(page.locator('#mag')).toHaveText('6.0×')
    await page.locator('#shoot').click()
    await identify(page,'egret')
    await action(page,'journal').click()
    await sheet(page,'journal')
    await expect(page.locator('.print-title')).toHaveCount(i+1)
    await expect(action(page,'guide')).toContainText('1 / 3')
    if(i===1)break
    await page.keyboard.press('Escape')
    await page.locator('#settings').click()
    await Promise.all([page.waitForEvent('load'),action(page,'visit').click()])
    await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  }
})

test('two tabs racing to confirm the same sighting write it only once',async({page,context})=>{
  const other=await context.newPage()
  const tabs=[page,other]
  await Promise.all(tabs.map(async p=>{
    await openMarsh(p)
    await p.keyboard.press('b')
    await step(p,30)
    await p.keyboard.press('Space')
    await sheet(p,'review')
    await action(p,'egret').click()
  }))
  await Promise.all(tabs.map(p=>action(p,'save').click()))
  await Promise.all(tabs.map(p=>p.waitForFunction(()=>document.querySelector('[data-page=entry]') || document.querySelector('#toast')?.textContent?.includes('already in your journal'))))
  const winners=await Promise.all(tabs.map(p=>p.locator('[data-page=entry]').isVisible()))
  expect(winners.filter(Boolean)).toHaveLength(1)
  await other.close()
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.locator('#open-journal').click()
  await expect(page.locator('.print-title')).toHaveText(['Little Egret'])
})

test('the open-water cormorant is clear on the surface and hidden during its real dive',async({page})=>{
  await openMarsh(page)
  const frame=await page.evaluate(()=>{
    const m=window.marsh
    const b=m.snapshot().birds.find(b=>b.id==='diver')!
    const xy={x:b.x-6,z:b.z}
    m.act({type:'view',...xy,yaw:Math.PI/2,pitch:0})
    m.act({type:'look',yaw:0,pitch:Math.atan2(b.y+.18-m.snapshot().player.y,6)})
    m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
    m.step(30)
    return m.capture()
  })
  expect(frame.target?.id).toBe('diver')
  expect(frame.visible).toContain('diver')
  await step(page,165)
  const below=await page.evaluate(async()=>{
    const m=window.marsh
    const b=m.snapshot().birds.find(b=>b.id==='diver')!
    const {x,z,y,pitch,yaw}=m.snapshot().player
    m.act({type:'look',yaw:Math.atan2(b.x-x,b.z-z)-yaw,pitch:Math.atan2(-y,Math.hypot(b.x-x,b.z-z))-pitch})
    return {b,shot:await m.capture()}
  })
  expect(below.b.state).toBe('dive')
  expect(below.b.y).toBeLessThan(-.33)
  expect(below.shot.visible).not.toContain('diver')
  expect(below.shot.target).toBeUndefined()
})
