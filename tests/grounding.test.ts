import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Scene } from '@babylonjs/core/scene'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { Marsh } from '../src/sim/marsh'
import { spit,trailOffset } from '../src/sim/land'
import { terrain } from '../src/render/terrain'
import { skyline } from '../src/render/skyline'
import type { Palette } from '../src/render/materials'

// Compare against generated triangle vertices, independently of ground().
// A passerine's foot is only a few millimetres thick. Even standing on an
// analytically dry point it can float over, or disappear inside, a coarse mesh.
test('the wagtail’s real feeding run meets the rendered mud within 1.5 mm',t=>{
  const engine=new NullEngine()
  const scene=new Scene(engine)
  try {
    terrain({scene} as Palette)
    const faces:number[][]=[]
    for(const mesh of scene.meshes){
      if(mesh.name!=='Alluvium')continue
      const p=mesh.getVerticesData('position')!,ix=mesh.getIndices()!
      for(let i=0;i<ix.length;i+=3){
        const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
        if(Math.abs(p[a]-spit.x)>1.2||Math.abs(p[a+2]-spit.z)>2.36)continue
        faces.push([p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2]])
      }
    }
    function height(x:number,z:number){
      for(const [ax,ay,az,bx,by,bz,cx,cy,cz] of faces){
        const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
        const s=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det
        const t=((z-az)*(bx-ax)-(x-ax)*(bz-az))/det
        if(s>=-1e-7 && t>=-1e-7 && s+t<=1.0000001)return ay+(by-ay)*s+(cy-ay)*t
      }
      throw Error('Terrain hole below '+[x,z])
    }
    let error=0
    for(const seed of [2481,7,111,9981]){
      const m=new Marsh(seed)
      const bird=m.birds.find(b=>b.id==='mudflat')!
      for(let i=0;i<450;i++){
        m.advance(20)
        error=Math.max(error,Math.abs(bird.y-height(bird.x,bird.z)))
      }
    }
    t.diagnostic('Maximum elevation mismatch was '+(error*1000).toFixed(3)+' mm')
    assert.ok(error<=.0015,'Maximum elevation mismatch was '+(error*1000).toFixed(2)+' mm')
  }finally{engine.dispose()}
})

test('the mudflat has consistent winding and no open internal edges',()=>{
  const engine=new NullEngine(),scene=new Scene(engine)
  try{
    terrain({scene} as Palette)
    const edges=new Map<string,number>()
    for(const mesh of scene.meshes.filter(m=>m.name==='Alluvium')){
      const p=mesh.getVerticesData('position')!,ix=mesh.getIndices()!
      for(let i=0;i<ix.length;i+=3){
        const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
        if(Math.abs(p[a]-spit.x)>6||Math.abs(p[a+2]-spit.z)>6)continue
        const up=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[c+2]-p[a+2])*(p[b]-p[a])
        assert.ok(up>0)
        for(const [v,w] of [[a,b],[b,c],[c,a]]){
          if(Math.abs((p[v]+p[w])/2-spit.x)>4.6||Math.abs((p[v+2]+p[w+2])/2-spit.z)>4.6)continue
          const key=[p.slice(v,v+3).toString(),p.slice(w,w+3).toString()].sort().join('/')
          edges.set(key,(edges.get(key)??0)+1)
        }
      }
    }
    assert.ok(edges.size>100)
    for(const [key,n] of edges)assert.equal(n,2,'Open or overlapping edge at '+key)
  }finally{engine.dispose()}
})

test('palm trunks clear the entire walk at foot and eye height',()=>{
  const engine=new NullEngine(),scene=new Scene(engine)
  try {
    skyline({scene} as Palette)
    const palms=scene.meshes.find(m=>m.name==='Coconut trunks') as Mesh
    const p=palms.getVerticesData('position')!
    const hits=new Set<string>()
    const all=palms.thinInstanceGetWorldMatrices()
    assert.ok(all.length>=10)
    for(const tree of all){
      const a=tree.m
      for(let i=0;i<p.length;i+=3){
        const x=a[12]+a[0]*p[i]+a[8]*p[i+2]
        const z=a[14]+a[2]*p[i]+a[10]*p[i+2]
        if(a[13]+a[5]*p[i+1]>2.45)continue
        if(Math.abs(trailOffset(x,z))<1.58)hits.add(a[12]+', '+a[14])
      }
    }
    assert.deepEqual(Array.from(hits),[])
  }finally{engine.dispose()}
})
