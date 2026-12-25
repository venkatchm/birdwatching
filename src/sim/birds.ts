import { channels,egretStart, ground, snags, spit, trailPoint } from './land'
import { type Point, PI, angle, clamp, horizontal, mix, random, smooth } from './math'
import {isNewBird,extent} from './fauna'
import {form} from './plumage'
import {forage,inBill,reach,type Meal} from './feeding'
import type { Species, Subject } from './optics'
import type {Plunge} from './plunge'

export type Activity = 'walk'|'rest'|'feed'|'dry'|'fly'|'swim'|'dive'|'alert'
export type Habitat = 'shallows'|'perch'|'mud'|'channel'|'sky'|'watch'|'flats'|'cover'|'leaves'|'lagoon'|'bough'|'backwater'
type Flight = { from:Point, to:Point, seconds:number, rise:number, returning:boolean }
export const DT=1/30
export const size={egret:.56,cormorant:.43,wagtail:.18}
export const point=(v:Point)=>({x:v.x,y:v.y,z:v.z})

export class Bird implements Point {
  x:number
  y:number
  z:number
  yaw:number
  state:Activity
  age=0
  duration=1
  stride=0
  bank=0
  female=false
  plunge?:Plunge
  impact?:{x:number,z:number,age:number,force:number,landing:boolean}
  readonly phase:number
  readonly home:Point
  protected readonly rand:()=>number
  private restAt:Point
  private direction=1
  private flight?:Flight
  private away=false
  private settle=0
  private caution=0
  private lastRange=Infinity
  private flightCount=0
  private attempts=0
  legacy=false
  private bite?:Meal
  private finishFrom=0
  private finishTime=0

