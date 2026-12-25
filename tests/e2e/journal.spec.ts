import {chromium} from '@playwright/test'
import sharp from 'sharp'
import {test,expect,step,sheet,openMarsh,action,identify} from './field'

test('a missed ID gives a clue, then the original photograph can be identified later',async ({page})=>{
  await openMarsh(page)
  await page.keyboard.press('b')
  await step(page,30)
  await page.keyboard.press('Space')
  await sheet(page,'review')
  const image=await page.locator('.print-scene img').getAttribute('src')
  expect(image).toMatch(/^data:image\/jpeg;base64,/)
  const jpeg=sharp(Buffer.from(image!.split(',')[1],'base64'))
  expect((await jpeg.metadata()).width).toBe(1280)
  expect((await jpeg.stats()).channels[0].stdev).toBeGreaterThan(5)
  await action(page,'wagtail').click()
  await action(page,'save').click()
  await expect(page.locator('.notice')).toContainText('Take another look')
  await expect(action(page,'save')).toBeDisabled()
  await action(page,'later').click()
  await expect(page.locator('#toast')).toContainText('Saved for later')
  await page.keyboard.press('j')
  await sheet(page,'journal')
  await expect(action(page,'guide')).toContainText('0 / 3')
  await expect(page.locator('.print-title')).toContainText('Unidentified')
  await action(page,'guide').click()
  await expect(page.locator('.guide-row.locked')).toHaveCount(3)
  await action(page,'journal').click()
  await action(page,'photo-0').click()
  expect(await page.locator('.print-scene img').getAttribute('src')).toBe(image)
  await identify(page,'egret')
  await expect(page.locator('#dialog-title')).toHaveText('Little Egret')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Space')
  await sheet(page,'review')
  await action(page,'egret').click()
  await action(page,'save').click()
  await expect(page.locator('#toast')).toContainText('already in your journal')
  await page.keyboard.press('j')
  await expect(page.locator('.print')).toHaveCount(1)
  await expect(action(page,'guide')).toContainText('1 / 3')
  expect(await page.locator('.print img').getAttribute('src')).toBe(image)
})

test('photograph, guide unlock, note and settings survive a real Chrome restart',async ({baseURL},info)=>{
  const profile=info.outputPath('isolated-chrome-profile')
  const launch=()=>chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,baseURL,viewport:{width:1280,height:800}})
  const note='Grey water, white plumes. பாதையில்.'
  let src=''
  const first=await launch()
  try{
    const page=first.pages()[0]
    await openMarsh(page,'')
    await expect(page.locator('body')).not.toContainText(/Little Egret|Little Cormorant|White Wagtail/)
    expect(await page.evaluate(()=>typeof window.marsh)).toBe('undefined')
    await page.keyboard.press('b')
    await expect(page.locator('#mag')).toHaveText('6.0×')
    await page.keyboard.press('Space')
    await identify(page,'egret')
    await action(page,'journal').click()
    await action(page,'photo-0').click()
    await sheet(page,'record')
    src=(await page.locator('.print-scene img').getAttribute('src'))!
    expect(src.length).toBeGreaterThan(10000)
    await page.locator('textarea').fill(note)
    await action(page,'note').click()
    await expect(page.locator('.notice')).toContainText('Notes saved')
    await page.keyboard.press('Escape')
    await page.locator('#settings').click()
    await page.locator('#quality').selectOption('balanced')
    await page.locator('#volume').fill('0')
    await expect(page.locator('#level')).toHaveText('Off')
  }finally{await first.close()}
  const second=await launch()
  try{
    const page=second.pages()[0]
    await openMarsh(page,'')
    await page.keyboard.press('h')
    await expect(page.locator('#quality')).toHaveValue('balanced')
    await expect(page.locator('#volume')).toHaveValue('0')
    await page.keyboard.press('Escape')
    await page.keyboard.press('j')
    await expect(page.locator('.print-title')).toHaveText('Little Egret')
    expect(await page.locator('.print img').getAttribute('src')).toBe(src)
    await action(page,'photo-0').click()
    await expect(page.locator('textarea')).toHaveValue(note)
    await action(page,'guide').click()
    await sheet(page,'entry')
    await expect(page.locator('.names')).toContainText('Egretta garzetta')
  }finally{await second.close()}
})

test('all three staged birds have the expected field guide identities and facts',async ({page})=>{
  await openMarsh(page)
  for(const [id,en,ta,la] of [
    ['egret','Little Egret','சின்னக்கொக்கு','Egretta garzetta'],
    ['cormorant','Little Cormorant','சின்ன நீர்க்காகம்','Microcarbo niger'],
    ['wagtail','White Wagtail','வெள்ளை வாலாட்டி','Motacilla alba'],
  ] as const){
    await page.evaluate(id=>window.marsh.stage(id),id)
    await page.locator('#optics').click()
    await step(page,36)
    await page.locator('#shoot').click()
    await identify(page,id)
    await expect(page.locator('#dialog-title')).toHaveText(en)
    await expect(page.locator('[lang=ta]')).toHaveText(ta)
    await expect(page.locator('.names em')).toHaveText(la)
    await expect(page.locator('.guide-text dt')).toHaveText(['Field marks','Habitat','Diet','In Chennai'])
    await expect(page.locator('#specimen')).toBeVisible()
    await action(page,id==='cormorant'?'dry':'feed').click()
    await action(page,'glide').click()
    await expect(action(page,'glide')).toHaveAttribute('aria-pressed','true')
    await page.keyboard.press('Escape')
  }
  await page.keyboard.press('j')
  await expect(page.locator('.print')).toHaveCount(3)
  await expect(page.locator('.complete')).toContainText('Three species recorded')
  await action(page,'guide').click()
  await expect(page.locator('.guide-row.locked')).toHaveCount(0)
})

test('Escape from an enlarged photo returns to the open identification',async ({page})=>{
  await openMarsh(page)
  await page.locator('#shoot').click()
  await sheet(page,'review')
  await action(page,'enlarge').click()
  await expect(page.locator('.print-scene.full')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.print-scene.full')).not.toBeVisible()
  await expect(page.locator('#paper[open]')).toBeVisible()
  await identify(page,'egret')
})

test('a photographed bird near the edge stays in the review crop',async ({page})=>{
  await openMarsh(page)
  const pos=await page.evaluate(()=>{
    // Isolate this subject. A second bird near centre would legitimately win.
    window.marsh.stage('egret')
    window.marsh.act({type:'look',yaw:-.58,pitch:0})
    return window.marsh.frame()[0]
  })
  expect(pos.id).toBe('study-egret')
  expect(pos.u).toBeGreaterThan(.88)
  await page.locator('#shoot').click()
  await sheet(page,'review')
  const x=await page.locator('.print-scene img').evaluate((el:HTMLImageElement,u)=>{
    const r=el.getBoundingClientRect()
    const width=Math.max(r.width,r.height*el.naturalWidth/el.naturalHeight)
    const frac=parseFloat(getComputedStyle(el).objectPosition)/100
    return (width*u+(r.width-width)*frac)/r.width
  },pos.u)
  expect(x).toBeGreaterThan(.03)
  expect(x).toBeLessThan(.97)
})

test('a photograph taken during a successful strike preserves the behaviour',async ({page})=>{
  await openMarsh(page)
  await page.keyboard.press('b')
  await step(page,125)
  await page.keyboard.press('Space')
  await identify(page,'egret')
  await action(page,'journal').click()
  await action(page,'photo-0').click()
  await sheet(page,'record')
  await expect(page.locator('.observation')).toContainText('Catching a fish')
})
