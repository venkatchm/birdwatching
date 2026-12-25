import {examine,type StudyPose} from './behaviour'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Camera } from '@babylonjs/core/Cameras/camera'
import { BirdView } from './birdView'
import { ensureStudy, type Library } from './models'
import type { Species } from '../sim/optics'
import { isNewBird } from '../sim/fauna'
import { study } from '../sim/plumage'
import { clamp } from '../sim/math'
import {studyFood} from '../sim/feeding'
import {Catches} from './catches'
import {retinaPhone} from './resolution'

// The field of the turntable covers the actual footprint of each pose.
// Heights and widths are in metres. Feet are projected into the same space
// as the model so the contact shadow stays under them after rotation.
const studies={
  egret:{
    rest:[.478,.428,.239,.018],feed:[.35,.475,.16,.038],
    glide:[.576,.934,.273,-.006],foot:.021,
  },
  wagtail:{
    rest:[.093,.189,.042,-.028],feed:[.119,.177,.05,-.019],
    glide:[.205,.258,.043,-.016],foot:.003,
  },
  cormorant:{
    rest:[.351,.382,.148,-.004],feed:[.36,.44,.092,.002],
    glide:[.51,.876,.142,.018],foot:.007,
  }
}
const drying=[.374,.855,.128,-.025]
export class Inspector {
  private engine:Engine
  private scene:Scene
  private readonly food:Catches
  private camera:FreeCamera
  private library:Library=new Map()
  private view?:BirdView
  private tilt=.065
  private yaw=-1.23
  private zoom=1
  private dragging=false
  private last=[0,0]
  private dimensions?:typeof studies.egret
  private version=0
  private size:ResizeObserver
  private clock=0
  private previous=0
  playing=false
  private changed=true
  private key:Vector3=new Vector3(-.52,.72,.55).normalize()
  pose:StudyPose='rest'

