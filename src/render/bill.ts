import {Vector3,Vector4,type Matrix} from '@babylonjs/core/Maths/math.vector'
import {gape,headTip,station,swallow, type BillLine,type Meal} from '../sim/feeding'
import {smooth,mix} from '../sim/math'

// The YZ jaw hinge, aperture and ground correction are the actual uniforms
// consumed in bird.vert. Work in metres throughout. Coordinates in the
// original bird's local frame also work in the rotating guide.
export class Bill {
  readonly jaw=new Vector4()
  readonly grip=new Vector3()
  readonly axis=new Vector3()
  readonly target=new Vector3()
  private readonly root=new Vector3()
  progress=0
  gulp=0
  constructor(readonly line:BillLine,readonly pivot:number[]){}
  release(){
    this.jaw.set(0,0,0,0)
    this.gulp=0
  }
  place(m:Meal,t:number,f:number,tilt:number,turn:number,bob:number,footY:number,world:Matrix,flight=0){
    this.progress=t
    const {line,pivot}=this
    const {y,z}=station(line,.52,f,flight)
    const bite=station(line,m.grip,f,flight)
    const bent=station(line,m.grip,1)
    const tip=station(line,10,1)
    const height=m.surface-footY+(m.wet?0:Math.max(m.depth*.46,bent.y-tip.y))
    const delta=(height-bent.y)*smooth(.04,1,f)
    const span=Math.hypot(bite.y-y,bite.z-z)
    const a=gape(m,t,span)
    this.jaw.set(y,z,a,delta)
    this.gulp=smooth(m.eat+.03,m.end,t)*(1-smooth(m.end,1,t))*Math.min(.024,.52*m.depth)
    const weight=(1-flight)*(1-f*(1-flight))
    const tiltY=tilt*weight,look=turn*weight
    const ct=Math.cos(tiltY),st=Math.sin(tiltY),cs=Math.cos(look),ss=Math.sin(look)
    const project=(h:number,d:number,out:Vector3)=>{
      const dy=h-pivot[0],dz=d-pivot[1]
      const forward=dy*st+dz*ct
      Vector3.TransformCoordinatesFromFloatsToRef(-ss*forward,dy*ct-dz*st+pivot[0]+bob+delta,
        cs*forward+pivot[1],world,out)
    }
    project(y,z,this.root)
    project(mix(y,bite.y,Math.cos(a*.5)),mix(z,bite.z,Math.cos(a*.5)),this.grip)
    this.grip.subtractToRef(this.root,this.axis)
    const length=this.axis.length()
    this.axis.normalize()
    // Rotate head-first before drawing the food along the bill, past its
    // base. Follow the curved midline, especially on both ibises.
    const pull=swallow(m,t)*(length+m.length*.86)
    const into=Math.min(1,pull/length)
    if(into>0){
      const at=station(line,mix(m.grip,.52,into),f,flight)
      project(mix(y,at.y,Math.cos(a*.5)),mix(z,at.z,Math.cos(a*.5)),this.grip)
      if(pull>length)this.grip.subtractFromFloatsToRef(this.axis.x*(pull-length),this.axis.y*(pull-length),this.axis.z*(pull-length),this.grip)
    }
    Vector3.TransformCoordinatesFromFloatsToRef(0,height,bent.z,world,this.target)
    return (length-pull)/m.length
  }
}

export function attend(m:Meal,t:number){
  return smooth(0,m.start+.02,t)*(1-smooth(m.end,1,t))
}
export function aim(m:Meal,t:number,tilt:number){
  const watch=smooth(0,m.start,t)*(1-smooth(m.start,m.contact,t))
  return tilt+.137*watch-headTip(m,t)
}
