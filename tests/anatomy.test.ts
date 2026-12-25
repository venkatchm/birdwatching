import {test} from 'node:test'
import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'

// Test GLB data as delivered to artists. Limits in metres, independent of
// renderer poses. In flight the egret's legs trail past its tail. The other
// birds' toes stay up close to their bodies.
for(const [species,span,minToe] of [
  ['egret',.92,.165],['cormorant',.865,.061],['wagtail',.25,.016],
] as const){
  test(species+' · wing span, flight leg position and foraging bill',async ()=>{
    for(const variant of ['','-low']){
      const doc=await new NodeIO().read('art/models/'+species+variant+'.glb')
      const p=doc.getRoot().listMeshes()[0].listPrimitives()[0]
      const rest=p.getAttribute('POSITION')!.getArray()!
      const joints=p.getAttribute('_MOTION')!.getArray()!
      const [peck,glide]=p.listTargets().map(t=>t.getAttribute('POSITION')!.getArray()!)
      const range=(part:number,axis:number,delta:typeof rest)=>{
        const values=rest.filter((_,i)=>i%3===axis&&Math.abs(joints[Math.floor(i/3)*2])===part)
        const changes=delta.filter((_,i)=>i%3===axis&&Math.abs(joints[Math.floor(i/3)*2])===part)
        const v=values.map((x,i)=>x+changes[i])
        return [Math.min(...v),Math.max(...v)]
      }
      const [left,right]=range(4,0,glide)
      assert.ok(Math.abs(right-left-span)<span*.045,'span '+(right-left))
      const [low]=range(3,1,glide)
      assert.ok(low>minToe,'drooping foot below '+minToe+' m, measured '+low)
      if(species==='egret')assert.ok(range(3,2,glide)[0]<range(2,2,glide)[0]-.04)
      if(species!=='cormorant')assert.ok(Math.abs(range(7,1,peck)[0])<.013)
    }
  })
}