  constructor(readonly id:string,readonly species:Species,readonly habitat:Habitat,
    pos:Point,seed:number,readonly staged=false) {
    this.rand=random(seed)
    this.phase=this.rand()*Math.PI*2
    this.direction=this.rand()<.5?1:-1
    if(id==='shallows')this.direction=-1
    this.home=point(pos)
    this.restAt=point(pos)
    this.x=pos.x
    this.z=pos.z
    this.y=pos.y
    this.yaw=(this.direction<0?PI:0)+this.rand()*.5-.25
    if(id==='shallows')this.yaw=PI-.37
    if(habitat==='perch')this.yaw=staged?2.29:PI*.5-.32+this.rand()*.3
    if(id==='timber')this.yaw=PI*.625+this.rand()*.22
    this.state=habitat==='channel'?'swim':habitat==='perch'?'dry':'rest'
    this.duration=habitat==='perch'?8+this.rand()*12:habitat==='channel'?3+this.rand()*4:2+this.rand()*2
  }
  protected change(state:Activity,seconds:number){
    // The flock can go on alert or withdraw at any point in the strike.
    // Keep a secured meal and accelerate the rest of the same movement.
    const held=this.bite&&this.state==='feed'&&inBill(this.bite,this.portion(DT))
    if((state==='alert'||state==='walk')&&this.bite&&(held||this.hasPrey)){
      this.finishFrom=held?this.portion(DT):this.portion()
      this.finishTime=clamp((1-this.finishFrom)*this.bite.seconds,.136,.356)
    }else{
      this.bite=undefined
      this.finishFrom=0
    }
    if(state==='feed'){
      this.attempts++
      if(!this.legacy)this.bite=forage(this,this.attempts,seconds)
    }
    this.state=state
    this.age=0
    this.duration=state==='feed'&&this.bite?this.bite.seconds:seconds
  }
  get meal(){return this.plunge?.meal??(this.finishFrom&&this.age>=this.finishTime?undefined:this.bite)}
  portion(lag=0){
    if(this.plunge)return this.plunge.portion(lag)
    const age=Math.max(0,this.age-lag)
    return this.finishFrom?mix(this.finishFrom,1,clamp(age/this.finishTime)):clamp(age/this.duration)
  }
  get progress(){return clamp(this.age/this.duration)}
  get flightPhase(){return this.state==='fly'?Math.sin(PI*this.progress):0}
  get feeding(){
    if(!this.legacy)return this.meal?reach(this.meal,this.portion()):0
    if(this.state!=='feed')return 0
    return smooth(.25,.43,this.progress)*(1-smooth(.49,.83,this.progress))
  }
  get hasPrey(){
    if(!this.legacy)return !!this.meal&&inBill(this.meal,this.portion())
    // Archived v1/v2 films had just one kind of prey.
    return this.species==='egret' && this.state==='feed' &&
      (this.id==='shallows'?this.attempts%3!==2:Math.sin(this.phase+this.attempts*5)>.2) &&
      this.progress>.457 && this.progress<.972
  }
  get submerged(){return this.state==='dive' && this.y<-.33}
  get subject():Subject {
    const c=point(this)
    if(isNewBird(this.species)){
      const f=form(this.species,this.female)
      const center=f.height+(f.crown-f.height)*(this.state==='fly'?.026:.27*(1-this.feeding))
      c.y+=center*.001
      return {id:this.id,species:this.species,center:c,size:extent(f),hidden:this.submerged}
    }
    c.y+=this.species==='egret'?.316-this.feeding*.061:this.species==='cormorant'?.18:.054
    return {id:this.id,species:this.species,center:c,size:size[this.species],hidden:this.submerged}
  }
  private takeOff(back=false){
    if(this.bite&&this.hasPrey){
      if(this.state!=='alert')this.change('alert',.54)
      return
    }
    const to=point(this.home)
    if(!back) {
      const dx=this.rand(),dz=this.rand()-.5
      if(this.species==='cormorant'){
        const pool=channels[this.id]??channels.timber
        to.x=pool.x+dx-.5
        to.z=pool.z+dz*1.95
        to.y=pool.y
      }else{
        // Check room for the feeding run as well as a dry landing point.
        const wagtail=this.species==='wagtail'
        const rx=wagtail?.94:1.16
        const fits=(x:number,z:number)=>[-rx,-rx*.5,0,rx*.5,rx].every(d=>{
          const bed=ground(x,z+d)
          return bed>(wagtail?.014:-.105) && bed<.119
        })
        to.x+=wagtail?5+dx*3:11+dx*6
        to.z+=dz*10
        if(!wagtail && !fits(to.x,to.z)){
          // Search along the water margin before trying a short hop. A
          // flushed heron normally puts distance between itself and us.
          search:for(const radius of [14,11,9,7,5.4]){
            for(const delta of [0,.29,-.29,.59,-.59,.91,-.91,1.21,-1.21]){
              const a=dz*.43+delta
              const x=this.home.x+Math.cos(a)*radius,z=this.home.z+Math.sin(a)*radius
              if(fits(x,z)){to.x=x;to.z=z;break search}
            }
          }
        }
        if(!fits(to.x,to.z)){
          to.x=this.home.x+(wagtail?1.43:2.14)
          to.z=this.home.z+dz*(wagtail?1.45:2.6)
          if(!fits(to.x,to.z)){
            const p=wagtail?spit:egretStart
            to.x=p.x+1.25
            to.z=p.z
          }
        }
        to.y=ground(to.x,to.z)
      }
    }
    const seconds=.48+horizontal(this,to)/(this.species==='wagtail'?4.7:5.8)
    this.flight={from:point(this),to,seconds,rise:Math.min(3,.64+seconds*.8),returning:back}
    this.change('fly',seconds)
    this.flightCount++
  }
  private followFlight(){
    const f=this.flight!, t=this.progress
    const bob=this.species==='wagtail'?.16*Math.sin(4*PI*t):0
    const arc=Math.sin(PI*t)
    const d=t*.45+smooth(0,1,t)*.55
    this.x=mix(f.from.x,f.to.x,d)+arc*.5
    this.z=mix(f.from.z,f.to.z,d)+arc*.7
    this.y=mix(f.from.y,f.to.y,d)+arc*(f.rise+bob)
    this.turn(Math.atan2(f.to.x-f.from.x,f.to.z-f.from.z),.21)
    if(t>=1){
      this.flight=undefined
      this.away=!f.returning
      this.restAt=point(f.to)
      this.settle=this.away?10+this.rand()*6:8
      this.change(this.away && this.species==='cormorant'?'swim':'rest',3+this.rand()*4)
    }
  }
  protected turn(goal:number,speed=.09){this.yaw=angle(this.yaw+clamp(angle(goal-this.yaw),-speed,speed))}
  private move(speed:number,radius:number){
    if(this.z-this.restAt.z>radius)this.direction=-1
    if(this.z-this.restAt.z< -radius)this.direction=1
    this.turn((this.direction<0?PI:0)+.24*Math.sin(this.stride*.66+this.phase),this.species==='wagtail'?.32:.105)
    const step=speed*DT
    this.stride+=step*(this.species==='wagtail'?117:this.species==='egret'?22:6)
    this.z+=step*Math.cos(this.yaw)
    this.x+=step*(.24*Math.sin(this.yaw)-.3*(this.x-this.restAt.x))
  }
  step(player:Point,speed:number,clock:number) {
    if(this.staged&&isNewBird(this.species))return
    this.age+=DT
    if(this.state==='fly')return this.followFlight()
    this.settle=Math.max(0,this.settle-DT)
    const threshold=this.species==='egret'?5.6:this.species==='wagtail'?3.5:6.3
    const range=horizontal(this,player)
    // Gameplay distances in metres, independent of an actual reserve's
    // buffer zones. Slow footfalls carry less. A retreat after an alert
    // does not add pressure, even when it starts close to the bird.
    const withdrawing=range>this.lastRange+.0015
    this.lastRange=range
    const alarmRange=threshold*(.74+.26*smooth(.43,1.73,speed))
    if(this.away && this.settle<=0 && horizontal(this.home,player)>threshold+.3 && this.state!=='dive') {
      this.takeOff(true)
      return
    }
    if(!this.away && this.settle<=0 && this.state!=='dive' && !withdrawing && range<alarmRange && speed>.1){
      this.caution+=DT
      if(this.caution>.16 && this.state!=='alert')this.change('alert',1.25)
      if(this.caution>.48 || range<threshold*.64){
        this.caution=0
        this.takeOff()
        return
      }
    } else this.caution=Math.max(0,this.caution-DT*.6)

    const wagtail=this.species==='wagtail'
    if(this.state==='walk'){
      this.move(wagtail?.39:this.species==='cormorant'?.11:.15,wagtail?.85:1)
      if(this.habitat!=='perch')this.y=ground(this.x,this.z)
    }
    if(this.state==='swim' || this.state==='dive') {
      this.move(this.state==='dive'?.51:.24,2.6)
      const depth=this.state==='dive'?smooth(0,.14,this.progress)*(1-smooth(.87,1,this.progress)):0
      this.y=-.116-depth*.55+.006*Math.sin(clock*3.4+this.phase)
    }
    if(this.age<this.duration)return
    if(this.staged && !this.away){
      this.change(this.habitat==='perch'?'dry':'rest',60)
      return
    }
    if(this.habitat==='channel' || (this.away && this.species==='cormorant')){
      if(this.state==='swim') this.change('dive',5+this.rand()*5)
      else this.change('swim',3+this.rand()*4)
      return
    }
    if(this.habitat==='perch'){
      if(this.state==='dry')this.change('rest',7+this.rand()*10)
      else if(this.state==='rest' && !this.away && (this.rand()<.24 || (this.id==='north-log' && !this.flightCount)))this.takeOff()
      else this.change('dry',9+this.rand()*13)
      return
    }
    if(this.state==='walk' || (this.state==='rest' && this.rand()<.52)){
      this.change('feed',wagtail?.39:1.67)
    }else if(this.state==='feed'){
      this.change('rest',wagtail?.54+this.rand()*1.8:2.4+this.rand()*5)
    }else{
      if(this.rand()<.43)this.direction*=-1
      this.change('walk',wagtail?.47+this.rand()*.81:1.2+this.rand()*2.1)
    }
  }
}

