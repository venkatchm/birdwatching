import sharp from 'sharp'
import type { Page } from '@playwright/test'
import {test,expect,step,sheet,openMarsh,action,identify} from './field'

test('switching encounters preserves 3D birds and the depth pass rejects obstructed subjects', async ({page})=>{
  await openMarsh(page)
  for(const name of ['cormorant','wagtail','egret','cormorant'] as const){
    for(const blocked of [false,true]){
      await page.evaluate(({name,blocked})=>window.marsh.stage(name,blocked),{name,blocked})
      await page.keyboard.press('b')
      await step(page,35)
      const shot=await page.evaluate(()=>window.marsh.capture())
      expect(shot.visible,name+' GPU visibility, blocked = '+blocked).toEqual(blocked?[]:['study-'+name])
      expect(shot.target?.species).toBe(blocked?undefined:name)
      if(blocked){
        await page.keyboard.press('Space')
        await expect(page.locator('#toast')).toContainText('No clear subject')
        await expect(page.locator('#paper')).not.toBeVisible()
      }
    }
  }
})

async function pixels(page:Page) {
  const {data}=await sharp(await page.locator('#specimen').screenshot()).removeAlpha().greyscale().raw().toBuffer({resolveWithObject:true})
  return data
}

test('rotating a 3D study and reopening it keeps visible geometry', async ({page})=>{
  await openMarsh(page)
  await page.keyboard.press('b')
  await step(page,31)
  await page.keyboard.press('Space')
  await identify(page,'egret')
  const dark=async()=> (await pixels(page)).reduce((n,pixel)=>n+Number(pixel<140),0)
  await expect.poll(dark).toBeGreaterThan(400)
  const a=await pixels(page)
  await action(page,'left').click()
  await action(page,'left').click()
  await expect.poll(async()=>{
    const b=await pixels(page)
    return a.reduce((n,p,i)=>n+Number(Math.abs(p-b[i])>20),0)
  }).toBeGreaterThan(1000)
  await action(page,'journal').click()
  await sheet(page,'journal')
  await action(page,'guide').click()
  await action(page,'species-egret').click()
  await sheet(page,'entry')
  await expect.poll(dark).toBeGreaterThan(400)
})

test('zooming from a distant bird to a detailed mesh draws every triangle',async ({page})=>{
  await openMarsh(page)
  const model=()=>page.evaluate(()=>window.marsh.modelStats().find(b=>b.id==='mudflat')!)
  const low=await model()
  expect(low.enabled).toBe(true)
  expect(low.drawn).toBe(low.indices)
  await page.keyboard.press('b')
  await step(page,30)
  const high=await model()
  expect(high.indices).toBeGreaterThan(low.indices*3)
  expect(high.drawn).toBe(high.indices)
  await page.keyboard.press('b')
  await step(page,30)
  expect(await model()).toEqual(low)
})
