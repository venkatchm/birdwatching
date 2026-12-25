import { test, expect, openMarsh, action, sheet, step } from './field'

test.describe('Short laptop display',()=>{
  test.use({viewport:{width:1024,height:680}})
  test('all three trail notes keep the destinations and return controls together',async({page})=>{
    await openMarsh(page)
    await page.keyboard.press('m')
    await sheet(page,'trail')
    for(const num of [0,1,2]){
      await action(page,'part-'+num).click()
      const layout=await page.locator('#paper').evaluate(el=>({
        chapter:el.querySelector('h2')!.textContent,overflow:el.scrollHeight-el.clientHeight
      }))
      expect(layout.overflow,layout.chapter??'trail').toBeLessThanOrEqual(1)
      await expect(action(page,'home')).toBeInViewport({ratio:1})
      await expect(page.locator('#destinations')).toBeInViewport({ratio:1})
    }
  })
  test('a sound-enabled stilt study fits the pose controls and the return buttons',async({page})=>{
    await openMarsh(page,'?walk=rising&dev&hideDev&pause')
    await page.keyboard.press('b')
    await step(page,39)
    await page.keyboard.press('p')
    await sheet(page,'review')
    await action(page,'stilt').click()
    await action(page,'save').click()
    await sheet(page,'entry')
    await expect(page.locator('#turntable')).toHaveAttribute('aria-busy','false')
    expect(await page.locator('#paper').evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1)
    for(const id of ['listen','glide','journal','female','rest']){
      await expect(action(page,id)).toBeInViewport({ratio:1})
    }
  })
})