  constructor(private canvas:HTMLCanvasElement) {
    const engine=this.engine=new Engine(canvas,true,{alpha:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false})
    this.scene=new Scene(engine)
    this.food=new Catches(this.scene,true)
    this.scene.clearColor=new Color4(0,0,0,0)
    this.camera=new FreeCamera('study',new Vector3(-1,.5,.25),this.scene)
    this.camera.mode=Camera.ORTHOGRAPHIC_CAMERA
    this.camera.minZ=.005
    this.camera.maxZ=9
    this.size=new ResizeObserver(()=>this.resize())
    this.size.observe(canvas)
    canvas.addEventListener('pointerdown',e=>{
      this.dragging=true;this.last=[e.clientX,e.clientY]
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove',e=>{
      if(!this.dragging)return
      this.rotate((e.clientX-this.last[0])*.012,(e.clientY-this.last[1])*.007)
      this.last=[e.clientX,e.clientY]
    })
    canvas.addEventListener('lostpointercapture',()=>this.dragging=false)
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(Math.exp(-e.deltaY*.001))},{passive:false})
    canvas.addEventListener('keydown',e=>{
      if(e.key.startsWith('Arrow')){
        e.preventDefault()
        this.rotate(e.key==='ArrowRight'?.21:e.key==='ArrowLeft'?-.21:0,e.key==='ArrowDown'?.15:e.key==='ArrowUp'?-.15:0)
      }
    })
  }
  private resize(){
    if(!this.canvas.clientWidth)return
    const maxScale=retinaPhone()?Math.min(3,Math.sqrt(900000/Math.max(1,this.canvas.clientWidth*this.canvas.clientHeight))):2
    this.engine.setHardwareScalingLevel(1/Math.min(maxScale,window.devicePixelRatio))
    this.engine.resize()
    this.changed=true
  }
  rotate(dx:number,dy:number){this.yaw+=dx;this.tilt=clamp(this.tilt+dy,-1.35,1.35);this.changed=true}
  zoomBy(scale:number){this.zoom=clamp(this.zoom*scale,.72,2.6);this.changed=true}
  reset(){
    this.clock=0
    this.tilt=this.pose==='glide'?.807:this.pose==='dry'?.155:.078
    this.yaw=this.pose==='glide'?-2.54:this.pose==='dry'?-2.886:-1.31
    this.zoom=1
    this.changed=true
  }
  async show(species:Species,female=false,keepView=false){
    const pose=this.pose
    this.hide()
    if(keepView)this.pose=pose
    const version=this.version
    const lib=this.library
    await ensureStudy(this.scene,lib,study(species,female))
    if(version!==this.version)return
    this.view=new BirdView(this.scene,lib,species,'study',1,true,female)
    if(isNewBird(species))this.dimensions=measure(this.view)
    if(!keepView)this.reset()
    this.changed=true
    this.previous=performance.now()
    this.resize()
    this.engine.runRenderLoop(this.draw)
  }
  hide(){
    this.version++
    this.engine.stopRenderLoop()
    this.view?.dispose()
    this.view=undefined
    this.pose='rest'
  }
  private draw=()=>{
    const view=this.view
    if(!view)return
    const at=performance.now()
    if(this.playing)this.clock+=Math.min(.074,(at-this.previous)*.001)
    this.previous=at
    const step=examine(view.species,this.pose,this.clock)
    const s=isNewBird(view.species)?this.dimensions!:studies[view.species]
    let [height,width,y,z]=this.pose==='dry'?drying:s[this.pose]
    // Fit the entire reach once instead of moving the camera with
    // the bill. The feet remain pinned throughout the feeding cycle.
    if(this.pose==='feed'){
      const [h,w,cy,cz]=s.rest
      const top=Math.max(cy+h*.5,y+height*.5),bottom=Math.min(cy-h*.5,y-height*.5)
      const front=Math.max(cz+w*.5,z+width*.5),back=Math.min(cz-w*.5,z-width*.5)
      height=top-bottom
      width=front-back
      y=(top+bottom)*.5
      z=(front+back)*.5
    }else if(this.pose==='glide')height=Math.max(height,.87*width)
    const a=this.engine.getRenderWidth()/this.engine.getRenderHeight()
    const h=Math.max(height,width/a)*.576/this.zoom
    if(this.changed){
      const style=this.canvas.parentElement!.style
      const x=(s.foot-z)*Math.sin(this.yaw)
      const dy=(y-.003)*Math.cos(this.tilt)+(s.foot-z)*Math.cos(this.yaw)*Math.sin(this.tilt)
      style.setProperty('--shadow-x',(50+50*x/(a*h))+'%')
      style.setProperty('--shadow-y',(50+50*dy/h)+'%')
      style.setProperty('--shadow-opacity',String(this.pose==='glide'?0:clamp(.76+this.tilt*1.6)))
      style.setProperty('--shadow-size',(this.pose==='dry'?25:45)*this.zoom+'%')
      this.changed=false
    }
    const cam=this.camera
    cam.orthoTop=h
    cam.orthoBottom=-h
    cam.orthoLeft=-a*h
    cam.orthoRight=a*h
    const target=new Vector3(0,y,z)
    cam.position.set(Math.sin(this.yaw)*Math.cos(this.tilt),Math.sin(this.tilt),Math.cos(this.yaw)*Math.cos(this.tilt)).scaleInPlace(2.84).addInPlace(target)
    cam.setTarget(target)
    view.pose(step.feed,step.fly,step.dry,step.flap,0,0,0,step.nod,step.turn,step.tail)
    const light={eye:cam.position,sun:this.key,mist:0,pass:0}
    view.light(light)
    this.food.begin()
    if(this.pose==='feed'){
      const m=studyFood(view.species)
      if(m){
        view.hold(m,step.progress)
        this.food.add(m,view)
      }
    }
    this.food.light(light)
    this.food.finish()
    this.scene.render()
  }
}


// Read actual artist-authored extents. Different poses can change the
// projected width by a factor of four. Fit the full span on small screens.
function measure(view:BirdView){
  const p=view.mesh.getVerticesData('position')!
  function bounds(key?:string){
    const d=key?view.mesh.getVerticesData(key)!:null
    let low=99,high=-99,back=99,front=-99,wing=0
    for(let i=0;i<p.length;i+=3){
      const x=p[i]+(d?.[i]??0),y=p[i+1]+(d?.[i+1]??0),z=p[i+2]+(d?.[i+2]??0)
      low=Math.min(low,y);high=Math.max(high,y)
      front=Math.max(front,z);back=Math.min(back,z);wing=Math.max(wing,Math.abs(x))
    }
    const length=front-back
    const width=Math.max(length,wing*2)
    return [Math.max(high-low,width*(key==='soar'?.633:.445)),width,(high+low)*.5,(back+front)*.5]
  }
  return {rest:bounds(),feed:bounds('feed'),glide:bounds('soar'),foot:0}
}
