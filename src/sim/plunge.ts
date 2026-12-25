import {billLine,gape,station,studyFood,type Meal} from './feeding'
import {angle,clamp,mix,PI,smooth,type Point} from './math'

// Frame numbers at the fixed 30 Hz simulation rate. The bird commits
// after aiming, crosses the surface bill first, folds through the turn,
// and has time to orient the fish on the branch before swallowing.
const release=25,entry=46,rise=54,land=86,finish=188
const diveAngle=1.163
type Perch=Point&{yaw:number}
export class Plunge{
  tick=0
  readonly meal:Meal
  readonly launch=release
  readonly contact=entry
  readonly touchdown=land
  readonly length=finish
  private readonly bearing:number
  private readonly hit:Point
  private readonly turn:number
  constructor(readonly seat:Perch,readonly target:Point,phase:number){
    this.meal={...studyFood('kingfisher')!,wet:true,plunge:true,surface:0,phase,seconds:finish/30,
      start:37/finish,contact:entry/finish,lift:rise/finish,raised:65/finish,eat:163/finish,end:181/finish}
    this.bearing=Math.atan2(target.x-seat.x,target.z-seat.z)
    this.turn=seat.z>0?-1:1
    // Choose the origin of the model from the authored flight bill. At
    // contact the grip is just below zero while the tail is still above.
    const line=billLine('kingfisher')
    const a=station(line,.52,0,1),b=station(line,this.meal.grip,0,1)
    const open=gape(this.meal,this.meal.contact,Math.hypot(a.y-b.y,a.z-b.z))
    const q=Math.cos(.5*open),h=mix(a.y,b.y,q),z=mix(a.z,b.z,q)
    const reach=h*Math.sin(diveAngle)+z*Math.cos(diveAngle)
    this.hit={
      x:target.x-reach*Math.sin(this.bearing),
      y:z*Math.sin(diveAngle)-h*Math.cos(diveAngle)-.014,
      z:target.z-reach*Math.cos(this.bearing)
    }
  }
  get airborne(){return this.tick>=release&&this.tick<land}
  portion(lag=0){return clamp((this.tick-30*lag)/finish)}
  // Draw orientations using the same fractional tick as the interpolated
  // body. Fold controls just the wings. The jaws stay in the glide pose.
  attitude(lag=0){
    const t=this.tick-30*lag
    const flight=smooth(release,release+4,t)*(1-smooth(land-7,land,t))
    const fold=smooth(entry-10,entry-2,t)*(1-smooth(rise-2,rise+4,t))
    const watch=smooth(1,21,t)*(1-smooth(release,release+4,t))
    const pitch=.104*smooth(release,release+4,t)
      +(diveAngle-.104)*smooth(release+3,entry,t)
      -(diveAngle+.71)*smooth(entry+1,rise+2,t)
      +.71*smooth(rise+2,land,t)
    return {flight,fold,pitch,watch}
  }
  pose(){
    const t=this.tick,a=this.seat,b=this.hit,yaw=this.bearing
    if(t<=release)return {x:a.x,y:a.y,z:a.z,yaw:a.yaw+angle(yaw-a.yaw)*smooth(1,release-4,t),bank:0}
    if(t<=entry){
      const u=(t-release)/(entry-release)
      const d=u*u*(2.31-1.31*u)
      return {x:mix(a.x,b.x,d),y:mix(a.y,b.y,u*u)+.063*Math.sin(u*PI),z:mix(a.z,b.z,d),yaw,bank:0}
    }
    const sign=this.turn
    const sx=Math.sin(yaw),cz=Math.cos(yaw)
    const back=yaw+sign*PI
    if(t<=rise){
      const u=(t-entry)/(rise-entry)
      const surge=.161*Math.sin(PI*u),side=sign*.15*smooth(0,1,u)
      return {x:b.x+sx*surge+cz*side,y:mix(b.y,-.024,u)-.159*Math.sin(PI*u),z:b.z+cz*surge-sx*side,
        yaw:yaw+sign*PI*smooth(0,1,u),bank:0}
    }
    const u=clamp((t-rise)/(land-rise))
    const d=u*u*(2.85-1.85*u)
    const side=sign*(.15*(1-d)+.338*Math.sin(PI*d))
    const veer=-sign*.33*Math.cos(PI*d)*Math.sin(PI*u)
    return {
      x:mix(b.x,a.x,d)+cz*side,z:mix(b.z,a.z,d)-sx*side,
      y:mix(-.024,a.y,1-(1-u)**2)+.145*Math.sin(PI*u),
      yaw:back+veer+angle(a.yaw-back)*smooth(.646,1,u),bank:sign*.245*Math.sin(PI*u)
    }
  }
}
