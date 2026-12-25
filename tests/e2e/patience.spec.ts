import { test,expect,openMarsh,action,step,identify } from './field'
import { trailX } from '../../src/sim/land'

test('Reed walk offers no hidden lift correction or early photo, then the bird crosses the same view',async({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await openMarsh(page,'?dev&hideDev&walk=reeds&pause&seed=2481')
  await step(page,24)
  await page.keyboard.press('m')
  await action(page,'north').click()
  await step(page,18)
  await page.evaluate(()=>{
    const m=window.marsh
    m.act({type:'walk',forward:1,right:0})
    m.step(101)
    m.act({type:'walk',forward:0,right:0})
    const p=m.snapshot().player
    m.act({type:'look',yaw:1.50-p.yaw,pitch:-.258-p.pitch})
    m.step(120)
  })
  const p=await page.evaluate(()=>window.marsh.snapshot().player)
  expect(p.z).toBeCloseTo(43.92,1)
  expect(Math.abs(p.x-trailX(p.z))).toBeLessThan(1.7)
  const id='yellowBittern-0'
  expect(await page.evaluate(()=>window.marsh.frame()[0].id)).toBe(id)
  await page.keyboard.press('b')
  await step(page,45)
  const lifted=await page.evaluate(()=>window.marsh.snapshot().player)
  expect(lifted.yaw).toBeCloseTo(1.50,5)
  expect(lifted.pitch).toBeCloseTo(-.258,5)
  const early=await page.evaluate(()=>window.marsh.capture())
  expect(early.visible).not.toContain(id)
  expect(early.target).toBeUndefined()
  await step(page,1200)
  expect(await page.evaluate(()=>window.marsh.snapshot().player)).toEqual(lifted)
  await page.keyboard.press('p')
  await identify(page,'yellowBittern')
  await expect(page.locator('#dialog-title')).toHaveText('Yellow Bittern')
  expect(await page.evaluate(()=>window.marsh.trace().events.filter(e=>e.type==='photo').at(-1)?.detail)).toBe(id)
})
