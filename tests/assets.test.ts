import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
// @ts-expect-error gltf-validator is a JS package
import validator from 'gltf-validator'
import { NodeIO } from '@gltf-transform/core'

for (const [name,min,max] of [['egret',.44,.65],['cormorant',.29,.49],['wagtail',.067,.11]] as const) {
  test(name+' · glTF 2.0, physical size, shape keys, runtime and reduced mesh',async()=>{
    let highCount=0
    for(const lod of ['','-low']){
      const stem=name+lod+'.glb'
      const bytes=readFileSync('art/models/'+stem)
      assert.deepEqual(bytes,gunzipSync(readFileSync('public/assets/birds/'+stem+'.gz')))
      const result=await validator.validateBytes(bytes)
      assert.equal(result.issues.numErrors,0)
      assert.equal(result.issues.numWarnings,0)
      const doc=await new NodeIO().readBinary(bytes)
      const p=doc.getRoot().listMeshes()[0].listPrimitives()[0]
      const points=p.getAttribute('POSITION')!
      const height=points.getMax([])[1]-points.getMin([])[1]
      assert.ok(height>=min && height<=max,'height '+height)
      assert.equal(p.listTargets().length,2)
      if(lod)assert.ok(points.getCount()<highCount/3)
      else highCount=points.getCount()
    }
  })
}
