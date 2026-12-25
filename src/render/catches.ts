import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import {clamp,mix,smooth} from '../sim/math'
import type {Food,Meal} from '../sim/feeding'
import {Batch} from './geometry'
import type {BirdView,Lighting} from './birdView'
import {shapes} from './morsels'
import common from './shaders/common.glsl?raw'
import vertexSource from './shaders/food.vert.glsl?raw'
import fragment from './shaders/food.glsl?raw'

const kinds:Food[]=['fish','frog','snake','worm','shrimp','beetle','shoot','larva']
type Pool={mesh:Mesh,matrices:Float32Array,motion:Float32Array,n:number}

// All birds eating the same kind of food share geometry, material and one
// instanced draw. The per-instance transform follows the actual grip. The
// last four floats animate the food and clip the swallowed part at the gape.
export class Catches {
  private readonly pools=new Map<Food,Pool>()
  private readonly shader:ShaderMaterial
  constructor(scene:Scene,readonly studio=false){
    const mat=this.shader=new ShaderMaterial('Food',scene,{vertexSource,fragmentSource:common+'\n'+fragment},{
      attributes:['position','normal','color','uv','handling'],
      uniforms:['viewProjection','eye','sun','mist','pass','power','focus','studio']
    })
    mat.backFaceCulling=false
    mat.setFloat('studio',+studio)
    for(const [i,kind] of kinds.entries()){
      const b=new Batch()
      shapes[kind](b)
      for(let k=0;k<b.uv.length;k+=2)b.uv[k]=i+1
      const mesh=b.mesh(scene,'Meal · '+kind,mat)
      mesh.alwaysSelectAsActiveMesh=true
      mesh.setEnabled(false)
      const n=studio?1:64
      const matrices=new Float32Array(16*n),motion=new Float32Array(4*n)
      mesh.thinInstanceSetBuffer('matrix',matrices,16,false)
      mesh.thinInstanceSetBuffer('handling',motion,4,false)
      this.pools.set(kind,{mesh,matrices,motion,n:0})
    }
  }
  light(l:Lighting,power=1,focus=10){
    this.shader.setVector3('eye',l.eye).setVector3('sun',l.sun).setFloat('mist',l.mist)
      .setFloat('pass',l.pass).setFloat('power',power).setFloat('focus',focus)
  }
  begin(){for(const p of this.pools.values())p.n=0}
  add(m:Meal,v:BirdView){
    const {kind,phase,length}=m
    const {axis,progress:t,target,grip}=v.bill
    if(t>=m.end)return
    const age=(t-m.contact)*m.seconds
    if(age<0&&(m.wet||this.studio))return
    const pool=this.pools.get(kind)!
    if(pool.n*16>=pool.matrices.length){
      // No individual silently loses its meal if the population grows.
      const a=pool.matrices,b=pool.motion
      pool.matrices=new Float32Array(a.length*2)
      pool.motion=new Float32Array(b.length*2)
      pool.matrices.set(a);pool.motion.set(b)
      pool.mesh.thinInstanceSetBuffer('matrix',pool.matrices,16,false)
      pool.mesh.thinInstanceSetBuffer('handling',pool.motion,4,false)
    }
    const a=pool.matrices,motion=pool.motion,i=pool.n++*16,j=i/4
    const u=phase+age
    const lifted=smooth(m.lift,m.raised-.014,t)
    const align=smooth(m.eat-.073,m.eat+.048,t)
    const sag=kind==='fish'?1.09:kind==='worm'||kind==='snake'?1.26:kind==='frog'?.852:kind==='shoot'?.61:.813
    const angle=lifted*(sag+.104*Math.sin(u*17.8)+.063*Math.sin(u*8.83))
    const pitch=mix(angle,-Math.asin(clamp(axis.y,-1,1)),align)
    const twist=(1-align)*(m.plunge?1.16+.094*Math.sin(u*4.19):.53*Math.sin(phase*25)+lifted*.27*Math.sin(u*8.9))
    const yaw=age<0?v.mesh.rotation.y+Math.PI+twist:Math.atan2(-axis.x,-axis.z)+twist
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
    const roll=(1-align)*lifted*(.23*Math.cos(u*16.51)+.114*Math.sin(u*7.282))
    const cr=Math.cos(roll),sr=Math.sin(roll)
    const emerge=this.studio||m.wet?1:smooth(0,Math.max(.025,m.start*.89),t)
    const s=length
    a[i]=s*(cy*cr-sy*sp*sr);a[i+1]=s*cp*sr;a[i+2]=s*(-sy*cr-cy*sp*sr)
    a[i+4]=s*(-cy*sr-sy*sp*cr);a[i+5]=s*cp*cr;a[i+6]=s*(sy*sr-cy*sp*cr)
    a[i+8]=s*sy*cp;a[i+9]=s*sp;a[i+10]=s*cy*cp
    const p=age<0?target:grip
    const travel=age<0?Math.min(1,-age/.29)**2*length*.63:0
    a[i+12]=p.x-sy*travel
    a[i+13]=p.y-(1-emerge)*m.depth*1.35
    a[i+14]=p.z-cy*travel
    a[i+15]=1
    motion[j]=u
    motion[j+1]=1-align
    motion[j+2]=age<0?2:Math.max(v.crop,1-2*align)
    motion[j+3]=lifted
  }
  finish(){
    for(const p of this.pools.values()){
      p.mesh.setEnabled(p.n>0)
      if(!p.n)continue
      p.mesh.thinInstanceCount=p.n
      p.mesh.thinInstanceBufferUpdated('matrix')
      p.mesh.thinInstanceBufferUpdated('handling')
    }
  }
}
