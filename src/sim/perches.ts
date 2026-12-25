import { Bird,DT,point } from './birds'
import { fauna,type TreeSpecies } from './fauna'
import { ground,trailPoint } from './land'
import {Plunge} from './plunge'
import { angle,distance,horizontal,mix,random,smooth,PI,type Point } from './math'

export type Seat=Point & {yaw:number,root?:Point}
type Pair={name:TreeSpecies,a:Seat,b:Seat,sheltered?:boolean}
function seat(z:number,offset:number,y:number,yaw:number,rootZ:number,rootX:number):Seat{
  const root=trailPoint(rootZ,rootX)
  root.y=ground(root.x,root.z)
  return {...trailPoint(z,offset),y,yaw,root}
}
function paving(z:number,offset:number,yaw:number):Seat{
  const p=trailPoint(z,offset)
  return {...p,y:ground(p.x,z),yaw}
}

// A perch is the *surface* for the feet. A separate root fixes its branch
// to the bank. Both endpoints of a transfer exist before a bird arrives.
export const stations:Pair[]=[
  {name:'roller',a:seat(-43.58,-2.24,2.27,2.24,-42.71,-3.92),b:seat(-39.7,-4.27,3.42,2.77,-40.6,-3.05)},
  {name:'kingfisher',a:seat(-43.89,3.62,1.67,2.82,-42.99,4.16),b:seat(-37.83,5.72,2.05,-2.42,-38.85,5.92)},
  {name:'myna',a:seat(-46.67,-5.24,2.1,.741,-45.52,-5.73),b:seat(-42.57,-6.15,2.7,2.59,-43.38,-6.97)},
  {name:'myna',a:paving(-41.82,-1.14,2.26),b:seat(-38.95,-2.24,2.84,-1.74,-38.2,-3.52)},
  {name:'myna',a:paving(-40.93,-.69,-1.47),b:seat(-37.42,-3.48,2.33,1.38,-38.2,-3.52)},
  {name:'beeEater',a:seat(-50.54,-4.8,1.95,-.49,-51.1,-3.11),b:seat(-54.52,-5.79,3.21,.92,-55.24,-4.12)},
  {name:'beeEater',a:seat(-50.26,-4.24,2.18,2.44,-51.1,-3.11),b:seat(-54.07,-4.37,2.71,.73,-55.24,-4.12)},
  {name:'kingfisher',sheltered:true,a:seat(-83.05,-4.78,1.65,-.38,-82.21,-3.6),b:seat(-89.1,-5.56,1.8,2.57,-90.15,-4.18)},
  {name:'roller',a:seat(-110.09,-2.72,2.67,2.44,-109.04,-3.44),b:seat(-114.14,-3.13,3.26,1.21,-114.54,-4.23)},
  {name:'myna',sheltered:true,a:seat(-28.44,-3.15,2.14,.45,-29.81,-3.13),b:seat(-32.81,-4.47,2.85,1.07,-33.97,-3.45)},
  {name:'beeEater',sheltered:true,a:seat(20.1,-4.17,1.83,-.67,19.22,-3),b:seat(25.33,-5.64,2.11,-2.13,24.32,-4.48)},
  {name:'kingfisher',sheltered:true,a:seat(39.43,-5.27,1.43,2.86,40.11,-3.7),b:seat(43.41,-5.76,2.38,1.25,44.22,-4.21)},
  {name:'roller',sheltered:true,a:seat(63.19,-2.69,2.38,.64,64.1,-3.31),b:seat(58.02,-4.59,3.06,2.31,57.87,-3.05)},
  {name:'beeEater',sheltered:true,a:seat(102.32,-4.41,1.71,.32,103.04,-4.01),b:seat(98.27,-5.38,2.45,-.46,97.3,-3.22)}
]

