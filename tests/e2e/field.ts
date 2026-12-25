import { test as base, expect, type Page } from '@playwright/test'
import type { Action, Marsh } from '../../src/sim/marsh'
import type { Species, Framed } from '../../src/sim/optics'

declare global {
  interface Window { marsh:{
    stage:(species:Species,blocked?:boolean,range?:number)=>void
    capture:()=>Promise<{visible:string[],target?:Framed}>
    frame:()=>Framed[]
    pause:(v?:boolean)=>void
    step:(ticks?:number)=>void
    act:(a:Action)=>void
    snapshot:()=>ReturnType<Marsh['snapshot']>
    trace:()=>ReturnType<Marsh['trace']>
    modelStats:()=>{id:string,enabled:boolean,indices:number,drawn:number}[]
    resolution:()=>number[]
  } }
}

export const test=base.extend<{runtime:void}>({
  runtime:[async ({page},use)=>{
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()) })
    await use()
    expect(errors).toEqual([])
  },{auto:true}]
})
export {expect}

export async function openMarsh(page:Page,query='?dev=1&hideDev&pause'){
  await page.goto('./'+query)
  await expect(page.locator('#app')).toHaveAttribute('data-ready','true',{timeout:15_000})
}
export const action=(page:Page,id:string)=>page.locator('[data-act="'+id+'"]').first()
export const sheet=(page:Page,name:string)=>expect(page.locator('#paper[open]')).toHaveAttribute('data-page',name)
export const step=(page:Page,ticks:number)=>page.evaluate(t=>window.marsh.step(t),ticks)
export async function identify(page:Page,id:Species){
  await sheet(page,'review')
  await action(page,id).click()
  await action(page,'save').click()
  await sheet(page,'entry')
}
