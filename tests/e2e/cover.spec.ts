import {trailX} from '../../src/sim/land'
import {test,expect,openMarsh} from './field'
import type {Page} from '@playwright/test'
import type {Subject} from '../../src/sim/optics'

async function survey(page:Page,id:string,z:number){
  return page.evaluate(async({id,z,x})=>{
    const m=window.marsh as typeof window.marsh&{subjects:()=>Subject[]}
    const b=m.subjects().find(q=>q.id===id)!.center
    m.act({type:'view',x,z,yaw:1.5,pitch:0})
    const dx=b.x-x,dy=b.y-m.snapshot().player.y,dz=b.z-z
    const yaw=Math.atan2(dx,dz),pitch=Math.atan2(dy,Math.hypot(dx,dz))
    m.act({type:'view',x,z,yaw,pitch})
    m.act({type:'focus',value:Math.hypot(dx,dy,dz)})
    m.step(0)
    const cap=await m.capture() as Awaited<ReturnType<typeof m.capture>>&{pixels:Record<string,number>}
    return {id:cap.target?.id,pixels:cap.pixels[id],visible:cap.visible.includes(id),framed:m.frame()[0]?.id}
  },{id,z,x:trailX(z)})
}
async function ready(page:Page){
  await openMarsh(page)
  await page.evaluate(()=>{
    const m=window.marsh
    m.act({type:'optics',on:true,aspect:innerWidth/innerHeight})
    m.act({type:'zoom',value:11})
    m.step(78)
  })
}

test('a sliver of the real wagtail behind the rail is insufficient. A side step yields a clear sighting',async({page})=>{
  await ready(page)
  const blocked=await survey(page,'mudflat',-29.3)
  expect(blocked.framed).toBe('mudflat')
  expect(blocked.pixels).toBeGreaterThan(5)
  expect(blocked.pixels).toBeLessThan(350)
  expect(blocked.id).not.toBe('mudflat')
  expect(blocked.visible).toBe(false)
  const open=await survey(page,'mudflat',-31.3)
  expect(open.id).toBe('mudflat')
  expect(open.pixels).toBeGreaterThan(1600)
  expect(open.visible).toBe(true)
})
test('a real bittern has a narrow sightline and a partly obscured duck cannot win a photograph',async({page})=>{
  await ready(page)
  for(const [id,bad,good] of [['yellowBittern-0',49.91,43.91],['spotDuck-0',24.56,21.96]] as const){
    const hidden=await survey(page,id,bad)
    expect(hidden.framed).toBe(id)
    expect(hidden.id).not.toBe(id)
    expect(hidden.visible).toBe(false)
    const found=await survey(page,id,good)
    expect(found.id).toBe(id)
    expect(found.pixels).toBeGreaterThan(3000)
    expect(found.visible).toBe(true)
  }
})
