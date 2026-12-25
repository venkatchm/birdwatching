import {action,expect,identify,openMarsh,sheet,step,test} from './field'

test('the trail sketch selects one view on a shared path and names the same view in the field',async({page})=>{
  await openMarsh(page)
  await page.keyboard.press('m')
  for(const [id,title] of [['trees','Tree line'],['west','West pool'],['start','The shallows'],['quiet','Quiet bank'],['reeds','Reed walk']]){
    await action(page,'goto-'+id).click()
    await step(page,38)
    if(await page.locator('#vignette').isVisible()){
      await page.keyboard.press('b')
      await step(page,38)
    }
    await expect(page.locator('#zone')).toHaveText(title)
    await page.keyboard.press('m')
    await sheet(page,'trail')
    await expect(page.locator('.map-stop.here text')).toHaveText([title])
    await expect(page.locator('.chart p')).toContainText(title)
  }
})

test('the saved branch and dive photos retain their lookout through a restart',async({page})=>{
  await openMarsh(page,'?dev&hideDev&pause&walk=trees')
  await step(page,78)
  await page.keyboard.press('p')
  await identify(page,'roller')
  await page.goto('./?dev&hideDev&pause&walk=dive')
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await step(page,512)
  await page.keyboard.press('p')
  await identify(page,'kingfisher')
  await page.reload()
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
  await page.keyboard.press('j')
  await sheet(page,'journal')
  const cards=page.locator('.print')
  await expect(cards).toHaveCount(2)
  await expect(cards.nth(0)).toContainText('Quiet bank')
  await expect(cards.nth(1)).toContainText('Tree line')
})

test('the trailhead hint never directs a visitor away from the tree they just found',async({page})=>{
  // Visit before the opening hint timer elapses, then keep watching from
  // the path through the time the message would normally appear.
  await openMarsh(page,'')
  await page.keyboard.press('m')
  await action(page,'goto-trees').click()
  await expect(page.locator('#mag')).toHaveText('8.0×')
  await page.keyboard.press('b')
  await expect(page.locator('#vignette')).toBeHidden()
  await page.waitForTimeout(7350)
  expect(await page.locator('#toast').textContent()).not.toMatch(/turn left for the tree line/i)
  await expect(page.locator('#zone')).toHaveText('Tree line')
})

test('turning on the spot changes which side is marked without moving the player',async({page})=>{
  await openMarsh(page,'?dev&hideDev&pause&walk=trees')
  await step(page,60)
  const before=await page.evaluate(()=>window.marsh.snapshot().player)
  await page.keyboard.press('m')
  await sheet(page,'trail')
  expect(await page.locator('.map-stop.here text').allTextContents()).toEqual(['Tree line'])
  await page.keyboard.press('Escape')
  await page.evaluate(()=>window.marsh.act({type:'look',yaw:-1.96,pitch:0}))
  await step(page,1)
  await page.keyboard.press('m')
  await sheet(page,'trail')
  expect(await page.locator('.map-stop.here text').allTextContents()).toEqual(['West pool'])
  const after=await page.evaluate(()=>window.marsh.snapshot().player)
  expect([after.x,after.z]).toEqual([before.x,before.z])
})

test('the hint remains available at the opening rail and clears on a turn',async({page})=>{
  await openMarsh(page,'')
  const tip=page.locator('#toast')
  await expect(tip).toBeVisible({timeout:11000})
  await expect(tip).toContainText('Turn left for the tree line')
  await page.keyboard.press('m')
  await action(page,'goto-trees').click()
  await expect(tip).toBeHidden({timeout:1200})
  await expect(page.locator('#zone')).toHaveText('Tree line')
})
