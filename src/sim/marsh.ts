import { Rising } from './rising'
import { rafts } from './rafts'
import { behindRushes } from './rushes'
import { assemble,westernRafts } from './colony'
import { crossings } from './crossings'
import { treeBirds } from './perches'
import { isNewBird } from './fauna'
import { Bird, DT, point, residents } from './birds'
import { ground, startZ, trailPoint, trailX } from './land'
import { angle, clamp, horizontal, mix, RAD, type Box, type Point } from './math'
import { candidates, type Lens, type Species } from './optics'
import type { Food } from './feeding'

export type Weather='haze'|'sunny'|'mist'
export type Action=
  | {type:'walk',forward:number,right:number,quiet?:boolean}
  | {type:'stride',enabled:boolean}
  | {type:'look',yaw:number,pitch:number}
  | {type:'view',x:number,z:number,yaw:number,pitch:number}
  | {type:'optics',on:boolean,aspect:number}
  | {type:'zoom',value:number}
  | {type:'focus',value:number|null}
  | {type:'clock',seconds:number,rate:number}
  | {type:'weather',value:Weather}
  | {type:'stage',species:Species,blocked:boolean,range?:number}
  | {type:'arrive',aspect?:number}
  | {type:'photo',aspect:number,visible?:string[]}
export type WorldEvent={tick:number,type:'state'|'photo'|'catch'|'weather'|'stage'|'arrive'|'rising',detail:string,food?:Food}
export type Trace={version:1|2|3|4|5,seed:number,ticks:number,actions:{tick:number,action:Action}[],events:WorldEvent[]}

export const dawn=6*3600+42*60
// Standardise exported measurements across JS engines. For example, the
// last bit of Math.sin can differ in Chrome and Node. Keep physics, actions
// and events at their original precision. Normalise -0 for JSON round trips.
const measure=(value:number)=>0+Math.round(value*1e8)/1e8
const pose=(p: Point & {yaw:number})=>({x:measure(p.x),y:measure(p.y),z:measure(p.z),yaw:measure(p.yaw)})

// Portrait frames a slightly more southerly view, keeping both the
// sun and the first shallows in the narrow horizontal field of view.
const startView=(aspect=1.6)=>({...trailPoint(startZ),y:ground(trailX(startZ),startZ)+1.55,
  yaw:(93+7.6*clamp((.75-aspect)/.25))*RAD,pitch:-.147})
export class Marsh {
  tick=0
  player=startView()
  birds:Bird[]
  solids:Box[]=[]
  weather:Weather='haze'
  binoculars=false
  power=1
  zoom=6
  focus=7
  auto=true
  speed=0
  seconds=dawn
  rate=1
  steps=0
  strideEnabled=false
  private rise=0
  private move={forward:0,right:0,quiet:false}
  private aim?:{yaw:number,pitch:number}
  private readonly recording:Trace

