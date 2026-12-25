import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture'
import type { Scene } from '@babylonjs/core/scene'
import vertexSource from './shaders/surface.vert.glsl?raw'

/** A local orthographic shadow map follows the walk, snapped to half-metres.
 * One packed depth sample for static set dressing, no per-light render rig. */
export class Shadows {
  readonly depth:RenderTargetTexture
  readonly origin=new Vector3()
  private caster:ShaderMaterial
  private foliage:ShaderMaterial
  private frame=0

  constructor(private scene:Scene) {
    const map=this.depth=new RenderTargetTexture('Morning shadows',{width:1536,height:768},scene,
      {samplingMode:Texture.NEAREST_SAMPLINGMODE,doNotChangeAspectRatio:true})
    map.wrapU=map.wrapV=Texture.CLAMP_ADDRESSMODE
    map.clearColor=new Color4(1,1,1,1)
    map.refreshRate=4
    scene.customRenderTargets.push(map)
    this.caster=new ShaderMaterial('Depth',scene,{vertexSource,fragmentSource:`
      precision highp float;
      void main(){
        float d=gl_FragCoord.z*255.;
        gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
      }`},{
      attributes:['position','color','normal','uv'],uniforms:['world','shadowOrigin','time','sun'],
      defines:['SHADOW_PASS','FOLIAGE'],useClipPlane:false
    })
    this.caster.backFaceCulling=false
    this.foliage=new ShaderMaterial('Leaf depth',scene,{vertexSource,fragmentSource:`
      precision highp float;
      varying vec2 st;
      uniform sampler2D leaves;
      void main(){
        if(texture2D(leaves,st).a<.323)discard;
        float d=gl_FragCoord.z*255.;
        gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
      }`},{
      attributes:['position','color','normal','uv'],uniforms:['world','shadowOrigin','time','sun'],
      samplers:['leaves'],defines:['SHADOW_PASS','SPRIG'],useClipPlane:false
    })
    this.foliage.backFaceCulling=false
  }
  connect(sprays:BaseTexture){
    const casters=this.scene.meshes.filter(m=>/^(rush|gold|grass|straw|Trail|Park branches|Arch leaves|Fan leaf|Fan stem|Flooded|Branches|Coconut|Fronds|raft|Forked limbs|Fresh leaves)/.test(m.name))
    const leaves=this.scene.meshes.filter(m=>m.name.startsWith('Arch sprays'))
    this.foliage.setTexture('leaves',sprays)
    this.depth.renderList=[...casters,...leaves]
    this.depth.setMaterialForRendering(leaves,this.foliage)
    this.depth.setMaterialForRendering(casters,this.caster)
  }
  quality(level:string){
    const n=level==='light'?512:level==='balanced'?1024:1536
    if(this.depth.getRenderWidth()!==n)this.depth.resize({width:n,height:n/2})
    this.depth.refreshRate=level==='high'?4:8
  }
  update(eye:Vector3,time:number,sun:Vector3){
    const x=Math.round(eye.x*2)*.5,z=Math.round(eye.z*2)*.5
    if(this.origin.x!==x||this.origin.z!==z){
      this.origin.set(x,0,z)
      this.depth.resetRefreshCounter()
    }
    this.caster.setVector3('shadowOrigin',this.origin).setFloat('time',time).setVector3('sun',sun)
    this.foliage.setVector3('shadowOrigin',this.origin).setFloat('time',time).setVector3('sun',sun)
    this.frame++
  }
}
