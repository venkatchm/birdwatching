import {test,expect,action,openMarsh,step,sheet,identify} from './field'
import {replay} from '../../src/sim/marsh'

type Exposure=Awaited<ReturnType<Window['marsh']['capture']>>&{pixels:Record<string,number>}

for(const portrait of [false,true]){
  test.describe(portrait?'phone framing':'desktop framing',()=>{
    if(portrait)test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    test('the whole plunge fits the glass and the returning fish is recorded for the same individual',async({page})=>{
      const id='kingfisher-branch-11'
      await openMarsh(page,'?dev&hideDev&pause&walk=dive')
      const see=async()=>page.evaluate(async id=>{
        const m=window.marsh
        const view=await m.capture() as Exposure
        const state=m.snapshot().birds.find(b=>b.id===id)!
        return {state,area:view.pixels[id],target:view.target?.id}
      },id)
      await step(page,205)
      const onBranch=await see()
      expect(onBranch.target).toBe(id)
      expect(onBranch.area).toBeGreaterThan(80)
      await step(page,231)
      const falling=await see()
      expect(falling.area).toBeGreaterThan(28)
      expect(falling.state.state).toBe('fly')
      expect(falling.state.food).toBeUndefined()
      await step(page,8)
      const dipping=await see()
      expect(dipping.state.y).toBeLessThan(0)
      expect(dipping.area).toBeLessThan(falling.area*.5)
      expect(dipping.target).not.toBe(id)
      await step(page,12)
      const rising=await see()
      expect(rising.area).toBeGreaterThan(28)
      expect(rising.state.state).toBe('fly')
      expect(rising.state.food).toBe('fish')
      await step(page,51)
      const landed=await see()
      expect(landed.target).toBe(id)
      expect(landed.state.food).toBe('fish')
      expect(landed.state.x).toBe(onBranch.state.x)
      expect(landed.state.z).toBe(onBranch.state.z)
      if(portrait)await page.locator('#shoot').tap()
      else await page.keyboard.press('p')
      await identify(page,'kingfisher')
      await action(page,'journal').click()
      await action(page,'photo-0').click()
      await sheet(page,'record')
      await expect(page.locator('.observation')).toContainText('Catching a fish')
      await expect(page.locator('.names em')).toHaveText('Halcyon smyrnensis')
      await page.keyboard.press('Escape')
      await step(page,90)
      expect((await see()).state.food).toBeUndefined()
      const trace=await page.evaluate(()=>window.marsh.trace())
      expect(trace.actions.some(a=>a.action.type==='stage')).toBe(false)
      expect(replay(trace).snapshot()).toEqual(await page.evaluate(()=>window.marsh.snapshot()))
    })
  })
}
