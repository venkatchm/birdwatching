import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
// @ts-expect-error API published without types
import validator from 'gltf-validator'
import {NodeIO} from '@gltf-transform/core'
import {Marsh} from '../src/sim/marsh'
import {species} from '../src/sim/optics'
import {pairs} from '../src/sim/plumage'

test('a mixed flock contains both forms without multiplying the species or encounter IDs',()=>{
  assert.equal(species.length,40)
  assert.deepEqual(pairs,['stilt','pintail','shoveler','garganey'])
  for(const seed of [7,2481,660]){
    const m=new Marsh(seed)
    for(const name of pairs){
      const family=m.birds.filter(b=>b.species===name)
      assert.ok(family.filter(b=>b.female).length>=2)
      assert.ok(family.filter(b=>!b.female).length>=2)
      assert.equal(new Set(family.map(b=>b.id)).size,family.length)
    }
  }
})

test('separate female GLBs, lower levels of detail, actual shape differences and the compressed bundle agree',async()=>{
  const archive=gunzipSync(readFileSync('public/assets/birds/plumages.pack'))
  let offset=0
  for(const name of pairs){
    const id=name+'-female'
    for(const lod of ['-low','']){
      const file=readFileSync('art/models/'+id+lod+'.glb')
      if(lod){
        assert.ok(file.equals(archive.subarray(offset,offset+file.length)))
        offset+=file.length
      }else assert.ok(file.equals(gunzipSync(readFileSync('public/assets/birds/'+id+'.model.gz'))))
      const report=await validator.validateBytes(file)
      assert.equal(report.issues.numErrors+report.issues.numWarnings,0)
      const mesh=(await new NodeIO().readBinary(file)).getRoot().listMeshes()[0]
      const p=mesh.listPrimitives()[0]
      assert.equal(mesh.getName(),id)
      assert.equal(p.listTargets().length,2)
      const male=(await new NodeIO().read('art/models/'+name+lod+'.glb')).getRoot().listMeshes()[0].listPrimitives()[0]
      const span=(bird:typeof male)=>{
        const pos=bird.getAttribute('POSITION')!.getArray()!,delta=bird.listTargets()[1].getAttribute('POSITION')!.getArray()!
        let radius=0
        for(let i=0;i<pos.length;i+=3)radius=Math.max(radius,Math.abs(pos[i]+delta[i]))
        return radius*2
      }
      assert.ok(span(p)<span(male))
      assert.ok(span(p)>.59&&span(p)<.86)
      if(name==='pintail'){
        const tailZ=(bird:typeof male)=>{
          const pos=bird.getAttribute('POSITION')!.getArray()!,joints=bird.getAttribute('_MOTION')!.getArray()!
          let tip=0
          for(let i=0;i<pos.length;i+=3)if(joints[i/3*2]===2)tip=Math.min(tip,pos[i+2])
          return tip
        }
        assert.ok(tailZ(p)-tailZ(male)>.075)
      }
    }
  }
  assert.equal(archive.length,offset)
})
