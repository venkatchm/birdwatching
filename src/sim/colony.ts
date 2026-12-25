import { lapTime, launchYaw, wheel, type Formation } from './wheel'
import { Bird, DT, point, type Habitat } from './birds'
import { isNewBird, type Fit } from './fauna'
import { paired,form } from './plumage'
import { angle, clamp, mix, random, smooth, TAU, type Point } from './math'
import { ground } from './land'
import { pools } from './west'
import type { Species } from './optics'
import { hides,tangles } from './pools'
import { Quartering, type Rising } from './rising'

interface Place { x:number,z:number }
type Band='stilts'|'peeps'|'herons'|'shoal'|'margin'
const seated=(p:Place)=>({x:p.x,y:ground(p.x,p.z),z:p.z})
const forward=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

class Company extends Bird {
  private mark:number
  private toZ=0
  private toX=0
  private departure?:Point
  private readonly fit?:Fit
  private readonly swimming:boolean
  private readonly height:number
  private readonly wary:number
  private movingAway=false
  private shelterAt=Infinity
  private flushed=-1
  private alarm=0
  private elapsed=0
  private paddle=0
  private close=0
  private course=1
  private loop:Formation='single'
  private readonly shore:boolean
  private readonly groupFlight:boolean

  constructor(id:string,species:Species,habitat:Habitat,p:Point,seed:number,
    private episode:Rising,private band:Band,private ordinal:number,private side=1){
    super(id,species,habitat,p,seed)
    this.female=paired(species)&&[1,3,6].includes(ordinal%7)
    const fit=isNewBird(species)?form(species,this.female):undefined
    this.fit=fit
    this.shore=fit?.build==='shore'
    this.swimming=habitat==='lagoon'
    this.height=this.swimming?-(fit!.waterline*.001):p.y
    this.wary=habitat==='cover'?8.62:habitat==='leaves'?8.28:species==='stilt'?9.71:this.shore?6.27:this.swimming?10.91:7.68
    this.mark=this.rand()*TAU
    this.duration=1.6+this.rand()*4.3
    this.yaw=(this.rand()<.5?0:Math.PI)+(this.rand()-.5)*.967
    this.groupFlight=band==='stilts'||band==='peeps'||band==='herons'
    if(habitat==='cover'&&(fit?.build==='bittern'||species==='watercock'||species==='littleHeron')){
      this.shelterAt=6+this.rand()*10
    }
    // Propagate a wave from the first line of birds, leaving staggered
    // gaps. Each individual has its own start, path, height and cadence.
    const rank=(p.z+18)*.112
    this.alarm=(band==='herons'?16.4:band==='peeps'?14.32:13.34)+rank+this.rand()*.175
    if(this.swimming){
      this.state='swim'
      this.duration=3.9+this.rand()*7.9
      this.drift(0)
    }
  }
  get feeding(){
    if(!this.legacy)return super.feeding
    if(this.state!=='feed')return 0
    const u=this.progress
    if(this.swimming)return smooth(.04,.32,u)*(1-smooth(.68,.974,u))
    if(this.shore)return smooth(.029,.3,u)*(1-smooth(.62,.98,u))
    return smooth(.202,.391,u)*(1-smooth(.574,.94,u))
  }
  private lift(group:boolean){
    this.departure=point(this)
    this.touchWater(false)
    this.loop=group&&(this.band==='peeps'||this.band==='herons'||this.band==='stilts')?this.band:'single'
    this.change('fly',lapTime(this.loop)+.18*(this.rand()-.5))
    this.movingAway=false
  }
  private touchWater(landing:boolean){
    if(this.y>.002||this.habitat!=='flats')return
    const force=(this.fit?.axis??119)/99*(landing?1.23:1)
    this.impact={x:this.x,z:this.z,age:0,force,landing}
  }
  private arc(){
    const {x,z,yaw}=this
    wheel(this,this.departure!,this.home,this.loop,this.age,this.duration,this.alarm,this.phase)
    const speed=Math.hypot(this.x-x,this.z-z)/DT
    if(speed>.001)this.turn(Math.atan2(this.x-x,this.z-z),.308)
    // With yaw measured clockwise from north, positive means banking
    // right. Scale the lean by the centripetal acceleration.
    const turn=angle(this.yaw-yaw)/DT
    const roll=Math.atan(speed*turn/9.81)
    this.bank=mix(this.bank,clamp(roll,-.81,.81),.31)
    if(this.progress>=1){
      this.bank=0
      this.touchWater(true)
      this.departure=undefined
      this.close=-6
      this.change('rest',1+this.rand()*4)
    }
  }
  private drift(time:number){
    // Slow separate ovals on each feeding station. The common component
    // keeps nearby ducks in loose formation as they turn.
    const large=this.species==='pelican'
    const band=large?.221:this.species==='coot'?.29:.332
    // Relax while dabbling. Individual changes of pace break up the
    // formation over time, while neighbouring stations stay in reach.
    const dabble=this.feeding
    const cadence=1+.372*Math.sin(time*.317+this.phase)+.267*Math.cos(time*.238+this.mark)
    if(time)this.paddle+=band*DT*cadence*(1-(this.species==='shoveler'?.34:.877)*dabble)
    const phase=this.paddle+this.ordinal*.34+this.mark*.089
    const r=large?1.19:.77
    const avoid=smooth(.0,4,this.close)
    const arc=.51*Math.sin(time*.173+this.mark)*Math.sin(time*.116)
    this.x=this.home.x+Math.sin(phase+arc)*r+avoid*1.38
    this.z=this.home.z+Math.cos(phase)*r*1.17+.16*Math.sin(time*.37+this.mark)*Math.sin(time*.085)
    const yaw=Math.atan2(Math.cos(phase),-Math.sin(phase)*1.17)
    this.yaw=forward(yaw)
    this.y=this.height+.005*Math.sin(time*2.4+this.phase)
    if(this.state==='dive')this.y-=.456*smooth(0,.215,this.progress)*(1-smooth(.72,.964,this.progress))
  }
  private swim(){
    this.drift(this.elapsed)
    if(this.age<this.duration)return
    if(this.state==='swim'){
      if(this.species==='coot'&&this.rand()<.56)this.change('dive',2.6+this.rand()*2.48)
      else this.change('feed',this.species==='pelican'?1.39:2.18+this.rand()*2.27)
    }else this.change('swim',3.67+this.rand()*8.1)
  }
  private stroll(shelter=false){
    this.movingAway=shelter
    const shy=this.habitat==='cover'
    const radius=shy?.32:this.shore?.289:this.habitat==='leaves'?.414:.51
    this.course=this.rand()<.529?-this.course:this.course
    this.toZ=this.home.z+(shelter?this.side*(shy?.92:.68):radius*(.39+this.rand()*.61)*this.course)
    this.toX=this.home.x+(shelter?(shy?.86:.57):radius*(this.rand()-.5))
    const distance=Math.hypot(this.toX-this.x,this.toZ-this.z)
    const velocity=(shelter?.492:this.shore?.21:shy?.126:.182)*(.756+.451*this.rand())
    this.change('walk',distance/velocity+.247)
  }
  private walk(){
    const dx=this.toX-this.x,dz=this.toZ-this.z
    const direction=Math.atan2(dx,dz)
    this.turn(direction,this.shore?.212:.129)
    const d=Math.hypot(dx,dz)
    if(d<.002||Math.abs(angle(direction-this.yaw))>.743)return
    const t=Math.min(.017,d*DT/Math.max(.023,this.duration-this.age))
    this.x+=dx*t/d
    this.z+=dz*t/d
    if(this.habitat!=='leaves')this.y=ground(this.x,this.z)
    this.stride+=t*Math.PI*500/(this.fit?.pace??71)
  }
  step(player:Point,speed:number){
    this.age+=DT
    this.elapsed+=DT
    if(this.impact&&(this.impact.age+=DT)>1.61)this.impact=undefined
    if(this.state==='fly')return this.arc()
    const d2=(this.x-player.x)**2+(this.z-player.z)**2
    const near=d2<this.wary**2
    if(near&&speed>.347)this.close=clamp(this.close+DT,-6,5)
    else if(this.close<0)this.close=Math.min(0,this.close+DT)
    else this.close=Math.max(0,this.close-DT*(near?.22:.74))
    if(this.swimming)return this.swim()

    // In thick cover, even undisturbed birds slip between stems. Returning
    // to an opening takes real steps, so the gap is worth watching.
    if(!this.movingAway&&this.elapsed>=this.shelterAt){
      this.shelterAt=this.elapsed+34+this.rand()*12
      this.stroll(true)
      return
    }
    if(this.groupFlight && this.flushed!==this.episode.circuits){
      const t=this.episode.age-this.alarm
      if(t>=0){
        this.flushed=this.episode.circuits
        this.lift(true)
        return
      }
      if(t>-.94){
        if(this.state!=='alert')this.change('alert',1.1)
        if(t>-.704 && (this.band==='peeps'||this.band==='herons'||this.band==='stilts')){
          this.turn(launchYaw(this.band),.175)
        }
        return
      }
    }
    if(this.close>.171&&!this.movingAway){
      if(this.habitat==='cover'||this.habitat==='leaves'){
        this.stroll(true)
        return
      }
      if(this.close>.66&&!this.groupFlight){
        this.lift(false)
        return
      }
      if(this.state!=='alert')this.change('alert',1.3)
    }
    if(this.state==='walk')this.walk()
    if(this.age<this.duration)return
    if(this.movingAway){
      if(this.state==='walk'){
        this.change(Number.isFinite(this.shelterAt)?'rest':'alert',Number.isFinite(this.shelterAt)?10+this.rand()*8:3.7+this.rand()*5.3)
        return
      }
      if(this.close>.01){this.change('alert',1.5);return}
      this.stroll()
    }else if(this.state==='feed'){
      this.change('rest',this.shore?.357+this.rand()*1.641:2.4+this.rand()*4.48)
    }else if(this.state==='walk'||this.rand()<(this.shore?.69:.46)){
      this.change('feed',this.shore?.558+this.rand()*.427:this.species==='stork'?2.5:1.19+this.rand()*.514)
    }else this.stroll()
  }
}

