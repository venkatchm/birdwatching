import assert from 'node:assert/strict'
import {test} from 'node:test'
import {thumbnailLimits} from '../src/render/thumbnail'

const width=100,height=120
const fullFrame=new Uint8Array(width*height*4)
function draw(x:number,y:number,id:number,blue=0){
  const offset=((height-1-y)*width+x)*4
  fullFrame.set([id,255,blue,255],offset)
}
// Three disconnected parts of a bird, a neighbour and a foreground obstruction.
const edges=[[54,6],[84,37],[67,49]]
for(const [x,y] of edges)draw(x,y,72)
draw(1,2,71)
draw(98,119,72,255)

test('journal card bounds preserve off-centre subjects at any display ratio and ignore neighbouring IDs and obstacles',()=>{
  const anchor={u:.69,v:.27}
  for(const source of [.462,1,1.6,2.16]){
    const [min,max]=thumbnailLimits(fullFrame,width,height,72,anchor,source)!
    assert.ok(min<source*.7&&max>source&&max<1.4*source)
    for(const card of [.5,1,1.48,1.75,2.2]){
      const used=Math.max(min,Math.min(max,card))
      const w=Math.min(1,used/source),h=Math.min(1,source/used)
      const left=anchor.u*(1-w),top=anchor.v*(1-h)
      for(const [x,y] of edges){
        assert.ok(left<x/width&&left+w>(x+1)/width)
        assert.ok(top<y/height&&top+h>(y+1)/height)
      }
    }
  }
})
test('a fully screened bird has no crop and a frame-filling bird retains the original ratio',()=>{
  assert.equal(thumbnailLimits(fullFrame,width,height,199,{u:.3,v:.6},1),undefined)
  const mask=new Uint8Array(width*height*4)
  mask[0]=127
  mask[mask.length-4]=127
  assert.deepEqual(thumbnailLimits(mask,width,height,127,{u:.4,v:.8},1.5),[1.5,1.5])
})
