import { test,expect,openMarsh,step } from './field'
import positions from '../fixtures/winter-positions.json' with {type:'json'}

test.describe('a long morning',()=>{
  test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  test('revisiting the stilt pool after eleven other studies restores the full model and photo',async({page})=>{
    await openMarsh(page)
    await page.locator('#optics').tap()
    await page.evaluate(()=>window.marsh.act({type:'zoom',value:12}))
    await step(page,78)
    async function visit(name:string) {
      const p=positions.find(row=>row.name===name)!
      await page.evaluate(({x,z,yaw,pitch,range})=>{
        const m=window.marsh
        m.act({type:'view',x,z,yaw,pitch})
        m.act({type:'focus',value:range})
        m.step(0)
      },p)
      const stats=()=>page.evaluate(id=>{
        window.marsh.step(0)
        return window.marsh.modelStats().find(m=>m.id===id)!
      },p.id)
      await expect.poll(async()=>(await stats()).indices,{timeout:6500}).toBeGreaterThan(60000)
      const actual=await stats()
      expect(actual.drawn).toBe(actual.indices)
      expect(actual.enabled).toBe(true)
      expect(await page.evaluate(async()=>(await window.marsh.capture()).target?.id)).toBe(p.id)
      return actual
    }
    const opening=await visit('stilt')
    for(const id of ['waterhen','swamphen','coot','pondHeron','nightHeron','greyHeron','purpleHeron','blackBittern','cinnamon','yellowBittern','pelican']){
      await visit(id)
    }
    expect(await visit('stilt')).toEqual(opening)
  })
})
