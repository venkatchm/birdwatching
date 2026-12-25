import { Bird,DT } from './birds'
import { type Point, angle,clamp,mix,random,smooth,TAU } from './math'
import { form,paired } from './plumage'
import { pools } from './west'

type Duck='spotDuck'|'garganey'|'pintail'
type Centre={x:number,z:number}
type Sortie={pool:Centre,delay:number,span:number,radius:number,duration:number,near:number,start:number}

// One timer for the whole raft. Entering the bank wakes the formation.
// Once a take-off has begun it continues even if the observer turns away.
function visit(f:Sortie,player:Point,speed:number,clock:number){
  const since=clock-f.start
  if(since<f.duration+42)return
  if(Math.abs(player.z-f.pool.z)<7.82&&Math.abs(player.x-f.pool.x)<24){
    // Footfall brings the first movers forward. A quiet visitor sees a
    // longer spell of swimming before the regular crossing over the trail.
    f.near+=DT*(1+1.44*smooth(.72,1.78,speed))
  }else f.near=Math.max(0,f.near-3*DT)
  if(f.near>=f.delay){
    f.start=clock
    f.near=0
  }
}

// Integral of a trapezoidal speed profile. A duck starts with a short run
// across the surface and loses speed as its feet come back down.
function orbit(seconds:number,duration:number){
  const ramp=1.07
  const t=clamp(seconds,0,duration)
  const d=t<ramp?t*t/(2*ramp):t>duration-ramp?
    duration-ramp-(duration-t)**2/(2*ramp):t-ramp*.5
  const turn=TAU*d/(duration-ramp)
  return turn-.285*Math.sin(turn)
}

class PassingDuck extends Bird {
  private readonly lag:number
  private readonly cross:number
  private readonly along:number
  private readonly lift:number
  private readonly draft:number
  private run=-Infinity
  private next=Infinity
  constructor(private group:Sortie,duck:Duck,private index:number,seed:number){
    const r=random(seed)
    const file=index%3-1,rank=Math.floor(index/3)
    const cross=1.77*file+.32*(r()-.5)+.47*Math.sin(rank*1.51)
    const along=2.74-rank*1.98-.68*Math.abs(file)+.51*(r()-.5)
    const female=paired(duck)&&[1,3,6,7].includes(index)
    const draft=-form(duck,female).waterline*.001
    const {x,z}=group.pool
    super('crossing-'+duck+'-'+index,duck,'backwater',{x:x+cross,y:draft,z:z+along},seed^0x17621)
    this.female=female
    this.cross=cross
    this.along=along
    this.lag=rank*.148+.041*Math.abs(file)+.067*r()
    this.draft=draft
    this.lift=11.61+file*.48+rank*.16+r()*.49
    this.state='swim'
    this.paddle(0,0)
  }
  private paddle(t:number,ready:number){
    const a=this.phase+t*.51
    this.x=this.home.x+.337*Math.sin(a)*(1-ready)
    this.z=this.home.z+.484*Math.cos(a)*(1-ready)
    this.y=this.draft+.0043*Math.sin(this.phase+t*2.18)
    const target=Math.atan2(this.along,this.group.span-this.cross)
    const yaw=Math.atan2(.337*Math.cos(a),-.484*Math.sin(a))
    const head=yaw+angle(target-yaw)*ready
    if(!t)this.yaw=head
    else this.turn(head,.072)
  }
  private splash(landing:boolean){
    this.impact={x:this.x,z:this.z,age:0,force:landing?1.56:1.24,landing}
  }
  private wheel(){
    const {pool,radius,span,duration}=this.group
    const t=this.age,a=orbit(t,duration),c=Math.cos(a),s=Math.sin(a)
    const up=smooth(.226,2.79,t)*(1-smooth(duration-2.91,duration-.27,t))
    // Rotate each bird's slot with the tangent. The leading ducks climb
    // first, and every landing has its own free patch of water.
    const lane=this.cross+.322*Math.sin(this.phase+t*.94)*up
    const lead=this.along+.256*Math.cos(this.phase+t*.87)*up
    const x=pool.x+radius*(1-c)+lane*c+lead*s
    const z=pool.z+(span-lane)*s+lead*c
    const yaw=this.yaw,speed=Math.hypot(x-this.x,z-this.z)/DT
    if(speed>.019)this.turn(Math.atan2(x-this.x,z-this.z),.172)
    const roll=Math.atan(speed*angle(this.yaw-yaw)/(DT*9.81))
    this.bank=mix(this.bank,clamp(roll,-.69,.69)*up,.27)
    this.x=x
    this.z=z
    const open=smooth(1.71,2.96,a)*(1-smooth(3.28,4.52,a))
    this.y=this.draft+up*(this.lift+.192*Math.sin(this.phase+t*2.41)-5.76*open)
    if(t>=duration-.26&&t-DT<duration-.26)this.splash(true)
    if(t>=duration){
      this.bank=0
      this.next=0
      this.change('swim',Infinity)
    }
  }
  step(player:Point,speed:number,clock:number){
    const g=this.group
    if(!this.index)visit(g,player,speed,clock)
    this.age+=DT
    if(this.impact&&(this.impact.age+=DT)>1.61)this.impact=undefined
    if(this.state==='fly')return this.wheel()
    if(g.start!==this.run){
      this.paddle(clock,1)
      if(clock-g.start>=this.lag){
        this.run=g.start
        this.change('fly',g.duration)
        this.splash(false)
      }
    }else{
      this.next+=DT
      const ready=Math.max(smooth(g.delay-3.32,g.delay-.13,g.near),1-smooth(0,2.7,this.next))
      this.paddle(clock,ready)
    }
  }
}
export function crossings(seed:number){
  const r=random(seed^0x70fa23)
  const birds:Bird[]=[]
  function group(pool:Centre,s:Duck,count:number,delay:number,radius:number,span:number,duration:number){
    const f={pool,delay:delay+r()*.74,radius,span,duration,near:0,start:-Infinity}
    for(let i=0;i<count;i++)birds.push(new PassingDuck(f,s,i,Math.floor(r()*2147483647)))
  }
  group(pools.inlet,'spotDuck',11,8.1,23.9,14.8,15.81)
  group(pools.grove,'pintail',9,5.24,25.1,15.1,16.16)
  group(pools.south,'garganey',8,5.69,23.8,14.1,14.87)
  return birds
}
