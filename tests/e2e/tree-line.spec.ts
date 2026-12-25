import {test,expect,action,openMarsh,step,sheet,identify} from './field'
import {replay} from '../../src/sim/marsh'
import positions from '../fixtures/branches-positions.json' with {type:'json'}

type Exposure=Awaited<ReturnType<Window['marsh']['capture']>>&{pixels:Record<string,number>}

test('at the trailhead a real bird on the left is visible in the shutter before zooming',async({page})=>{
  await openMarsh(page)
  const left=await page.evaluate(async()=>{
    const m=window.marsh
    const f=m.frame().find(b=>b.u<.21&&b.species==='kingfisher')
    if(!f)return null
    const shot=await m.capture() as Exposure
    return {id:f.id,pixels:shot.pixels[f.id]}
  })
  expect(left?.id).toBe('kingfisher-branch-1')
  expect(left?.pixels).toBeGreaterThan(18)
  await expect(page.locator('#app')).not.toContainText(/Indian Roller|Common Myna|Kingfisher|Bee-eater/)
  await page.keyboard.press('m')
  await action(page,'goto-trees').click()
  await step(page,78)
  await expect(page.locator('#mag')).toHaveText('8.0×')
  expect((await page.evaluate(()=>window.marsh.capture())).target?.id).toBe('roller-branch-0')
  await page.keyboard.press('Space')
  await identify(page,'roller')
  await expect(page.locator('#dialog-title')).toHaveText('Indian Roller')
  await expect(page.locator('[lang=ta]')).toContainText(/[\u0b80-\u0bff]/)
  await expect(action(page,'listen')).toHaveCount(0)
  await action(page,'glide').click()
  await action(page,'left').click()
  await action(page,'journal').click()
  await expect(page.locator('.print-title')).toHaveText(['Indian Roller'])
  await action(page,'guide').click()
  await expect(page.locator('.guide-row.locked')).toHaveCount(3)
  await action(page,'species-roller').click()
  await sheet(page,'entry')
  await expect(page.locator('.names em')).toHaveText('Coracias benghalensis')
})

test('all four birds on the branches have enough visible plumage to photograph from the path',async({page})=>{
  await openMarsh(page)
  await page.keyboard.press('b')
  await page.evaluate(()=>window.marsh.act({type:'zoom',value:11}))
  await step(page,78)
  for(const stop of positions){
    const capture=await page.evaluate(async({x,z,yaw,pitch,range})=>{
      const m=window.marsh
      m.act({type:'view',x,z,yaw,pitch})
      m.act({type:'focus',value:range})
      m.step(0)
      return m.capture()
    },stop)
    expect(capture.target?.id).toBe(stop.id)
    expect(capture.target?.species).toBe(stop.name)
    expect(capture.visible).toContain(stop.id)
  }
  const trace=await page.evaluate(()=>window.marsh.trace())
  expect(trace.actions.some(e=>e.action.type==='stage')).toBe(false)
  expect(replay(trace).snapshot()).toEqual(await page.evaluate(()=>window.marsh.snapshot()))
})

test('at the western gap the same ducks can be photographed afloat and on the wing',async({page})=>{
  await openMarsh(page,'?walk=west&dev&hideDev&pause')
  await step(page,46)
  const look=async()=>page.evaluate(async()=>{
    const m=window.marsh
    const view=await m.capture() as Exposure
    const flock=m.snapshot().birds.filter(b=>b.id.startsWith('crossing-spotDuck-')&&view.pixels[b.id]>5)
    return {flock,id:view.target?.id}
  })
  const before=await look()
  expect(before.id).toMatch(/^crossing-spotDuck-/)
  expect(before.flock.filter(b=>b.state==='swim').length).toBeGreaterThanOrEqual(8)
  await step(page,240)
  const after=await look()
  expect(after.id).toMatch(/^crossing-spotDuck-/)
  expect(after.flock.filter(b=>b.state==='fly').length).toBeGreaterThanOrEqual(8)
  expect(after.flock.some(b=>b.id===before.id)).toBe(true)
  await page.keyboard.press('p')
  await sheet(page,'review')
  await page.locator('#other-bird').selectOption('spotDuck')
  await action(page,'save').click()
  await sheet(page,'entry')
  await action(page,'journal').click()
  await action(page,'photo-0').click()
  await expect(page.locator('.observation')).toContainText(/flight|flying/i)
  await page.keyboard.press('Escape')
  await step(page,510)
  const settled=await look()
  expect(settled.flock.filter(b=>b.state==='swim').length).toBeGreaterThanOrEqual(8)
})

test.describe('portrait observation',()=>{
  test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  test('the portrait trail map reaches both new views and saves an actual tree-line photo',async({page})=>{
    await openMarsh(page)
    await page.locator('#trail').tap()
    await page.locator('#destinations').selectOption('trees')
    await step(page,78)
    await expect(page.locator('#mag')).toHaveText('6.0×')
    await page.locator('#shoot').tap()
    await sheet(page,'review')
    await action(page,'roller').tap()
    await action(page,'save').tap()
    await sheet(page,'entry')
    await action(page,'journal').tap()
    await expect(page.locator('.print-title')).toHaveText('Indian Roller')
    await page.keyboard.press('Escape')
    await expect(page.locator('#vignette')).toBeVisible()
    await page.locator('#optics').tap()
    await step(page,30)
    await expect(page.locator('#vignette')).not.toBeVisible()
    await page.locator('#trail').tap()
    await page.locator('#destinations').selectOption('west')
    await step(page,54)
    const view=await page.evaluate(()=>window.marsh.capture())
    expect(view.target?.id).toMatch(/^crossing-spotDuck-/)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
  })
})

test('a nearby quiet wait brings a kingfisher from cover onto an initially empty branch',async({page})=>{
  await openMarsh(page)
  await page.keyboard.press('m')
  await action(page,'goto-quiet').click()
  const id='kingfisher-branch-11'
  const inspect=async()=>page.evaluate(async id=>{
    const m=window.marsh
    const shot=await m.capture() as Exposure
    return {body:m.snapshot().birds.find(b=>b.id===id),visible:shot.pixels[id],target:shot.target?.id}
  },id)
  await step(page,85)
  const far=await inspect()
  expect(far.visible).toBe(0)
  await step(page,55)
  expect((await inspect()).body?.state).toBe('fly')
  await step(page,50)
  const near=await inspect()
  expect(near.target).toBe(id)
  expect(near.body?.state).toBe('rest')
  expect(near.visible).toBeGreaterThan(350)
  await page.keyboard.press('Space')
  await identify(page,'kingfisher')
  await expect(page.locator('.names em')).toHaveText('Halcyon smyrnensis')
})
