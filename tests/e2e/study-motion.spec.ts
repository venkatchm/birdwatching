import type {Page} from '@playwright/test'
import {test,action,expect,openMarsh,step,identify} from './field'
import sharp from 'sharp'

async function frame(page:Page) {
  const {data}=await sharp(await page.locator('#specimen').screenshot()).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true})
  return data
}
function difference(a:Buffer,b:Buffer){
  expect(a.length).toBe(b.length)
  return a.reduce((n,p,i)=>n+(Math.abs(p-b[i])>15?1:0),0)
}
async function enter(page:Page){
  await openMarsh(page,'?dev&hideDev&pause')
  await page.evaluate(()=>window.marsh.stage('wagtail'))
  await page.keyboard.press('b')
  await step(page,35)
  await page.keyboard.press('p')
  await identify(page,'wagtail')
  await expect(page.locator('#turntable')).toHaveAttribute('aria-busy','false')
  await page.waitForTimeout(370)
}
test('study motion can be paused in mid-flight, rotated and resumed independently of the field clock',async({page})=>{
  await enter(page)
  const before=await page.evaluate(()=>window.marsh.snapshot().tick)
  const control=action(page,'motion')
  await action(page,'glide').click()
  await expect(control).toHaveAccessibleName('Pause motion')
  await expect(control).toHaveText('¼×')
  const moving=await frame(page)
  await expect.poll(async()=>difference(moving,await frame(page))).toBeGreaterThan(900)
  await control.click()
  await expect(control).toHaveAccessibleName('Play motion')
  await page.waitForTimeout(100)
  const frozen=await frame(page)
  await page.waitForTimeout(340)
  expect(difference(frozen,await frame(page))).toBeLessThan(8)
  await action(page,'right').click()
  await expect.poll(async()=>difference(frozen,await frame(page))).toBeGreaterThan(1100)
  await action(page,'feed').click()
  await expect(control).toHaveAccessibleName('Play motion')
  const pose=await frame(page)
  await control.click()
  await expect.poll(async()=>difference(pose,await frame(page))).toBeGreaterThan(800)
  expect(await page.evaluate(()=>window.marsh.snapshot().tick)).toBe(before)
})

test('a reduced-motion phone starts still with all three poses and play in reach',async({page})=>{
  await page.setViewportSize({width:360,height:705})
  await page.emulateMedia({reducedMotion:'reduce'})
  await enter(page)
  const control=action(page,'motion')
  await expect(control).toHaveAccessibleName('Play motion')
  await action(page,'glide').click()
  for(const name of ['rest','feed','glide','motion']){
    await expect(action(page,name)).toBeInViewport({ratio:1})
  }
  expect(await page.locator('#paper').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
  const still=await frame(page)
  await page.waitForTimeout(520)
  expect(difference(still,await frame(page))).toBeLessThan(8)
})
