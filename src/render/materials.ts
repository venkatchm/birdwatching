import type { Scene } from '@babylonjs/core/scene'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Constants } from '@babylonjs/core/Engines/constants'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture'
import type { Shadows } from './shadows'
import type { Lighting } from './birdView'
import common from './shaders/common.glsl?raw'
import vertexSource from './shaders/surface.vert.glsl?raw'
import landSource from './shaders/terrain.glsl?raw'
import waterSource from './shaders/water.glsl?raw'
import skySource from './shaders/sky.glsl?raw'
import objects from './shaders/object.glsl?raw'
import cables from './shaders/cables.glsl?raw'

export class Palette {
  private readonly shaders:ShaderMaterial[]=[]
  private readonly cache=new Map<string,Texture>()
  readonly sky:ShaderMaterial
  readonly earth:ShaderMaterial
  readonly water:ShaderMaterial
  readonly green:ShaderMaterial
  readonly city:ShaderMaterial
  readonly cables?:ShaderMaterial
  readonly wood:ShaderMaterial
  readonly plain:ShaderMaterial
  readonly wire:ShaderMaterial
  readonly iron:ShaderMaterial
  readonly dew:ShaderMaterial
  readonly leaf:ShaderMaterial
  readonly sprite:ShaderMaterial
  readonly sprig:ShaderMaterial
  constructor(readonly scene:Scene,mirror:BaseTexture,private shadows:Shadows,wakes:BaseTexture,phone:boolean){
    const surface=(name:string,source:string,maps:Record<string,BaseTexture>={})=>{
      const m=new ShaderMaterial(name,scene,{vertexSource,fragmentSource:common+'\n'+source},{
        attributes:['position','normal','color','uv'],
        uniforms:['world','viewProjection','time','pass','sun','shadowOrigin','eye','mist','power','focus','ring0','ring1','ring2','ring3','foot0','foot1','foot2'],
        defines:[name],samplers:[...Object.keys(maps),'shadowMap'],useClipPlane:false,needAlphaBlending:name==='CABLES'
      })
      for(const [k,t] of Object.entries(maps))m.setTexture(k,t)
      m.setTexture('shadowMap',shadows.depth)
      m.backFaceCulling=false
      this.shaders.push(m)
      return m
    }
    this.sky=surface('SKY',skySource,{clouds:this.map('clouds')})
    this.earth=surface('LAND',landSource,{wakes,shadeLeaves:this.map('canopy'),soil:this.map('mud'),soilN:this.map('mud-normal'),track:this.map('trail'),trackN:this.map('trail-normal')})
    this.water=surface('POOL',waterSource,{wakes,mirrorMap:mirror,ripple:this.map('ripple')})
    this.wood=surface('WOOD',objects,{bark:this.map('bark'),timber:this.map('timber')})
    this.city=surface('CITY',objects)
    if(phone){
      this.cables=surface('CABLES',cables)
      this.cables.alphaMode=Constants.ALPHA_MULTIPLY
    }
    this.green=surface('FOLIAGE',objects)
    this.leaf=surface('LEAF',objects)
    this.plain=surface('STONE',objects)
    this.wire=surface('WIRE',objects)
    this.iron=surface('IRON',objects)
    this.dew=surface('DEW',objects)
    this.sprite=surface('SPRITE',objects,{leaves:this.map('canopy')})
    this.sprig=surface('SPRIG',objects,{leaves:this.map('sprays')})
  }
  map(name:string){
    const cached=this.cache.get(name)
    if(cached)return cached
    const t=new Texture(import.meta.env.BASE_URL+'assets/maps/'+name+'.webp',this.scene,false,false,Texture.TRILINEAR_SAMPLINGMODE)
    t.anisotropicFilteringLevel=name==='ripple'?2:4
    if(name==='clouds')t.wrapV=Texture.CLAMP_ADDRESSMODE
    this.cache.set(name,t)
    return t
  }
  light(l:Lighting,t:number,power:number,focus:number){
    for(const m of this.shaders)m.setVector3('shadowOrigin',this.shadows.origin).setVector3('eye',l.eye).setVector3('sun',l.sun).setFloat('pass',l.pass)
      .setFloat('time',t).setFloat('mist',l.mist).setFloat('power',power).setFloat('focus',focus)
  }
}
