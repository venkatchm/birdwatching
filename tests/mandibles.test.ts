import {test} from 'node:test'
import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {species} from '../src/sim/optics'
import {pairs,study} from '../src/sim/plumage'

const forms=[...species,...pairs.map(s=>study(s,true))].filter(s=>s!=='cormorant'&&s!=='harrier')
test('each surface feeder has separate, meeting upper and lower bill edges at both distances',async()=>{
  const io=new NodeIO()
  for(const name of forms)for(const lod of ['','-low']){
    const id=name+lod
    const doc=await io.read('art/models/'+id+'.glb')
    const p=doc.getRoot().listMeshes()[0].listPrimitives()[0]
    const part=p.getAttribute('_MOTION')!.getArray()!
    const xyz=p.getAttribute('POSITION')!.getArray()!
    const feed=p.listTargets()[0].getAttribute('POSITION')!.getArray()!
    const sides=[new Set<string>(),new Set<string>()]
    for(let i=0;i<part.length;i+=2){
      if(Math.abs(part[i])!==7)continue
      const j=i*3/2
      const key=[xyz[j],xyz[j+1],xyz[j+2],feed[j+1],feed[j+2]].map(a=>Math.round(a*1e6)).join(',')
      sides[+(part[i]<0)].add(key)
    }
    assert.ok(sides[0].size>=20&&sides[1].size>=20,id+' has a single solid bill')
    const shared=[...sides[1]].filter(point=>sides[0].has(point))
    assert.ok(shared.length>=14,id+' closed cutting edges did not meet')
  }
})
