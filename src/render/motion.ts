import type { Marsh } from '../sim/marsh'
import { angle,mix,type Point } from '../sim/math'

interface Pose extends Point { yaw:number }
function pose(){return {x:0,y:0,z:0,yaw:0,stride:0}}
function interpolate(out:Pose,a:Pose,b:Pose,t:number){
  out.x=mix(a.x,b.x,t)
  out.y=mix(a.y,b.y,t)
  out.z=mix(a.z,b.z,t)
  out.yaw=t===1?b.yaw:a.yaw+angle(b.yaw-a.yaw)*t
}

// A reusable presentation sample. Keep the last two fixed-tick positions,
// even when more than one simulation tick elapses in a display frame.
// The shutter, developer step and replay always use the current tick.
export class Motion {
  private readonly lastEye=pose()
  private readonly lastBirds:ReturnType<typeof pose>[]=[]
  private previous?:Marsh['birds']
  private tick=-1
  private previousPower=1
  private turn=0
  private tilt=0
  readonly birds:ReturnType<typeof pose>[]=[]
  readonly eye={...pose(),pitch:0}
  power=1
  time=0
  constructor(private sim:Marsh){}
  advance(ticks:number){
    if(ticks<=0)return
    const m=this.sim
    m.advance(ticks-1)
    this.previous=m.birds
    this.previousPower=m.power
    Object.assign(this.lastEye,m.player)
    const pitch=m.player.pitch
    for(let i=0;i<m.birds.length;i++){
      const b=m.birds[i],p=this.lastBirds[i]??=pose()
      p.x=b.x;p.y=b.y;p.z=b.z;p.yaw=b.yaw;p.stride=b.stride
    }
    m.advance(1)
    this.tick=m.tick
    // Interpolate automatic corrections only. Touch and mouse input
    // continue responding immediately, even between consecutive ticks.
    this.turn=angle(m.player.yaw-this.lastEye.yaw)
    this.tilt=m.player.pitch-pitch
  }
  sample(alpha=1){
    const m=this.sim
    const f=this.tick===m.tick && this.previous===m.birds?alpha:1
    this.time=(m.tick-(1-f))/30
    this.power=mix(this.previousPower,m.power,f)
    interpolate(this.eye,this.lastEye,m.player,f)
    this.eye.yaw=m.player.yaw-this.turn*(1-f)
    this.eye.pitch=m.player.pitch-this.tilt*(1-f)
    this.birds.length=m.birds.length
    for(let i=0;i<m.birds.length;i++){
      const b=m.birds[i],p=this.birds[i]??=pose(),q=f===1?b:this.lastBirds[i]
      interpolate(p,q,b,f)
      p.stride=mix(q.stride,b.stride,f)
    }
    return this
  }
}
