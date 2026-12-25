import {replay} from '../../src/sim/marsh'
import {test,expect,sheet,openMarsh,action,identify} from './field'

// Use only the same mouse, keyboard and menus as a visitor. The diagnostic
// API at the end reads the trace. No staging, teleport, forced look or stepping.
test('an uninterrupted walk finds three birds naturally, and the trace replays without WebGL',async({page},info)=>{
  const requests:string[]=[]
  page.on('request',req=>{if(req.url().startsWith('http'))requests.push(new URL(req.url()).origin)})
  await openMarsh(page,'?dev=1&hideDev')
  await expect(page.locator('body')).not.toContainText(/White Wagtail|Little Egret|Little Cormorant/)
  await page.keyboard.press('b')
  await expect(page.locator('#mag')).toHaveText('6.0×')
  await page.keyboard.press('Space')
  await identify(page,'egret')
  await page.keyboard.press('Escape')
  await page.keyboard.press('b')
  await page.waitForTimeout(900)

  // Lift the view to the bare branch to the left of the first shallows.
  await page.mouse.click(341,233)
  await page.keyboard.press('b')
  await page.mouse.wheel(0,-125)
  await page.mouse.wheel(0,-125)
  await expect(page.locator('#mag')).toHaveText('8.0×')
  await page.keyboard.press('Space')
  await identify(page,'cormorant')
  await page.keyboard.press('Escape')

  await page.keyboard.press('m')
  await action(page,'north').click()
  await page.keyboard.down('w')
  await expect(page.locator('#zone')).toHaveText('Mudflat bend',{timeout:17000})
  await page.waitForTimeout(1660)
  await page.keyboard.up('w')
  await page.waitForTimeout(120)
  await page.mouse.click(659,526)
  await page.keyboard.press('b')
  await expect(page.locator('#mag')).toHaveText('8.0×')
  await page.keyboard.press('Space')
  await identify(page,'wagtail')
  await action(page,'journal').click()
  await sheet(page,'journal')
  await expect(page.locator('.print-title')).toHaveText(['White Wagtail','Little Cormorant','Little Egret'])
  await expect(page.locator('.complete')).toBeVisible()
  expect([...new Set(requests)]).toEqual([new URL(page.url()).origin])

  const trace=await page.evaluate(()=>window.marsh.trace())
  expect(trace.actions.filter(a=>a.action.type==='stage'||a.action.type==='view')).toHaveLength(0)
  expect(trace.events.filter(e=>e.type==='photo').map(e=>e.detail)).toEqual(['shallows','timber','mudflat'])
  const result=replay(trace)
  expect(result.trace().events).toEqual(trace.events)
  expect(result.snapshot()).toEqual(await page.evaluate(()=>window.marsh.snapshot()))
  await info.attach('walk.json',{body:JSON.stringify(trace),contentType:'application/json'})
})
