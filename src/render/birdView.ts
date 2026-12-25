import {Bill,aim,attend} from './bill'
import {billLine,reach,type Meal} from '../sim/feeding'
import {glance} from './behaviour'
import { Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { BoundingInfo } from '@babylonjs/core/Culling/boundingInfo'
import type { Scene } from '@babylonjs/core/scene'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { type Bird } from '../sim/birds'
import { fauna,isNewBird,pivot } from '../sim/fauna'
import {form,study} from '../sim/plumage'
import { smooth } from '../sim/math'
import type { Species } from '../sim/optics'
import { model, type Library, type Pair } from './models'
import vertexSource from './shaders/bird.vert.glsl?raw'
import fragmentSource from './shaders/bird.frag.glsl?raw'

const joints={
  wagtail:[.0726,.0266,.034,-.035,.056,.019,.013],
  egret:[.457,.087,.241,-.092,.281,.062,.071],
  cormorant:[.289,.094,.09,-.077,.171,.043,.024]
}
export interface Lighting {eye:Vector3,sun:Vector3,mist:number,pass:number}
export class BirdView {
  readonly mesh:Mesh
  readonly mat:ShaderMaterial
  private readonly geos:Pair
  private readonly j:number[]
  readonly bill:Bill
  crop=1
  private readonly shape=new Vector4()
  private readonly gait=new Vector4()
  private readonly neck=new Vector4()
  private readonly rump=new Vector4()
  constructor(scene:Scene,lib:Library,readonly species:Species,id:string,token:number,guide=false,female=false) {
    this.geos=lib.get(study(species,female))!
    this.j=isNewBird(species)?pivot(form(species,female)):joints[species]
    this.bill=new Bill(billLine(species,female),this.j)
    this.mesh=model(scene,id,this.geos.high)
    this.flightBounds()
    const mat=this.mat=new ShaderMaterial(id,scene,{vertexSource,fragmentSource},{
      attributes:['position','normal','pigment','motion','feed','reachN','soar','soarN'],
      uniforms:['world','worldViewProjection','pose','walk','jaw','gulp','fold','neck','rump','shoulder','eye','sun','mist','pass','studio','token','form','power','focus']
    })
    mat.setVector4('jaw',this.bill.jaw).setFloat('gulp',0).setFloat('fold',0)
    mat.setFloat('power',1).setFloat('focus',10)
    mat.setFloat('form',species==='egret'?0:species==='cormorant'?1:species==='wagtail'?2:species==='harrier'?4:3)
    mat.setFloat('token',token).setFloat('studio',guide?1:0)
    mat.setVector4('shoulder',new Vector4(0,this.j[4],this.j[5],0))
    mat.setVector4('pose',this.shape).setVector4('walk',this.gait)
      .setVector4('neck',this.neck).setVector4('rump',this.rump)
    mat.backFaceCulling=false
    this.mesh.material=mat
  }
  private flightBounds(){
    // GLB bounds only cover the resting bird. Include the complete upstroke,
    // downstroke and bill reach so the camera can still cull off-screen birds.
    const r=isNewBird(this.species)?fauna[this.species].span*.00064:this.species==='wagtail'?.175:.56
    this.mesh.setBoundingInfo(new BoundingInfo(
      new Vector3(-r,-r,-r),new Vector3(r,1.6*r,r),this.mesh.getWorldMatrix()))
  }
  light(l:Lighting){
    this.mat.setVector3('eye',l.eye).setVector3('sun',l.sun).setFloat('mist',l.mist).setFloat('pass',l.pass)
  }
  pose(feed:number,fly:number,dry:number,flap:number,step:number,stride:number,bob:number,tilt:number,turn:number,tail:number){
    this.bill.release()
    this.mat.setFloat('gulp',0)
    this.shape.set(feed,fly,dry,flap)
    this.gait.set(step,stride,bob,tilt)
    this.neck.set(0,this.j[0],this.j[1],turn)
    this.rump.set(0,this.j[2],this.j[3],tail)
  }
  hold(m:Meal,t:number){
    const f=this.shape.x
    this.gait.z*=1-f
    this.gait.w=aim(m,t,this.gait.w)
    this.neck.w*=1-.85*attend(m,t)
    this.crop=this.bill.place(m,t,f,this.gait.w,this.neck.w,this.gait.z,this.mesh.position.y,this.mesh.computeWorldMatrix(true),this.shape.y)
    this.mat.setFloat('gulp',this.bill.gulp)
  }
  update(b:Bird,p:Pick<Bird,'x'|'y'|'z'|'stride'|'yaw'>,time:number,visible:boolean,close:boolean,lag=0){
    this.mesh.setEnabled(visible && !b.submerged)
    // An offscreen bird should not pin an old detailed mesh forever.
    close=close&&this.mesh.isEnabled()
    if(close&&this.geos.load)void this.geos.load()
    const geo=close?this.geos.high:this.geos.low
    if(this.mesh.geometry!==geo){
      // Index ranges authored for a lower LOD are still in bounds on a
      // higher LOD. Force Babylon to create a full-range submesh both ways.
      this.mesh.releaseSubMeshes()
      geo.applyToMesh(this.mesh)
      this.flightBounds()
    }
    if(!this.mesh.isEnabled())return
    const w=b.species==='wagtail',e=b.species==='egret'
    const eating=b.meal
    const progress=eating?b.portion(lag):0
    const feeding=eating?reach(eating,progress):b.feeding
    const t=time+b.phase
    if(isNewBird(b.species)){
      const id=b.species,f=form(id,b.female)
      const sky=b.state==='fly'
      const floating=!!f.waterline&&!b.staged&&!sky
      const walk=b.state==='walk'
      const perch=f.build==='perching'
      const trip=b.plunge?.attitude(lag)
      if(id==='kingfisher')this.mat.setFloat('fold',trip?.fold??0)
      const fly=trip?.flight??(sky?smooth(0,perch?.154:.462,b.age)*(1-smooth(b.duration-(perch?.221:.642),b.duration,b.age)):0)
      const flap=(t*f.hz*6.28318+.61*Math.sin(t*3.91))
      const pump=walk?.093*Math.sin(p.stride):.042*Math.sin(t*2.6)
      const bob=f.build==='rail'?.147*Math.sin(p.stride):f.build==='shore'?.031*Math.sin(t*4.72):0
      const aware=b.state==='alert'
      const lean=(id==='commonSand'?Math.max(.0,Math.sin(t*9.7))**2*.158:0)*(1-fly)*(1-feeding)
      const sweep=feeding*(eating?(1-smooth(eating.contact-.065,eating.contact,progress)):1)*(id==='shoveler'?.34*Math.sin(t*2.83):id==='stork'?.143*Math.sin(t*4.7):0)
      const scan=glance(t)*(perch?1.13:.817)+.129*Math.sin(t*.69)+.017*Math.sin(t*7.054)+
        (id==='harrier'?.52*Math.sin(t*.63):aware?.39:0)
      const head=f.build==='raptor'?.177+.094*Math.sin(t*2.15):.056*Math.sin(t*2.762)+(aware?-.207:0)
        +(perch&&!aware?(id==='kingfisher'?.127:.049)*(.58+.42*Math.sin(t*2.185))+.062*Math.sin(t*5.19):0)
      const tail=f.build==='rail'?.175*Math.sin(t*7.6)+.073*Math.sin(t*4.136):
        id==='littleHeron'?pump+.163*Math.max(0,Math.sin(t*2.854))**11:
        perch?pump+.125*Math.max(0,Math.sin(t*2.21))**14:pump-lean
      const dive=b.state==='dive'?smooth(.04,.16,b.progress)*(1-smooth(.24,.48,b.progress)):0
      this.pose(Math.max(feeding,dive),fly,0,flap,walk?p.stride:t*6,walk?this.j[6]:0,
        this.j[6]*(.016*Math.sin(t*2.85)+(walk?.057*Math.sin(p.stride*2):0)),
        head+bob+(trip?.watch??0)*.441,scan,tail)
      this.mesh.position.set(p.x,p.y,p.z)
      this.mesh.rotation.set(trip?.pitch??(sky?-.059+.029*Math.sin(flap):floating?.019*Math.sin(t*2.39)*(1-feeding):-lean*.4),
        p.yaw+sweep,sky?-b.bank:floating?.031*Math.sin(t*3.6)*(1-feeding):0)
      if(eating)this.hold(eating,progress)
      return
    }
    const flying=b.state==='fly'
    const fly=flying?b.habitat==='flats'?smooth(0,.55,b.age)*(1-smooth(b.duration-.64,b.duration,b.age))
      :smooth(0,.18,b.progress)*(1-smooth(.78,1,b.progress)):0
    const drying=b.state==='dry'?smooth(0,.84,b.age)*(1-smooth(b.duration-.8,b.duration,b.age)):0
    const walking=b.state==='walk'
    const flap=t*(w?64:e?18:31)+.38*Math.sin(t*6.7)
    // A short bout of vertical flicks follows a dash, with a quieter tail between bouts.
    const pump=Math.exp(-1.42*b.age)*(.5-.5*Math.cos(17*b.age))
    const tail=w?(.033+.105*(.5+.5*Math.sin(t*6.9))**3+(walking?.05:b.state==='rest'?.58*pump:0))*(1-feeding)
      :.021*Math.sin(t*1.82)
    const head=(w?glance(t)*.92+.056*Math.sin(t*2.59):.15*Math.sin(t*1.17)+.19*Math.sin(t*.71))+(b.state==='alert'?.55:0)-drying*.61
    const move=walking?this.j[6]:b.state==='feed'&&e?this.j[6]*.28:0
    const dive=b.state==='dive'?smooth(.0,.078,b.progress)*(1-smooth(.135,.33,b.progress)):0
    this.pose(Math.max(feeding,dive),fly,drying,flap,walking?p.stride:t*7,move,
      this.j[6]*(.027*Math.sin(t*2.3)+(walking?.061*Math.sin(p.stride*2):0)),
      .044*Math.sin(t*1.7)+(e?.072:0),head,tail)
    this.mesh.position.set(p.x,p.y,p.z)
    this.mesh.rotation.set(0,p.yaw,-b.bank)
    if(eating)this.hold(eating,progress)
  }
  dispose(){
    // Our scene library owns both LODs. Babylon otherwise destroys the shared
    // buffers on disposal of the last view (including the study turntable).
    this.mesh.geometry?.releaseForMesh(this.mesh,false)
    this.mesh.dispose()
    this.mat.dispose()
  }
}