  rising=new Rising()
  private visiting=true
  private steer?:ReturnType<typeof rafts>
  constructor(readonly seed=2481,readonly edition:Trace['version']=5){
    this.birds=this.populate()
    this.recording={version:edition,seed,ticks:0,actions:[],events:[]}
  }
  private populate(){
    const birds=residents(this.seed)
    this.visiting=this.edition>=2
    this.rising=new Rising()
    if(this.visiting){
      birds.push(...assemble(this.seed,this.rising))
      if(this.edition>=4)birds.push(...treeBirds(this.seed,this.edition>=5),...westernRafts(this.seed,this.rising),...crossings(this.seed))
      this.steer=rafts(birds)
      this.steer(true)
    }
    if(this.edition<3)for(const b of birds)b.legacy=true
    return birds
  }
  trace():Trace{return {...this.recording,ticks:this.tick}}
  snapshot(){
    return {tick:this.tick,player:{...pose(this.player),pitch:measure(this.player.pitch)},weather:this.weather,seconds:measure(this.seconds),
      birds:this.birds.map(b=>({...pose(b),id:b.id,species:b.species,state:b.state,...(b.female?{female:true}:{}),
        ...(b.hasPrey&&b.meal?{food:b.meal.kind}:{})})),
      binoculars:this.binoculars,power:measure(this.power),focus:measure(this.focus),auto:this.auto}
  }
  lens(aspect:number):Lens {
    const tanHalf=clamp(Math.max(.33/aspect,.465/Math.min(1,aspect**.54)),.465,.9)
    const {yaw,pitch}=this.player
    return {at:point(this.player),yaw,pitch,aspect,fov:2*Math.atan(tanHalf/this.power),power:this.power,focus:this.focus}
  }
  frame(aspect:number,ignoreFocus=false) {
    return candidates(this.lens(aspect),this.birds.map(b=>b.subject),this.solids,ignoreFocus)
  }
  assist(aspect:number) {
    // A retreating rail or bittern can still be photographed through a gap.
    // Don't use its hidden position to steer the camera or pull focus.
    return this.frame(aspect,true).filter(candidate=>{
      const bird=this.birds.find(b=>b.id===candidate.id)!
      if(bird.habitat==='cover'&&horizontal(bird,bird.home)>=.5)return false
      return !this.visiting||!behindRushes(this.player,candidate.center)
    })
  }
  private log(type:WorldEvent['type'],detail:string){
    this.recording.events.push({tick:this.tick,type,detail})
  }
  private stage(a:Extract<Action,{type:'stage'}>){
    this.arrive()
    const range=clamp(a.range??6,2,50)
    const position={x:this.player.x+range,y:0,z:this.player.z}
    const habitat=a.species==='wagtail'?'mud':a.species==='egret'?'shallows':'perch'
    position.y=habitat==='perch'?1:Math.max(habitat==='mud'?.067:-.033,ground(position.x,position.z))
    this.visiting=false
    if(isNewBird(a.species))position.y=Math.max(.014,ground(position.x,position.z))
    this.birds=[new Bird('study-'+a.species,a.species,habitat,position,this.seed,true)]
    this.birds[0].legacy=this.edition<3
    if(isNewBird(a.species)){
      const b=this.birds[0]
      b.state='rest'
      b.duration=Infinity
      b.yaw=-.4
    }
    if(a.blocked){
      const x=this.player.x+range/2
      this.solids=[{min:{x:x-.12,y:-.4,z:this.player.z-1.6},max:{x:x+.12,y:2.7,z:this.player.z+1.6}}]
    }
    Object.assign(this.player,this.aimAt(this.birds[0].subject.center))
    this.focus=range
    this.log('stage',a.species+(a.blocked?' blocked':' clear'))
  }
  private arrive(aspect?:number){
    this.player=startView(aspect)
    this.birds=this.populate()
    this.solids=[]
    this.move={forward:0,right:0,quiet:false}
    this.binoculars=false
    this.power=1
    this.zoom=6
    this.auto=true
    this.focus=7
    this.speed=this.steps=this.rise=0
    this.aim=undefined
  }
  private aimAt(p:Point){
    return {yaw:Math.atan2(p.x-this.player.x,p.z-this.player.z),
      pitch:Math.atan2(p.y-this.player.y,horizontal(this.player,p))}
  }
  act(a:Action) {
    this.recording.actions.push({tick:this.tick,action:{...a}})
    switch(a.type) {
      case 'walk': this.move={forward:a.forward,right:a.right,quiet:a.quiet??false};break
      case 'stride': this.strideEnabled=a.enabled;break
      case 'look':
        this.aim=undefined
        this.player.yaw=angle(this.player.yaw+a.yaw)
        this.player.pitch=clamp(this.player.pitch+a.pitch,-1.42,1.37)
        break
      case 'view':
        this.aim=undefined
        this.player={x:a.x,z:a.z,y:ground(a.x,a.z)+1.55,yaw:a.yaw,pitch:a.pitch}
        break
      case 'optics':{
        this.aim=undefined
        if(a.on && !this.binoculars){
          // A small lift correction helps keep what was already near the
          // centre of the view in the much narrower field of binoculars.
          const b=this.assist(a.aspect)[0]
          if(b && Math.hypot((b.u-.5)*a.aspect,b.v-.5)<.22){
            this.aim=this.aimAt(b.center)
            if(this.auto)this.focus=b.range
          }
        }
        this.binoculars=a.on
        break
      }
      case 'zoom': this.zoom=clamp(a.value,3,12);break
      case 'focus': this.auto=a.value===null
        if(a.value!==null)this.focus=clamp(a.value,1.5,100)
        break
      case 'clock': this.seconds=a.seconds;this.rate=clamp(a.rate,0,16);break
      case 'weather': this.weather=a.value;this.log('weather',a.value);break
      case 'stage': this.stage(a);break
      case 'arrive': this.arrive(a.aspect);this.log('arrive','walk');break
      case 'photo':{
        const bird=this.frame(a.aspect).find(b=>!a.visible||a.visible.includes(b.id))
        this.log('photo',bird?.id??'miss')
        return bird
      }
    }
  }
  advance(ticks:number) {
    for(let i=0;i<ticks;i++){
      this.tick++
      this.seconds+=DT*this.rate
      const target=this.binoculars?this.zoom:1
      this.power=mix(this.power,target,.29)
      if(Math.abs(target-this.power)<.001)this.power=target
      const p=this.player
      if(this.aim){
        p.yaw+=angle(this.aim.yaw-p.yaw)*.36
        p.pitch=mix(p.pitch,this.aim.pitch,.36)
        if(Math.abs(target-this.power)<.01)this.aim=undefined
      }
      const {forward,right,quiet}=this.move
      const d=DT*(this.binoculars?.46:quiet?.65:1.89)/Math.max(1,Math.hypot(forward,right))
      const dx=d*(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*right)
      const dz=d*(Math.cos(p.yaw)*forward-Math.sin(p.yaw)*right)
      const old=point(p)
      if(dx || dz){
        const x=p.x+dx,z=clamp(p.z+dz,-138,138)
        const offset=x-trailX(z)
        p.x=x
        p.z=z
        if(Math.abs(offset)>1.38){
          // Project onto the actual curved bank. Clamping X alone creates
          // unnatural stops or accelerations on the angled sections.
          const side=Math.sign(offset)*1.38
          for(let j=0;j<2;j++){
            const slope=(trailX(p.z+.01)-trailX(p.z-.01))*50
            const correction=(x-trailX(p.z)-side)*slope+(z-p.z)
            p.z=clamp(p.z+correction/(1+slope*slope),-138,138)
          }
          p.x=trailX(p.z)+side
        }
      }
      this.speed=horizontal(old,p)/DT
      this.steps+=this.speed*DT
      // A small vertical rise with each 78 cm step. Stop it when the
      // observer braces to look through the binoculars.
      const rise=this.strideEnabled && !this.binoculars ? .014*clamp(this.speed/1.8) : 0
      this.rise=mix(this.rise,rise,.36)
      if(this.rise<1e-6)this.rise=0
      p.y=ground(p.x,p.z)+1.55+this.rise*Math.sin(this.steps*Math.PI*2/.78)
      if(this.visiting){
        const phase=this.rising.phase
        this.rising.step(p)
        if(this.rising.phase!==phase)this.log('rising',this.rising.phase)
      }
      for(const b of this.birds){
        const before=b.state,caught=b.hasPrey
        b.step(p,this.speed,this.tick*DT)
        if(before!==b.state)this.log('state',b.id+' '+b.state)
        if(!caught&&b.hasPrey){
          if(b.meal)this.recording.events.push({type:'catch',detail:b.id,tick:this.tick,food:b.meal.kind})
          else this.log('catch',b.id)
        }
      }
      if(this.visiting)this.steer?.()
      if(this.auto && this.binoculars) {
        const bird=this.assist(1)[0]
        if(bird)this.focus=mix(this.focus,bird.range,.27)
      }
    }
  }
}

export function replay(trace:Trace) {
  if(![1,2,3,4,5].includes(trace.version))throw Error('Unknown replay version')
  const m=new Marsh(trace.seed,trace.version)
  for(const entry of trace.actions){
    if(entry.tick<m.tick||entry.tick>trace.ticks)throw Error('Invalid replay step')
    m.advance(entry.tick-m.tick)
    m.act(entry.action)
  }
  m.advance(trace.ticks-m.tick)
  return m
}
