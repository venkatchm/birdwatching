import { Engine } from '@babylonjs/core/Engines/engine'
import '@babylonjs/core/Engines/Extensions/engine.readTexture'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3,Vector4 } from '@babylonjs/core/Maths/math.vector'
import { Plane } from '@babylonjs/core/Maths/math.plane'
import { Scene } from '@babylonjs/core/scene'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture'
import { MirrorTexture } from '@babylonjs/core/Materials/Textures/mirrorTexture'
import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess'
import { Effect } from '@babylonjs/core/Materials/effect'
import { type Mesh } from '@babylonjs/core/Meshes/mesh'
import {isNewBird,extent} from '../sim/fauna'
import {form} from '../sim/plumage'
import { dawn, type Marsh } from '../sim/marsh'
import { distance, RAD, clamp } from '../sim/math'
import { Batch,rgb } from './geometry'
import { Palette } from './materials'
import { library, trimField, type Library } from './models'
import { BirdView } from './birdView'
import { Wakes } from './wakes'
import { Motion } from './motion'
import { thumbnailLimits } from './thumbnail'
import { Fishing } from './fishing'
import { studySite } from './studySite'
import { reedbeds } from './reedbeds'
import { fringe } from './fringe'
import { silt } from './silt'
import { canopy } from './canopy'
import { trail } from './trail'
import { Shadows } from './shadows'
import { skyline } from './skyline'
import { wetlands } from './vegetation'
import { terrain } from './terrain'
import lensSource from './shaders/lens.glsl?raw'
import { PhoneResolution,fieldSettings,type Quality } from './resolution'

