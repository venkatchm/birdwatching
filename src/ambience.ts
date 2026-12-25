import {preference} from './store'
import {clamp,distance} from './sim/math'
import {trailOffset} from './sim/land'
import type {Marsh} from './sim/marsh'
import {FieldVoices,voices,type Voice} from './sim/sounds'
import type {Bird} from './sim/birds'

type Sound=Voice|'grove'|'water'
type RecordPlayer={src:AudioBufferSourceNode,panner:StereoPannerNode,gain:GainNode}
const recordings=['water','grove',...Object.keys(voices)] as Sound[]
const trim:Record<Voice,number>={stilt:.51,nightHeron:.55,waterhen:.34,commonSand:.39,whistling:.38}

/** Only licensed, edited field recordings. All rates stay at 1.00.
 * The forest chorus is mixed background, independent of any single bird. */
export class Ambience{
  private context?:AudioContext
  private bus?:GainNode
  private output?:GainNode
  private ticket=0
  private buffers=new Map<Sound,AudioBuffer>()
  private water?:RecordPlayer
  private grove?:RecordPlayer
  private current?:{player:RecordPlayer,id:Voice,bird:Bird}
  private solo?:RecordPlayer
  private seen:FieldVoices
  private loading?:Promise<void>
  private last=-1
  private reading=false
  volume=clamp(Number(preference('ambience')??.65))
  unavailable=false
  constructor(private sim:Marsh){
    this.seen=new FieldVoices(sim)
    window.addEventListener('pointerup',this.listen)
    window.addEventListener('keydown',this.listen)
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)void this.context?.suspend()
      else if(this.context)this.listen()
    })
  }
  private listen=()=>{
    if(document.hidden || !this.volume || this.unavailable)return
    try{
      if(!this.context){
        const ctx=this.context=new AudioContext()
        this.output=ctx.createGain()
        this.output.connect(ctx.destination)
        this.bus=ctx.createGain()
        this.bus.gain.value=0
        this.bus.connect(this.output)
        this.loading=this.load(ctx).catch(()=>{this.unavailable=true})
      }
      if(this.context.state!=='running')void this.context.resume().catch(()=>{})
    }catch{this.unavailable=true}
  }
  private async load(ctx:AudioContext){
    const entries=await Promise.all(recordings.map(async id=>{
      const r=await fetch(import.meta.env.BASE_URL+'assets/sound/'+id+'.mp3')
      if(!r.ok)throw Error('Recording unavailable')
      return [id,await ctx.decodeAudioData(await r.arrayBuffer())] as const
    }))
    this.buffers=new Map(entries)
    this.water=this.play('water',.37,true)
    this.grove=this.play('grove',.27,true)
    this.level()
  }
  private play(id:Sound,volume:number,loop=false,solo=false){
    const ctx=this.context!
    const src=ctx.createBufferSource()
    src.buffer=this.buffers.get(id)!
    src.loop=loop
    const panner=ctx.createStereoPanner()
    const gain=ctx.createGain()
    gain.gain.value=volume
    src.connect(panner).connect(gain).connect(solo?this.output!:this.bus!)
    src.start()
    return {src,panner,gain}
  }
  private dispose(p:RecordPlayer){p.src.disconnect();p.panner.disconnect();p.gain.disconnect()}
  private level(){
    const node=this.bus
    if(!node)return
    const now=node.context.currentTime
    node.gain.setTargetAtTime(this.volume*(this.solo?.13:this.reading?.36:1),now,.17)
    this.solo?.gain.gain.setTargetAtTime(.61*this.volume,now,.045)
  }
  setVolume(volume:number){
    this.volume=clamp(volume)
    preference('ambience',String(this.volume))
    this.listen()
    this.level()
  }
  onPaper(reading:boolean){
    this.reading=reading
    if(!reading)this.stopPreview()
    this.level()
  }
  stopPreview(){
    this.ticket++
    const solo=this.solo
    if(!solo)return
    this.solo=undefined
    solo.src.stop()
    this.level()
  }
  async preview(id:Voice,ended:()=>void){
    if(!this.volume||this.unavailable)return false
    this.stopPreview()
    const ticket=this.ticket
    this.listen()
    await this.loading
    if(!this.reading||!this.context||!this.buffers.has(id)||this.ticket!==ticket)return false
    const solo=this.solo=this.play(id,.61*this.volume,false,true)
    this.level()
    solo.src.onended=()=>{
      this.dispose(solo)
      if(this.solo===solo)this.solo=undefined
      this.level()
      ended()
    }
    return true
  }
  update(){
    const ctx=this.context
    if(!ctx||!this.water||!this.grove||!this.volume||ctx.state!=='running')return
    const now=ctx.currentTime
    if(now-this.last<.097)return
    this.last=now
    const p=this.sim.player
    const edge=trailOffset(p.x,p.z)
    const wood=p.z>26&&p.z<65||p.z< -66
    const outdoor=.21+.049*Math.cos(p.z*.23)
    this.water.panner.pan.setTargetAtTime(.29*Math.sin(Math.PI/2-p.yaw),now,.23)
    this.grove.panner.pan.setTargetAtTime(-.49*Math.sin(Math.PI/2-p.yaw),now,.23)
    this.water.gain.gain.setTargetAtTime(.46+edge*.083,now,.39)
    this.grove.gain.gain.setTargetAtTime((wood?.424:outdoor)-edge*.035,now,.58)
    if(!this.current){
      const cue=this.seen.sample()
      if(!cue)return
      const player=this.play(cue.id,0)
      this.current={player,...cue}
      player.src.onended=()=>{
        this.dispose(player)
        if(this.current?.player===player)this.current=undefined
      }
    }
    const {bird,player,id}=this.current
    const rel=Math.atan2(bird.x-p.x,bird.z-p.z)-p.yaw
    const gain=trim[id]*clamp((32-distance(bird,p))/19)
    player.panner.pan.setTargetAtTime(.79*Math.sin(rel),now,.137)
    player.gain.gain.setTargetAtTime(gain,now,.071)
  }
}
