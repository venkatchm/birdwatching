import { clamp } from '../sim/math'
import type { Marsh } from '../sim/marsh'
import { project } from '../sim/optics'

interface InputEvents {
  busy:()=>boolean
  shutter:()=>void
  optics:()=>void
  journal:()=>void
  trail:()=>void
  settings:()=>void
  dismiss:()=>void
  moved:()=>void
  tip:(text:string)=>void
  aspect:()=>number
  time:()=>number
}
const typing=(el:EventTarget|null)=>el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement||el instanceof HTMLSelectElement

export class Controls {
  private keys=new Set<string>()
  private touch={x:0,y:0}
  private pointer=-1
  private pos={x:0,y:0}
  private press={x:0,y:0}
  private distance=0
  private lastTap=0
  private lastWalk=''
  private fingers=new Map<number,{x:number,y:number}>()
  private pinch=0
  private joystick:HTMLElement
  constructor(private m:Marsh,private canvas:HTMLCanvasElement,private ev:InputEvents){
    this.joystick=document.getElementById('stick')!
    window.addEventListener('keydown',this.key)
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.stop())
    document.addEventListener('visibilitychange',()=>this.stop())
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if(ev.busy())return
      if(!m.binoculars){
        if(e.deltaY<0)ev.optics()
      } else if(e.shiftKey)this.manualFocus(e.deltaY*.002)
      else this.zoom(-clamp(e.deltaY*.008,-1,1))
    },{passive:false})
    canvas.addEventListener('pointerdown',this.down)
    canvas.addEventListener('pointermove',this.move)
    canvas.addEventListener('pointerup',this.up)
    canvas.addEventListener('pointercancel',this.cancel)
    canvas.addEventListener('lostpointercapture',this.cancel)
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    const stick=this.joystick
    stick.addEventListener('pointerdown',e=>{
      stick.setPointerCapture(e.pointerId)
      stick.classList.add('active')
      this.steer(e)
    })
    stick.addEventListener('pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))this.steer(e)})
    stick.addEventListener('lostpointercapture',()=>this.unstick())
  }
  private key=(e:KeyboardEvent)=>{
    if(e.code==='Escape'){
      e.preventDefault()
      if(!e.repeat)this.ev.dismiss()
      return
    }
    if(typing(e.target) || e.altKey || e.ctrlKey || e.metaKey)return
    if(e.code==='KeyJ' && !e.repeat){this.ev.journal();return}
    if(e.code==='KeyM' && !e.repeat){this.ev.trail();return}
    if(this.ev.busy())return
    if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
      e.preventDefault();this.keys.add(e.code)
    }
    if(e.code==='Space' && !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))){
      e.preventDefault()
      if(!e.repeat)this.ev.shutter()
    }
    if(e.code==='KeyB'&&!e.repeat)this.ev.optics()
    if(e.code==='KeyP'&&!e.repeat)this.ev.shutter()
    if(e.code==='KeyH'&&!e.repeat)this.ev.settings()
    if(!this.m.binoculars)return
    if(['Equal','NumpadAdd'].includes(e.code))this.zoom(.5)
    if(['Minus','NumpadSubtract'].includes(e.code))this.zoom(-.5)
    if(e.code==='BracketLeft')this.manualFocus(-.07)
    if(e.code==='BracketRight')this.manualFocus(.07)
    if(e.code==='KeyF'&&!e.repeat)this.m.act({type:'focus',value:null})
  }
  zoom(delta:number){
    this.m.act({type:'zoom',value:Math.round((this.m.zoom+delta)*10)/10})
  }
  manualFocus(delta:number){this.m.act({type:'focus',value:this.m.focus*Math.exp(delta)})}
  private down=(e:PointerEvent)=>{
    if(this.ev.busy())return
    if(e.button===2){e.preventDefault();this.ev.optics();return}
    this.canvas.focus({preventScroll:true})
    this.canvas.setPointerCapture(e.pointerId)
    this.canvas.classList.add('dragging')
    this.fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(this.fingers.size===2){
      this.distance=99
      this.pinch=this.span()
    }else if(this.fingers.size===1){
      this.pointer=e.pointerId
      this.press=this.pos={x:e.clientX,y:e.clientY};this.distance=0
    }
  }
  private span(){
    const [a,b]=this.fingers.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  private move=(e:PointerEvent)=>{
    if(this.ev.busy()||!this.fingers.has(e.pointerId))return
    this.fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(this.fingers.size>1){
      const gap=this.span()
      if(this.m.binoculars)this.m.act({type:'zoom',value:this.m.zoom*gap/this.pinch})
      else if(gap>this.pinch+12)this.ev.optics()
      if(this.m.binoculars)this.pinch=gap
      return
    }
    if(e.pointerId!==this.pointer)return
    this.distance=Math.max(this.distance,Math.hypot(e.clientX-this.press.x,e.clientY-this.press.y))
    if(this.distance<3)return
    // A drag as the binoculars lower should cover the same ground as
    // a normal drag, independent of the current optical transition frame.
    const {fov,power}=this.m.lens(this.ev.aspect())
    const span=this.m.binoculars?fov:2*Math.atan(Math.tan(fov*.5)*power)
    const factor=span/this.canvas.clientHeight
    const x=(e.clientX-this.pos.x)*factor,y=(e.clientY-this.pos.y)*factor
    this.m.act({type:'look',yaw:-x*1.16/Math.max(.4,Math.cos(this.m.player.pitch)),pitch:y*1.12})
    this.pos={x:e.clientX,y:e.clientY}
    this.ev.moved()
  }
  private up=(e:PointerEvent)=>{
    if(this.pointer===e.pointerId && this.distance<6 && !this.ev.busy()){
      // A click or tap centres a direction. Only a small visible angular
      // neighbourhood is eligible for aiming help, never a name overlay.
      const aspect=this.ev.aspect(),lens=this.m.lens(aspect)
      const box=this.canvas.getBoundingClientRect()
      const u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height
      let du=u-.5,dv=v-.5
      let gap=.06
      for(const b of this.m.assist(aspect)){
        const centre=project(lens,b.center)
        const d=Math.hypot((centre.u-u)*aspect,centre.v-v)
        if(d<gap){du=centre.u-.5;dv=centre.v-.5;gap=d}
      }
      const h=2*Math.tan(.5*lens.fov),p=lens.pitch
      const front=Math.cos(p)+dv*h*Math.sin(p)
      this.m.act({type:'look',yaw:Math.atan2(du*h*aspect,front),
        pitch:Math.atan2(Math.sin(p)-dv*h*Math.cos(p),Math.hypot(front,du*h*aspect))-p})
      const now=this.ev.time()
      if(now-this.lastTap<325 && this.lastTap>0){this.ev.optics();this.lastTap=0}
      else this.lastTap=now
    }
    this.cancel(e)
  }
  private cancel=(e:PointerEvent)=>{
    this.fingers.delete(e.pointerId)
    if(this.pointer===e.pointerId)this.pointer=-1
    if(!this.fingers.size)this.canvas.classList.remove('dragging')
    else {
      const [id,p]=this.fingers.entries().next().value!
      this.pointer=id;this.pos=p;this.distance=99
    }
  }
  private steer(e:PointerEvent){
    const r=this.joystick.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const radius=r.width*.36,d=Math.max(radius,Math.hypot(x,y))
    this.touch={x:x/d,y:y/d}
    this.joystick.style.setProperty('--x',x/d*radius+'px')
    this.joystick.style.setProperty('--y',y/d*radius+'px')
  }
  private unstick(){
    this.touch={x:0,y:0}
    this.joystick.removeAttribute('style')
    this.joystick.classList.remove('active')
  }
  stop(){
    this.keys.clear();this.unstick()
    this.fingers.clear();this.pointer=-1
    this.canvas.classList.remove('dragging')
    this.lastWalk=''
    this.m.act({type:'walk',forward:0,right:0})
  }
  poll(dt:number){
    const has=(k:string)=>Number(this.keys.has(k))
    const forward=has('KeyW')-has('KeyS')-this.touch.y
    const right=has('KeyD')-has('KeyA')+this.touch.x
    const quiet=!!(has('ShiftLeft')||has('ShiftRight'))
    const key=[forward,right,quiet].join()
    if(key!==this.lastWalk){
      this.m.act({type:'walk',forward,right,quiet})
      this.lastWalk=key
      if(forward||right)this.ev.moved()
    }
    const rate=dt*(quiet?.58:1.64)/(this.m.binoculars?this.m.power:1)
    const yaw=(has('ArrowRight')-has('ArrowLeft'))*rate,pitch=(has('ArrowUp')-has('ArrowDown'))*rate*.72
    if(yaw||pitch){
      this.m.act({type:'look',yaw,pitch})
      this.ev.moved()
    }
  }
}