export class World {
  readonly engine:Engine
  readonly motion:Motion
  private readonly scene:Scene
  private readonly camera:FreeCamera
  private palette:Palette
  private readonly sun=Vector3.Zero()
  private readonly mirrored=Vector3.Zero()
  private readonly mirror:MirrorTexture
  private readonly id:RenderTargetTexture
  private readonly pool:Mesh
  private readonly lens:PostProcess
  private readonly lib:Promise<Library>
  private models?:Library
  private drawNumber=0
  private readonly birds:BirdView[]=[]
  private readonly wet=Array.from({length:4},()=>new Vector4())
  private readonly foot=Array.from({length:3},()=>new Vector4())
  private readonly fishing:Fishing
  private readonly wakes:Wakes
  private screen?:Mesh
  private support?:Mesh
  private current?:Marsh['birds']
  private phoneResolution?:PhoneResolution
  // Keep the light geometry, shadow and cache budgets in automatic mode.
  private get quality(){return this.mode==='auto'?'light':this.mode}
  private shadows:Shadows
  private plants:ReturnType<typeof wetlands>
  constructor(readonly canvas:HTMLCanvasElement,readonly sim:Marsh,private mode:Quality,readonly phone:boolean){
    this.motion=new Motion(sim)
    const e=this.engine=new Engine(canvas,false,{alpha:false,antialias:false,stencil:false,powerPreference:'high-performance'})
    if(e.webGLVersion<2)throw Error('WebGL 2 is required')
    const scene=this.scene=new Scene(e)
    scene.clearColor=new Color4(.9,.84,.73,1)
    scene.skipPointerMovePicking=true
    scene.skipPointerDownPicking=true
    scene.skipPointerUpPicking=true
    const cam=this.camera=new FreeCamera('Observer',new Vector3(0,2,0),scene)
    cam.minZ=.072;cam.maxZ=1250
    this.lib=library(scene)
    this.mirror=new MirrorTexture('Reflections',256,scene,false)
    this.mirror.mirrorPlane=new Plane(0,-1,0,0)
    this.mirror.wrapU=this.mirror.wrapV=Texture.CLAMP_ADDRESSMODE
    this.shadows=new Shadows(scene)
    scene.customRenderTargets.push(this.mirror)
    this.wakes=new Wakes(scene)
    this.palette=new Palette(scene,this.mirror,this.shadows,this.wakes.texture,phone)
    this.wet.forEach((v,i)=>this.palette.water.setVector4('ring'+i,v))
    this.foot.forEach((v,i)=>this.palette.earth.setVector4('foot'+i,v))
    this.pool=terrain(this.palette)
    this.fishing=new Fishing(this.palette)
    this.plants=wetlands(this.palette)
    skyline(this.palette)
    trail(this.palette)
    canopy(this.palette)
    fringe(this.palette)
    silt(this.palette)
    reedbeds(this.palette)
    this.shadows.connect(this.palette.map('sprays'))
    this.id=new RenderTargetTexture('Shutter visibility',{width:768,height:512},scene,{doNotChangeAspectRatio:true})
    this.id.clearColor=new Color4(0,0,0,1)
    for(const [tex,pass] of [[this.mirror,1],[this.id,2]] as const){
      tex.onBeforeRenderObservable.add(()=>this.light(pass))
      tex.onAfterRenderObservable.add(()=>this.light(0))
    }
    Effect.ShadersStore.marshLensFragmentShader=lensSource
    this.lens=new PostProcess('Lens','marshLens',['texel','power'],[],1,cam,Texture.BILINEAR_SAMPLINGMODE,e)
    this.lens.onApply=effect=>{
      effect.setFloat('power',this.motion.power)
      effect.setFloat2('texel',1/e.getRenderWidth(true),1/e.getRenderHeight(true))
    }
    this.resize()
    new ResizeObserver(()=>this.resize()).observe(canvas)
  }
  async ready(){
    this.models=await this.lib
    this.update()
    // A rejected custom shader otherwise leaves scene.whenReadyAsync()
    // pending forever. Surface the existing retry screen instead.
    await new Promise<void>((resolve,reject)=>{
      const fail=this.engine.onEffectErrorObservable.addOnce(({errors})=>reject(new Error(errors)))
      this.scene.whenReadyAsync().then(()=>{
        this.engine.onEffectErrorObservable.remove(fail)
        resolve()
      },reject)
    })
    this.draw()
  }
  modelStats(){
    return this.birds.map(({mesh,species})=>({
      id:mesh.name,species,enabled:mesh.isEnabled(),indices:mesh.getTotalIndices(),
      drawn:mesh.subMeshes.reduce((sum,s)=>sum+s.indexCount,0)
    }))
  }
  get aspect(){return this.engine.getRenderWidth(true)/this.engine.getRenderHeight(true)}
  get resolution(){return [this.engine.getRenderWidth(true),this.engine.getRenderHeight(true)]}
  get recentFPS(){return this.phoneResolution?.fps}
  sampleFrame(dt:number){
    if(this.phoneResolution?.sample(dt))this.resize()
  }
  resize(mode=this.mode){
    const {canvas}=this
    if(this.phone&&(!this.phoneResolution||mode!==this.mode)){
      this.phoneResolution=new PhoneResolution(devicePixelRatio,mode==='auto')
    }
    this.mode=mode
    const s=fieldSettings(mode,this.phone,this.phoneResolution?.scale??1)
    const density=Math.min(devicePixelRatio,s.scale,Math.sqrt(s.pixels/Math.max(1,canvas.clientWidth*canvas.clientHeight)))
    this.engine.setHardwareScalingLevel(1/density)
    this.engine.resize(true)
    const [w,h]=this.resolution
    this.mirror.resize({width:Math.round(w*s.mirror),height:Math.round(h*s.mirror)})
    this.lens.samples=s.samples
    this.shadows.quality(this.quality)
  }
  private light(pass:number){
    const m=this.sim
    const l={pass,sun:this.sun,eye:pass===1?this.mirrored:this.camera.position,mist:m.weather==='haze'?.31:m.weather==='mist'?.94:.015}
    this.palette.light(l,this.motion.time,this.motion.power,m.focus)
    this.fishing.food.light(l,this.motion.power,m.focus)
    for(const b of this.birds)if(b.mesh.isEnabled())b.light(l)
  }
  private placeBirds(){
    const {sim,scene}=this
    if(!this.models || this.current===sim.birds)return
    this.current=sim.birds
    for(const v of this.birds)v.dispose()
    this.birds.length=0
    this.screen?.dispose()
    this.screen=undefined
    this.support?.dispose()
    this.support=studySite(this.palette,sim.birds[0])
    if(sim.solids.length){
      const batch=new Batch()
      for(const {min,max} of sim.solids)batch.box([(max.x+min.x)/2,(max.y+min.y)/2,(max.z+min.z)/2],
        [max.x-min.x,max.y-min.y,max.z-min.z],rgb(0x655445))
      this.screen=batch.mesh(scene,'Test screen',this.palette.plain)
    }
    sim.birds.forEach((b,i)=>this.birds.push(new BirdView(scene,this.models!,b.species,b.id,i+1,false,b.female)))
    this.mirror.renderList=scene.meshes.filter(mesh=>mesh!==this.pool)
    this.id.renderList=scene.meshes.slice()
  }
  private update(alpha=1){
    const {sim:m,camera:cam}=this
    this.placeBirds()
    const {eye, power, time, birds}=this.motion.sample(alpha)
    this.plants(eye.z,this.quality,power)
    const lens=m.lens(this.aspect)
    cam.position.copyFromFloats(eye.x,eye.y,eye.z)
    cam.rotation.set(-eye.pitch,eye.yaw,0)
    cam.fov=power===lens.power?lens.fov:2*Math.atan(Math.tan(lens.fov/2)*lens.power/power)
    this.mirrored.set(eye.x,-eye.y,eye.z)
    const minutes=clamp((m.seconds-dawn)/60,-15,75)
    const az=(114.6+minutes*.06)*RAD,el=(2.4+minutes*.222)*RAD
    this.sun.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
    this.shadows.update(cam.position,time,this.sun)
    const {wet,foot}=this
    let ring=0,contacts=0
    this.wakes.begin(eye.x,eye.z)
    this.fishing.begin()
    for(const v of foot)v.set(0,0,0,0)
    const lag=Math.max(0,m.tick/30-time)
    const sx=Math.sin(eye.yaw),cz=Math.cos(eye.yaw)
    const aperture=Math.tan(cam.fov*.5)*this.aspect
    for(let i=0;i<this.birds.length;i++){
      const b=m.birds[i],p=birds[i],range=distance(eye,p)
      const dx=p.x-eye.x,dz=p.z-eye.z
      const z=dx*sx+dz*cz,off=Math.abs(dx*cz-dz*sx)
      const extra=isNewBird(b.species)||b.habitat==='flats'
      const onScreen=range<145 && (!extra||(z>-.8&&off<z*aperture+2.4))
      const length=isNewBird(b.species)?extent(form(b.species,b.female)):.56
      const close=extra?length*power/range>(this.quality==='light'?.148:.078)
        :range/power<(this.quality==='light'?11:24)
      this.birds[i].update(b,p,time,onScreen,close,lag)
      if(b.impact&&range<40){
        this.wakes.add(b,p)
        if(b.impact.age<.51)this.fishing.disturb(b.impact,b.phase)
      }
      if(!onScreen)continue
      if(b.meal)this.fishing.strike(b,this.birds[i],this.wakes)
      if(extra&&range<46){
        if(!b.impact)this.wakes.add(b,p)
      }
      else if(b.y<.02 && range<45 && !b.submerged && b.species!=='wagtail'){
        if(b.species==='cormorant'){
          wet[ring++]?.set(p.x,p.z,p.yaw,b.state==='dive'?-.95:-.69)
        }else{
          wet[ring++]?.set(p.x,p.z,b.phase,b.state==='walk'?.72:.29)
        }
      }
      if((b.species==='wagtail'||b.species==='myna'&&p.y<.55)&&b.state!=='fly'&&range<32){
        foot[contacts++]?.set(p.x,p.z,p.yaw,b.species==='myna'?1.43:1)
      }
      this.birds[i].mat.setFloat('power',power).setFloat('focus',m.focus)
    }
    if(this.models)trimField(this.models,++this.drawNumber,this.quality==='light'?5:this.quality==='balanced'?9:14)
    this.wakes.finish()
    this.fishing.finish()
    for(;ring<wet.length;ring++)wet[ring].set(0,0,0,0)
    this.light(0)
  }
  draw(alpha=1){
    this.update(alpha)
    this.scene.render()
  }
  private async mask(){
    this.id.render(false)
    const pixels=await this.id.readPixels()
    if(!pixels)throw Error('Visibility read failed')
    const tokens=new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength)
    const counts=new Uint32Array(this.birds.length+1)
    const heads=new Uint32Array(counts.length)
    for(let i=0;i<tokens.length;i+=4){
      const token=tokens[i]
      if(!token||tokens[i+2]!==0)continue
      counts[token]++
      if(tokens[i+1]===255)heads[token]++
    }
    return {counts,heads,tokens}
  }
  async capture(){
    this.draw()
    const buffer=document.createElement('canvas')
    const [w,h]=this.resolution
    const scale=Math.min(1,(this.phone?2160:1450)/Math.max(w,h))
    buffer.width=Math.round(w*scale);buffer.height=Math.round(h*scale)
    buffer.getContext('2d')!.drawImage(this.canvas,0,0,buffer.width,buffer.height)
    const {counts,heads,tokens}=await this.mask()
    const group=counts.filter(n=>n>=5).length>1
    const visible:string[]=[]
    const list=this.id.renderList
    // Test in photographic priority order. A few pixels of tail can peek
    // past a post even with the whole body hidden. Compare to exactly the
    // same animated pose rendered in isolation. Stop at the first clear
    // subject, recording the successful ID for deterministic replay.
    try{
      for(const candidate of this.sim.frame(this.aspect)){
        const i=this.sim.birds.findIndex(b=>b.id===candidate.id),token=i+1
        if(counts[token]<5)continue
        this.id.renderList=[this.birds[i].mesh]
        const solo=await this.mask()
        if(!solo.counts[token]||counts[token]<.54*solo.counts[token])continue
        if(solo.heads[token]>=12&&heads[token]<.27*solo.heads[token])continue
        visible.push(candidate.id)
        break
      }
    }finally{
      this.id.renderList=list
    }
    const target=this.sim.act({type:'photo',aspect:this.aspect,visible})
    const {width,height}=this.id.getSize()
    const thumbnail=target?thumbnailLimits(tokens,width,height,this.sim.birds.findIndex(b=>b.id===target.id)+1,
      target,buffer.width/buffer.height):undefined
    return {buffer,target,visible,counts,group,thumbnail}
  }
}
