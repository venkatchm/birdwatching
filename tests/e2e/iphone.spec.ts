import {test,expect,openMarsh,action,sheet,step,identify} from './field'

// The emulated profile exercises the real app's routing, not iPhone GPU speed.
const safari='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Mobile/15E148 Safari/604.1'
const phone={viewport:{width:390,height:699},isMobile:true,hasTouch:true,deviceScaleFactor:3}

test.describe('Retina iPhone Safari',()=>{
  test.use({...phone,userAgent:safari})

  test('field, binoculars, exposure and guide keep the display detail through a reload',async({page})=>{
    await openMarsh(page)
    const pixels=()=>page.evaluate(()=>window.marsh.resolution())
    expect(await pixels()).toEqual([1170,2097])
    await page.locator('#optics').tap()
    await step(page,36)
    expect(await pixels()).toEqual([1170,2097])
    await page.locator('#shoot').tap()
    await sheet(page,'review')
    const size=()=>page.locator('.print-scene img').evaluate(async(el:HTMLImageElement)=>{
      await el.decode()
      return [el.naturalWidth,el.naturalHeight]
    })
    expect(await size()).toEqual([1170,2097])
    await identify(page,'egret')
    await expect(page.locator('#turntable')).toHaveAttribute('aria-busy','false')
    await expect.poll(()=>page.locator('#specimen').evaluate((c:HTMLCanvasElement)=>
      [c.width/c.clientWidth,c.height/c.clientHeight].map(n=>n.toFixed(2)))).toEqual(['3.00','3.00'])
    await page.reload()
    await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
    await page.locator('#open-journal').tap()
    await action(page,'photo-0').tap()
    await sheet(page,'record')
    expect(await size()).toEqual([1170,2097])
  })

  test('manual choices survive rotations and reloads, and Automatic is recoverable',async({page})=>{
    await openMarsh(page)
    const pixels=()=>page.evaluate(()=>window.marsh.resolution())
    await page.locator('#settings').tap()
    const menu=page.locator('#quality')
    await expect(menu).toHaveValue('auto')
    await menu.selectOption('light')
    await expect.poll(pixels).toEqual([390,699])
    await page.reload()
    await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
    await page.locator('#settings').tap()
    await expect(menu).toHaveValue('light')
    await menu.selectOption('balanced')
    await expect.poll(pixels).toEqual([780,1398])
    await page.setViewportSize({width:844,height:330})
    await expect.poll(pixels).toEqual([1688,660])
    await menu.selectOption('high')
    await expect.poll(pixels).toEqual([2532,990])
    await menu.selectOption('auto')
    await action(page,'close').tap()
    await page.reload()
    await expect(page.locator('#app')).toHaveAttribute('data-ready','true')
    await expect.poll(pixels).toEqual([2532,990])
    await page.setViewportSize({width:390,height:699})
    await expect.poll(pixels).toEqual([1170,2097])
  })

  test('sustained slow frames reduce the active canvas and the settings report the last field sample',async({page})=>{
    // Delay delivery of real animation frames. Neither the game's clock
    // nor performance.now() is mocked. This checks the policy, not speed.
    await page.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=callback=>raf(()=>setTimeout(()=>callback(performance.now()),50))
    })
    await openMarsh(page,'?dev&hideDev&seed=2481')
    await expect.poll(()=>page.evaluate(()=>window.marsh.resolution()[0]),{timeout:8500}).toBeLessThan(1170)
    await page.locator('#settings').tap()
    await expect(page.locator('#quality')).toHaveValue('auto')
    const report=page.locator('#last-frame')
    const [w,h]=await page.evaluate(()=>window.marsh.resolution())
    await expect(report).toContainText(w+' × '+h)
    await expect(report).toContainText(/\d+\.\d fps/)
    await page.locator('#quality').selectOption('balanced')
    await action(page,'close').tap()
    await expect.poll(()=>page.evaluate(()=>window.marsh.resolution())).toEqual([780,1398])
    const first=await page.evaluate(()=>window.marsh.snapshot().tick)
    await page.waitForFunction(t=>window.marsh.snapshot().tick>t+86,first)
    await page.locator('#settings').tap()
    await expect(report).toContainText('780 × 1398')
    await expect(report).toContainText(/\d+\.\d fps/)
    expect(await page.evaluate(()=>window.marsh.resolution())).toEqual([780,1398])
  })
})

test.describe('Other browsers keep their presets',()=>{
  test.describe('touch Chrome',()=>{
    test.use({...phone,userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'})
    test('an identical phone viewport without Safari uses the original Light preset',async({page})=>{
      await openMarsh(page)
      expect(await page.evaluate(()=>window.marsh.resolution())).toEqual([390,699])
      await page.locator('#settings').tap()
      await expect(page.locator('#quality')).toHaveValue('light')
      await expect(page.locator('#quality option')).toHaveCount(3)
    })
  })
  test.describe('desktop',()=>{
    test.use({viewport:{width:1280,height:800},deviceScaleFactor:2})
    test('narrowing a high DPI window never switches it to the phone renderer',async({page})=>{
      await openMarsh(page)
      const pixels=()=>page.evaluate(()=>window.marsh.resolution())
      expect(await pixels()).toEqual([1920,1200])
      await page.setViewportSize({width:390,height:699})
      await expect.poll(pixels).toEqual([585,1048])
      await page.locator('#settings').click()
      await expect(page.locator('#quality')).toHaveValue('high')
      await expect(page.locator('#last-frame')).toHaveCount(0)
      await expect(page.locator('#quality option')).toHaveCount(3)
      await page.locator('#quality').selectOption('balanced')
      await expect.poll(pixels).toEqual([487,873])
      await page.locator('#quality').selectOption('light')
      await expect.poll(pixels).toEqual([390,699])
    })
  })
})