class Regular extends Bird{
  private pressure=0
  private distanceBefore=Infinity
  private waiting=0
  private back=false
  private calm=0
  private fishingTime=0
  private nextFish=0
  private water?:Point
  private readonly quietTime:number
  private from:Point
  private to:Seat
  private readonly pace:number
  private readonly limit:number
  private readonly bow:number
  private moveTo:Point
  private facing:number
  constructor(id:string,private pair:Pair,seed:number,fish:boolean){
    super(id,pair.name,'bough',pair.sheltered?pair.b:pair.a,seed)
    this.back=!!pair.sheltered
    this.to=this.back?pair.b:pair.a
    this.yaw=this.facing=this.to.yaw
    this.moveTo=this.from=point(this)
    this.pace=fauna[pair.name].pace
    this.limit=pair.name==='myna'?(pair.a.root?3.17:4.08):pair.name==='beeEater'?4.48:pair.name==='kingfisher'?5.7:4.04
    this.bow=(pair.a.root&&pair.a.root.x>pair.a.x?-.51:.51)*(1+this.rand()*.39)
    this.duration=pair.a.root?3.2+this.rand()*5:1.67+this.rand()*.8
    this.quietTime=1.91+this.rand()*2.64
    // Only the two western fishing seats over deeper water have a
    // checked approach. Leave the shallow eastern margin for the egret.
    if(fish&&pair.sheltered&&pair.name==='kingfisher'){
      const p=pair.a
      const target={x:p.x-2.48,y:0,z:p.z+(p.z>0?-1.08:.66)}
      if(ground(target.x,target.z)<-.25)this.water=target
      this.nextFish=7.63+.133*this.phase
    }
  }
  private transfer(){
    this.from=point(this)
    this.back=!this.back
    this.to=this.back?this.pair.b:this.pair.a
    this.pressure=this.calm=this.fishingTime=0
    this.change('fly',.466+distance(this.from,this.to)/(this.species==='kingfisher'?7.34:5.93))
  }
  private hunt(trip:Plunge){
    trip.tick++
    if(trip.tick===trip.launch)this.change('fly',(trip.touchdown-trip.launch)*DT)
    if(trip.tick===trip.contact){
      this.impact={x:trip.target.x,z:trip.target.z,age:0,force:1.48,landing:true}
    }
    if(this.impact){
      this.impact.age=(trip.tick-trip.contact)*DT
      if(this.impact.age>1.55)this.impact=undefined
    }
    const p=trip.pose()
    this.x=p.x;this.y=p.y;this.z=p.z;this.yaw=angle(p.yaw);this.bank=p.bank
    if(trip.tick===trip.touchdown)this.change('rest',4.2)
    if(trip.tick>=trip.length){
      this.plunge=undefined
      this.nextFish=31+this.rand()*21
      this.distanceBefore=Infinity
    }
  }
  private wing(){
    const t=this.progress,u=.29*t+.71*smooth(0,1,t)
    const q=this.from,p=this.to
    const v=Math.sin(t*PI),w=Math.sin(u*PI)
    const h=this.species==='beeEater'?1.17:this.species==='kingfisher'?.537:.811
    const x=mix(q.x,p.x,u)+w*this.bow
    const z=mix(q.z,p.z,u)+w*.22
    const heading=Math.atan2(x-this.x,z-this.z)
    const toward=smooth(.68,.966,t)
    this.turn(heading+angle(p.yaw-heading)*toward,.288)
    this.bank=-this.bow*.471*Math.sin(PI*2*t)*v
    this.x=x;this.z=z;this.y=mix(q.y,p.y,u)+h*v
    if(t>=1){
      this.waiting=this.back?9+this.rand()*7:.72
      this.bank=0
      this.facing=p.yaw
      this.change('rest',2.27+this.rand()*3)
    }
  }
  private forageWalk(){
    const q=this.pair.a
    const p=trailPoint(q.z+.79*(this.rand()-.5),this.rand()*.57-1.27)
    p.y=ground(p.x,p.z)
    this.moveTo=p
    this.facing=Math.atan2(p.x-this.x,p.z-this.z)
    this.change('walk',.54+horizontal(p,this)/.38)
  }
  step(player:Point,speed:number){
    this.age+=DT
    this.waiting=Math.max(0,this.waiting-DT)
    if(this.plunge){
      if(this.plunge.tick<this.plunge.launch&&speed>.78&&distance(this,player)<this.limit){
        this.plunge=undefined
        this.pressure=.11
        this.change('alert',1.18)
      }else return this.hunt(this.plunge)
    }
    if(this.state==='fly')return this.wing()
    const d=distance(this,player)
    const closing=d<this.distanceBefore-.0007&&speed>.053
    this.distanceBefore=d
    const wary=this.limit*(.59+.41*smooth(.56,1.72,speed))
    if(!this.back&&this.waiting===0&&closing&&d<wary){
      this.pressure+=DT
    }else this.pressure=Math.max(0,this.pressure-.8*DT)
    if(!this.waiting&&this.pair.sheltered){
      const range=distance(this.pair.a,player)
      // The nearby branch stays empty until a walker reaches the gap
      // and quiets down. Fly back under cover after the walker leaves.
      if(this.back){
        if(range<8.7&&range>this.limit*.59&&speed<.78)this.calm+=DT
        else this.calm=Math.max(0,this.calm-2*DT)
        if(this.calm>=this.quietTime)return this.transfer()
      }else if(range>14)return this.transfer()
    }else if(this.back&&!this.waiting&&distance(this.pair.a,player)>this.limit+.61)return this.transfer()
    // Finish the mouthful before taking off. Short checks and a pause
    // near the path give a quiet walker time to take a photograph.
    if(!this.hasPrey){
      if(this.pressure>.34)return this.transfer()
      if(this.pressure>.062&&this.state!=='alert')this.change('alert',1.18)
    }
    if(this.water&&!this.back){
      const still=d>this.limit*.59&&d<9.4&&speed<.23&&this.pressure===0
      this.fishingTime=still?this.fishingTime+DT:0
      if(this.fishingTime>=this.nextFish){
        this.fishingTime=0
        this.plunge=new Plunge(this.pair.a,this.water,this.phase)
        return
      }
    }
    this.turn(this.facing,this.state==='walk'?.281:.19)
    if(this.state==='walk'&&Math.abs(angle(this.facing-this.yaw))<.44){
      const d=horizontal(this,this.moveTo)
      if(d>.001){
        const step=Math.min(.46*DT,d)
        this.x+=step*(this.moveTo.x-this.x)/d
        this.z+=step*(this.moveTo.z-this.z)/d
        this.stride+=step*500*PI/this.pace
        this.y=ground(this.x,this.z)
      }
    }
    if(this.age<this.duration)return
    if(this.to.root){
      // Short flycatching sorties between favoured branches. Keep distant
      // birds on their own boughs until the walker is near this habitat.
      if(!this.back&&!this.waiting&&this.species==='beeEater'&&d<12&&this.rand()<.42)return this.transfer()
      this.change('rest',3.44+this.rand()*6.17)
    }else if(this.state==='walk'||this.state==='rest'&&this.rand()<.53){
      this.change('feed',.61+this.rand()*.243)
    }else if(this.state==='feed')this.change('rest',.427+this.rand()*1.31)
    else this.forageWalk()
  }
}

export function treeBirds(seed:number,fish=true){
  const r=random(seed^0x4f2c11)
  return stations.map((pair,i)=>new Regular(pair.name+'-branch-'+i,pair,Math.floor(r()*2147483646),fish))
}
