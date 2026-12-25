import {test} from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
// @ts-expect-error API published without types
import validator from 'gltf-validator'
import { NodeIO } from '@gltf-transform/core'
import { additions } from '../src/sim/fauna'

// Expectations kept apart from fit data. Full tip-to-tip estimates and
// plausible ranges are in docs/research. The measurements here are metres.
const limits:Record<string,[number,number]>={
  stilt:[.67,.83],woodSand:[.36,.41],commonSand:[.32,.36],marshSand:[.39,.45],
  greyHeron:[1.64,1.98],purpleHeron:[1.2,1.55],stork:[1.44,1.635],
  pelican:[2.27,2.68],harrier:[1.08,1.35],ibis:[1.11,1.42],glossy:[.8,1.11],
  pintail:[.79,.97],garganey:[.578,.757],shoveler:[.69,.875]
}
test('the compiled library retains every glTF and has a bounded initial transfer',()=>{
  const packed=readFileSync('public/assets/birds/flock.pack')
  assert.ok(packed.length<4_500_000)
  const data=gunzipSync(packed)
  let offset=0
  assert.ok(additions.length>=20)
  for(const name of additions){
    const low=readFileSync('art/models/'+name+'-low.glb')
    assert.ok(data.subarray(offset,offset+low.length).equals(low),name)
    offset+=low.length
    assert.ok(gunzipSync(readFileSync('public/assets/birds/'+name+'.model.gz')).equals(readFileSync('art/models/'+name+'.glb')))
  }
  assert.equal(data.length,offset)
})

for(const name of additions){
  test(name+' · anatomical surfaces and both poses are valid at both detail levels',async()=>{
    for(const lod of ['','-low']){
      const bytes=readFileSync('art/models/'+name+lod+'.glb')
      const report=await validator.validateBytes(bytes,{maxIssues:200})
      assert.equal(report.issues.numErrors,0,JSON.stringify(report.issues.messages.slice(0,2)))
      assert.equal(report.issues.numWarnings,0,JSON.stringify(report.issues.messages.slice(0,2)))
      const doc=await new NodeIO().readBinary(bytes)
      const mesh=doc.getRoot().listMeshes()[0]
      assert.equal(mesh.getName(),name)
      const p=mesh.listPrimitives()[0]
      const rest=p.getAttribute('POSITION')!.getArray()!
      const tags=p.getAttribute('_MOTION')!.getArray()!
      const [forage,glide]=p.listTargets().map(t=>t.getAttribute('POSITION')!.getArray()!)
      const seen=new Set<number>()
      let left=Infinity,right=-Infinity,minFoot=Infinity,feedBill=Infinity,restBill=Infinity,legWidth=0
      for(let i=0;i<rest.length;i+=3){
        const part=tags[i/3*2],weight=tags[i/3*2+1]
        seen.add(part)
        assert.ok(weight>=0 && weight<=1)
        for(let j=i;j<i+3;j++)assert.ok(Number.isFinite(rest[j]+forage[j]+glide[j]),name+' nonfinite pose at '+j)
        if(Math.abs(part)===4){
          left=Math.min(left,rest[i]+glide[i])
          right=Math.max(right,rest[i]+glide[i])
        }
        if(Math.abs(part)===3){
          minFoot=Math.min(minFoot,rest[i+1])
          legWidth=Math.max(legWidth,Math.abs(rest[i]))
        }
        if(part===7){
          feedBill=Math.min(feedBill,rest[i+1]+forage[i+1])
          restBill=Math.min(restBill,rest[i+1])
        }
      }
      for(const part of [0,1,2,-3,3,-4,4,6,7])assert.ok(seen.has(part),'missing region '+part)
      if(name==='bronzeWing'||name==='pheasant')assert.ok(legWidth>.061)
      assert.ok(Math.abs(minFoot)<.009,'foot contact '+minFoot)
      assert.ok(feedBill<restBill-.022,'bill did not approach food')
      const [min,max]=limits[name]??[.29,2.1]
      assert.ok(right-left>=min&&right-left<=max,'wing span '+(right-left))
      assert.ok(lod?p.getIndices()!.getCount()/3<4000:p.getIndices()!.getCount()/3>20000)
    }
  })
}
test('unfolding wing surfaces keep adjacent vertices together, including white flight feathers beneath a dark mantle',async()=>{
  for(const id of ['pondHeron','pheasant','harrier','stork','stilt','greyHeron','bronzeWing']){
    for(const lod of ['','-low']){
      const mesh=(await new NodeIO().read('art/models/'+id+lod+'.glb')).getRoot().listMeshes()[0].listPrimitives()[0]
      const pos=mesh.getAttribute('POSITION')!.getArray()!,marks=mesh.getAttribute('_MOTION')!.getArray()!
      const delta=mesh.listTargets()[1].getAttribute('POSITION')!.getArray()!,idx=mesh.getIndices()!.getArray()!
      let semi=0,longest=0
      for(let i=0;i<idx.length;i++){
        const a=idx[i],b=idx[(i-i%3)+(i+1)%3]
        if(Math.abs(marks[a*2])!==4)continue
        semi=Math.max(semi,Math.abs(pos[a*3]+delta[a*3]))
        longest=Math.max(longest,Math.hypot(...[0,1,2].map(j=>pos[a*3+j]+delta[a*3+j]-pos[b*3+j]-delta[b*3+j])))
      }
      assert.ok(longest/semi<(lod?.26:.14),id+lod+' edge spans '+(longest/semi*100).toFixed()+'% of a wing')
    }
  }
})
