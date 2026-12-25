// A clean, interactive Playwright field session for repeatable visual QA.
// This intentionally uses only the public game UI with no developer query.
// Send lines on stdin. Each line produces an updated viewport screenshot.
import { chromium } from 'playwright'
import { createInterface } from 'node:readline'
import { mkdirSync } from 'node:fs'

export async function fieldSession(url){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const folder='.work/field-session'
  mkdirSync(folder,{recursive:true})
  const input=createInterface({input:process.stdin})
  try {
    const page=await browser.newPage({viewport:{width:1024,height:680}})
    const messages=[]
    page.on('pageerror',e=>messages.push(e.message))
    page.on('console',m=>{if(m.type()==='error')messages.push(m.text())})
    await page.goto(url)
    await page.locator('#app[data-ready]').waitFor()
    let counter=0
    async function photograph(){
      await page.screenshot({path:folder+'/'+counter+'.png'})
      console.log('View '+counter++,messages)
    }
    console.log('key k | hold k ms | click x y | drag x y X Y | wheel dy | wait ms | reload | quit')
    console.log('Chain commands with commas. Blank line takes a screenshot.')
    await photograph()
    for await(const line of input){
      for(const command of line.split(',')){
        const [op,...args]=command.trim().split(/\s+/)
        const [x,y,a,b]=args.map(Number)
        if(op==='quit')return
        if(op==='key')await page.keyboard.press(args[0])
        if(op==='hold'){
          await page.keyboard.down(args[0])
          await page.waitForTimeout(y)
          await page.keyboard.up(args[0])
        }
        if(op==='click')await page.mouse.click(x,y)
        if(op==='drag'){
          await page.mouse.move(x,y)
          await page.mouse.down()
          await page.mouse.move(a,b,{steps:18})
          await page.mouse.up()
        }
        if(op==='wheel')await page.mouse.wheel(0,x)
        if(op==='wait')await page.waitForTimeout(x)
        if(op==='reload'){
          await page.reload()
          await page.locator('#app[data-ready]').waitFor()
        }
      }
      await photograph()
    }
  }finally{
    input.close()
    await browser.close()
  }
}