export function assemble(seed:number,episode:Rising) {
  const rd=random(seed^0x7a4248)
  const flock:Bird[]=[new Quartering(seed^0x3f00,episode)]
  const counts=new Map<string,number>()
  function member(name:Species,x:number,z:number,band:Band='margin',habitat:Habitat='flats',side=1) {
    const n=counts.get(name)??0
    const p=habitat==='lagoon'?{x,z,y:0}:habitat==='leaves'?{x,z,y:.011}:seated({x,z})
    const key=name+'-'+n
    counts.set(name,n+1)
    flock.push(new Company(key,name,habitat,p,Math.floor(rd()*2147483646),episode,band,n,side))
  }
  // Interleave gaps between irregular strings of birds. Every member
  // occupies its own bit of mud, is animated and has its own photo ID.
  for(let i=0;i<26;i++){
    const row=Math.floor(i/9),j=i%9
    member('stilt',-49.9+row*2.29+.59*Math.sin(j*.82+row)+rd()*.57,
      -16.85+j*1.31+row*.552+rd()*.385,'stilts')
  }
  for(let j=0;j<13;j++)member('woodSand',-52.56+(j%2)*.74+rd()*.28,-15.65+j*.596+rd()*.162,'peeps')
  for(let j=0;j<7;j++)member('marshSand',-43.17+rd()*.682,-17.28+j*1.06+rd()*.29,'peeps')
  member('commonSand',-48.59,-30.09)
  member('commonSand',-60.17,-110.37)
  // The first pool has a small extended feeding line beyond the swimmer.
  for(let i=0;i<13;i++)member(i%6===0?'greatEgret':i%4===0?'intermediate':'egret',
    -41.35+(i%3)*2.45+rd()*.68,-55.34+i*1.07+rd()*.42)
  for(let i=0;i<8;i++)member(i===6?'intermediate':'egret',
    -42.64+(i%3)*1.88+rd()*.62,-5.5+i*.59,'herons')
  for(const [x,z] of [[-36,-54],[-39,-50.65],[-39.9,-41.64],[-36.47,-41.53],[-40.33,-1.33]])member('stork',x,z)
  for(const [x,z] of [[-38.48,-43.82],[-36.26,-47.8],[-35.59,-53.75]])member('ibis',x,z)
  const hidden:Species[]=['waterhen','pondHeron','yellowBittern','blackBittern','cinnamon','purpleHeron','nightHeron']
  hides.forEach((p,i)=>member(hidden[i],p.x,p.z,'margin','cover',p.side))
  member('waterhen',-62.8,8.44,'margin','cover',-1)
  member('swamphen',-63.32,11.46)
  member('swamphen',-61.51,13.72)
  member('swamphen',-63.49,14.47)
  member('greyHeron',-65.6,99.6)
  member('greyHeron',-60.16,-124.43)
  member('purpleHeron',-63.03,98.64)
  member('nightHeron',-61.71,-126.34)
  member('pondHeron',-63.31,100.02)
  for(let j=0;j<4;j++)member('cattle',-61.25+j*1.21,-107.86+rd()*.933)
  for(let j=0;j<6;j++)member('glossy',-63.47+j*1.19,-123.31+rd()*.87)
  for(let j=0;j<6;j++)member('ibis',-61.39+j*1.27,-111.56+rd()*.56)
  for(const [x,z] of [[-74.8,75.62],[-72.41,77.92],[-75.51,79.33]])member('bronzeWing',x,z,'margin','leaves')
  for(const [x,z] of [[-71,74.27],[-74,77.34]])member('pheasant',x,z,'margin','leaves')
  function swim(species:Species,n:number,x:number,z:number,spacing=1.48){
    for(let j=0;j<n;j++)member(species,x+j%4*spacing+rd()*.24,z+Math.floor(j/4)*1.59+rd()*.54,'shoal','lagoon')
  }
  swim('pelican',3,-57.24,20,2.737)
  swim('spotDuck',7,-59.56,23.45)
  swim('spotDuck',3,-51.46,23.64,1)
  swim('coot',8,-73.64,86.89)
  swim('pintail',8,-69.3,-69.3,1.96)
  swim('shoveler',6,-69.1,-83.88,1.84)
  swim('garganey',8,-63.35,-95.27,1.46)
  swim('whistling',7,-54.76,123.4,1.78)
  member('reef',-54.01,-110.72)
  member('moorhen',-71.65,79.53,'margin','leaves')
  member('littleHeron',tangles[0].x,tangles[0].z,'margin','cover',tangles[0].side)
  member('watercock',tangles[1].x,tangles[1].z,'margin','cover',tangles[1].side)
  return flock
}

// The smaller rafts keep feeding when the passing flock is in the air.
export function westernRafts(seed:number,episode:Rising){
  const r=random(seed^0x4629c)
  const members:Bird[]=[]
  function raft(s:Species,n:number,p:{x:number,z:number}){
    for(let i=0;i<n;i++){
      const x=p.x+1.48*(i%3-1)+.38*(r()-.5)
      const z=p.z+1.69*Math.floor(i/3)+.54*(r()-.5)
      members.push(new Company('west-'+s+'-'+i,s,'lagoon',{x,y:0,z},
        Math.floor(r()*2147483646),episode,'shoal',i))
    }
  }
  raft('whistling',3,{x:pools.inlet.x-5.32,z:pools.inlet.z-1.08})
  raft('pintail',5,pools.reeds)
  raft('garganey',5,pools.channel)
  raft('spotDuck',5,pools.north)
  return members
}
