import assert from 'node:assert/strict'
import {test} from 'node:test'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine'
import {Scene} from '@babylonjs/core/scene'
import {Marsh} from '../src/sim/marsh'
import {terrain} from '../src/render/terrain'
import type {Palette} from '../src/render/materials'

// Sample the authored dry feet positions against actual triangles. This
// uses no procedural height queries or image-based measurements.
function heightMap(scene:Scene) {
  const cells=new Map<number,number[][]>()
  const key=(x:number,z:number)=>Math.floor(z)*512+Math.floor(x)
  for(const m of scene.meshes.filter(m=>m.name==='Alluvium')){
    const p=m.getVerticesData('position')!,ix=m.getIndices()!
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
      if(p[a]>-31||p[a]<-80)continue
      const x0=Math.floor(Math.min(p[a],p[b],p[c])),x1=Math.max(p[a],p[b],p[c])
      const z0=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])),z1=Math.max(p[a+2],p[b+2],p[c+2])
      const face=[p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2]]
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const k=key(x,z)
        if(!cells.has(k))cells.set(k,[])
        cells.get(k)!.push(face)
      }
    }
  }
  return (x:number,z:number)=>{
    for(const [ax,ay,az,bx,by,bz,cx,cy,cz] of cells.get(key(x,z))??[]){
      const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
      const s=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det
      const t=((z-az)*(bx-ax)-(x-ax)*(bz-az))/det
      if(s>=-1e-7&&t>=-1e-7&&s+t<=1.0000001)return ay+(by-ay)*s+(cy-ay)*t
    }
    throw Error('Missing terrain below '+[x,z])
  }
}

test('visible mud around the waders fits the feet of the walking birds within 2 mm',t=>{
  const engine=new NullEngine(),scene=new Scene(engine)
  try {
    terrain({scene} as Palette)
    const sample=heightMap(scene)
    const errors=new Map<string,number>()
    for(const seed of [2481,227,11,9894]){
      const m=new Marsh(seed)
      for(let i=0;i<320;i++){
        m.advance(10)
        for(const b of m.birds){
          if((b.habitat!=='flats'&&b.habitat!=='cover')||b.state==='fly')continue
          const top=sample(b.x,b.z)
          if(Math.max(top,b.y)<0)continue
          const error=Math.abs(top-b.y)
          errors.set(b.id,Math.max(error,errors.get(b.id)??0))
        }
      }
    }
    const worst=[...errors.entries()].sort((a,b)=>b[1]-a[1])
    assert.ok(errors.has('commonSand-0')&&errors.has('pondHeron-0')&&errors.has('woodSand-5'))
    t.diagnostic(worst.slice(0,12).map(([id,d])=>id+' '+(1000*d).toFixed(2)+' mm').join(', '))
    assert.ok(worst[0][1]<=.002,worst[0][0]+' missed by '+(1000*worst[0][1]).toFixed(3)+' mm')
  }finally{engine.dispose()}
})
test('every internal alluvium edge has a facing neighbour across all strips and patches',()=>{
  const engine=new NullEngine(),scene=new Scene(engine)
  try{
    terrain({scene} as Palette)
    const corners=new Map<string,number>(),edges=new Map<number,number>()
    const scale=1e6
    let count=0
    for(const m of scene.meshes.filter(m=>m.name==='Alluvium')){
      const p=m.getVerticesData('position')!,ix=m.getIndices()!
      const refs=new Map<number,number>()
      function ref(i:number){
        if(refs.has(i))return refs.get(i)!
        const key=[p[i],p[i+1],p[i+2]].join(',')
        const number=corners.get(key)??corners.size+1
        corners.set(key,number)
        refs.set(i,number)
        return number
      }
      for(let i=0;i<ix.length;i+=3){
        const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
        const area=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[c+2]-p[a+2])*(p[b]-p[a])
        assert.ok(area>0)
        for(const [u,v] of [[a,b],[b,c],[c,a]]){
          if(p[u]<-98||p[u]>98||Math.abs(p[u+2])>149||p[v]<-98||p[v]>98||Math.abs(p[v+2])>149)continue
          const x=ref(u),z=ref(v)
          const key=Math.min(x,z)*scale+Math.max(x,z)
          const old=edges.get(key)??0
          assert.ok(old===0||old===(x<z?-1:1),'Repeated edge or inconsistent winding at '+[p[u],p[u+2]])
          edges.set(key,old===0?(x<z?1:-1):2)
          count++
        }
      }
    }
    assert.ok(corners.size<scale&&count>200000)
    assert.equal(edges.size*2,count,'Open edge on the bank')
  }finally{engine.dispose()}
})