// Passing cormorants cross the basin at a shallow angle in loose formation.
// Origins change between passes, outside the visible region. Even through
// binoculars these are the same articulated, photographable species.
class Passage extends Bird {
  constructor(private index:number,seed:number,private delay:number) {
    super('passage-'+index,'cormorant','sky',{x:0,y:0,z:0},seed)
    this.state='fly'
    this.position()
  }
  get progress(){return .5}
  private position(){
    const seconds=this.age+this.delay
    const pass=Math.floor((seconds+45)/90)
    const t=seconds-pass*90,sign=pass%2===0?1:-1
    const rank=Math.ceil(this.index/2)
    const side=this.index%2===0?-1:1
    const lag=rank*2.86+.61*Math.sin(this.phase+seconds*.44)
    const spread=side*rank*1.95
    const angle=sign>0?2.39:-.45
    const vx=Math.sin(angle),vz=Math.cos(angle)
    const speed=8.7+.55*Math.sin(pass)
    const forward=t*speed-lag
    this.x=-21+forward*vx+spread*vz+11*Math.sin(pass*1.73)
    this.z=-42+forward*vz-spread*vx+34*Math.sin(pass*2.87)
    this.y=8.72+.17*side*rank+.55*Math.sin(this.phase*.9)+.35*Math.sin(this.age+this.phase)
    this.yaw=angle
  }
  step(){
    this.age+=DT
    this.position()
  }
}

export function residents(seed:number) {
  const rand=random(seed)
  const list:Bird[]=[]
  function add(id:string,species:Species,h:Habitat,pos:Point,jitter=0){
    const p=point(pos)
    p.z+=(rand()-.5)*jitter
    if(h==='channel')p.y=-.116
    if(h==='shallows'||h==='mud')p.y=ground(p.x,p.z)
    list.push(new Bird(id,species,h,p,Math.trunc(rand()*2147483647)))
  }
  add('shallows','egret','shallows',egretStart,.54)
  add('timber','cormorant','perch',snags[0])
  add('mudflat','wagtail','mud',spit,.64)
  add('diver','cormorant','channel',channels.diver,4)
  add('far-pool','egret','shallows',trailPoint(-73,7.6),1)
  add('north-log','cormorant','perch',snags[1])
  add('north-bank','egret','shallows',trailPoint(30,8),.7)
  add('north-timber','cormorant','perch',snags[2])
  add('south-log','cormorant','perch',snags[3])
  add('reeds','egret','shallows',trailPoint(102,7.4),.9)
  add('reed-diver','cormorant','channel',channels['reed-diver'],5)
  const delay=seed===2481?.98:(rand()-.5)*7
  const n=seed===2481?7:4+Math.floor(rand()*5)
  for(let i=0;i<n;i++)list.push(new Passage(i,Math.floor(rand()*0x7ffffffe),delay))
  return list
}
