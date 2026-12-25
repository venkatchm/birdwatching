import './ui/field.css'
import './ui/paper.css'
import { clockText } from './fieldGuide'
import { Ambience } from './ambience'
import { Marsh } from './sim/marsh'
import { RAD } from './sim/math'
import { LocalJournal, preference } from './store'
import { World } from './render/world'
import { initialQuality,retinaPhone } from './render/resolution'
import { Controls } from './ui/controls'
import { shell } from './ui/shell'
import { el, Paper } from './ui/paper'
import { settings } from './ui/notebook'
import { trailNotes } from './ui/route'
import { lookout,viewName,visit } from './sim/route'
import { icon } from './ui/icons'

const params=new URLSearchParams(location.search)
const developer=params.has('dev')
const seed=Number((developer&&params.get('seed'))||preference('visit')||2481)
const sim=new Marsh(seed)
const stride=preference('stride')
sim.act({type:'stride',enabled:stride===null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : stride==='on'})
const sound=new Ambience(sim)
const coarse=matchMedia('(pointer:coarse)').matches
const phone=retinaPhone(coarse)
let quality=initialQuality(preference('quality'),coarse,phone)
let world:World
let controls:Controls
let capture=false,ready=false,frozen=false,carry=0,was=0,feedback=0
let toastTimer=0
const openingTip='Turn left for the tree line or open the trail map to visit Long Pool.'
let invitation=!developer&&!params.has('walk'),watching=false
const app=el('app')
app.innerHTML=shell
const canvas=el<HTMLCanvasElement>('scene')
const db=new LocalJournal()
const paper=new Paper(db,()=>{controls.stop();sound.onPaper(true)},()=>{was=performance.now();sound.onPaper(false)},toast,sound,
  {seed,pool:()=>visit(sim,'rising',world.aspect)})
void paper.sync().catch(()=>{})
const compass=el('scale')
const bearings=['N','NE','E','SE','S','SW','W','NW']
compass.innerHTML=Array.from({length:109},(_,i)=>{
  const angle=(i-54)*5
  const label=angle%45===0?bearings[(angle/45+8)%8]:''
  return `<span style="left:${angle*2.85}px" class="${label?'':angle%15===0?'major':'minor'}">${label}</span>`
}).join('')

function toast(message:string){
  const t=el('toast')
  t.textContent=message
  t.hidden=false
  clearTimeout(toastTimer)
  toastTimer=window.setTimeout(()=>t.hidden=true,4300)
}
const ui={
  field:el('field'),marks:document.querySelector<HTMLElement>('.lensMarks')!,mask:el('vignette'),
  hour:el('hour'),tools:el('optical-tools'),zone:el('zone'),mode:el('fmode'),optics:el('optics'),
  zoom:el<HTMLInputElement>('zoom'),focus:el<HTMLInputElement>('focus'),focusRow:el('focus-range'),
  focusLabel:el('focus-value'),mag:el('mag'),angle:el('vfov'),auto:el('autofocus')
}
function label(h:HTMLElement,s:string){if(h.textContent!==s)h.textContent=s}
function hud(){
  const m=sim
  label(ui.hour,clockText(m.seconds))
  label(ui.zone,viewName(m.player))
  if(ui.mask.hidden===m.binoculars){
    ui.field.classList.toggle('in-optics',m.binoculars)
    ui.mask.hidden=ui.marks.hidden=ui.tools.hidden=!m.binoculars
    ui.optics.setAttribute('aria-pressed',String(m.binoculars))
    ui.optics.querySelector('span')!.textContent=m.binoculars?'Lower':'Binoculars'
  }
  if(m.binoculars){
    label(ui.mag,m.power.toFixed(1)+'×')
    label(ui.angle,(sim.lens(world.aspect).fov/RAD).toFixed(1)+'°')
    if(document.activeElement!==ui.zoom)ui.zoom.value=String(m.zoom)
    ui.focusRow.hidden=m.auto
    if(ui.auto.getAttribute('aria-pressed')!==String(m.auto))ui.auto.setAttribute('aria-pressed',String(m.auto))
    label(ui.mode,m.auto?'AF':'MF')
    if(!m.auto){
      label(ui.focusLabel,m.focus.toFixed(1)+' m')
      if(document.activeElement!==ui.focus)ui.focus.value=String(100*Math.log(m.focus/1.5)/Math.log(100/1.5))
    }
  } else{
    const x=-m.player.yaw/RAD*2.85
    const value='translateX('+x.toFixed(1)+'px)'
    if(compass.style.transform!==value)compass.style.transform=value
  }
}
function busy(){return !ready||paper.open||capture}
function optics(){
  if(busy())return
  sim.act({type:'optics',on:!sim.binoculars,aspect:world.aspect})
  canvas.focus({preventScroll:true})
  hud()
}
function dismiss(){
  if(paper.open)paper.dismiss()
  else if(sim.binoculars)optics()
}
function options(){
  if(busy())return
  settings(paper,world,sound,quality,q=>{quality=q;preference('quality',q);world.resize(q)})
}
function trail(){
  if(paper.kind==='trail')paper.dismiss()
  else if(!busy())trailNotes(paper,sim)
}
function journal(){
  if(paper.kind==='journal'||paper.kind==='guide'||paper.kind==='story')paper.dismiss()
  else if(paper.kind==='review')paper.requestAfterSave()
  else if(!busy())void paper.journal()
}
async function shutter(){
  if(busy())return
  invitation=false
  capture=true
  controls.stop()
  const flash=el('flash')
  flash.classList.remove('blink')
  requestAnimationFrame(()=>flash.classList.add('blink'))
  try{
    const {target,buffer,group,thumbnail}=await world.capture()
    if(!target){
      const blurred=sim.frame(world.aspect,true).length>0&&!sim.auto && sim.binoculars
      toast(blurred?'The bird is out of focus. Try autofocus or adjust the distance.':'No clear subject. Centre a bird and try the binoculars.')
      return
    }
    const bird=sim.birds.find(b=>b.id===target.id)!
    const photo={
      key:sim.seed+'/'+target.id,subject:target.species,taken:Date.now(),seconds:sim.seconds,
      female:bird.female,
      food:bird.hasPrey?bird.meal?.kind:undefined,
      framing:{u:target.u,v:target.v,group:group&&target.extent<.45?target.extent:undefined,thumbnail},
      at:viewName(sim.player),range:target.range,power:sim.power,behavior:bird.hasPrey?'catch':bird.state,image:buffer.toDataURL('image/jpeg',.91)
    }
    el('toast').hidden=true
    paper.review(photo)
  }catch(e){
    console.error(e)
    toast('Couldn’t capture this frame. Try again when the scene is ready.')
  }finally{capture=false;was=performance.now()}
}
function events(){
  controls=new Controls(sim,canvas,{busy,shutter,optics,journal,trail,settings:options,dismiss,
    moved(){},tip:toast,aspect:()=>world.aspect,time:()=>performance.now()})
  ui.optics.onclick=optics
  el('open-journal').onclick=journal
  el('settings').onclick=options
  el('trail').onclick=trail
  el('shoot').onclick=shutter
  ui.auto.onclick=()=>{
    sim.act({type:'focus',value:sim.auto?sim.focus:null})
    canvas.focus({preventScroll:true})
    hud()
  }
  ui.zoom.oninput=()=>sim.act({type:'zoom',value:Number(ui.zoom.value)})
  el('zoom-in').onclick=()=>{controls.zoom(.5);canvas.focus()}
  el('zoom-out').onclick=()=>{controls.zoom(-.5);canvas.focus()}
  ui.focus.oninput=()=>sim.act({type:'focus',value:1.5*Math.pow(100/1.5,Number(ui.focus.value)/100)})
  for(const slider of [ui.zoom,ui.focus])slider.addEventListener('change',()=>canvas.focus({preventScroll:true}))
  document.addEventListener('visibilitychange',()=>{was=performance.now()})
}

function render(){
  const now=performance.now()
  const elapsed=Math.max(0,now-was)/1000
  const dt=Math.min(.12,elapsed)
  was=now
  if(busy()||document.hidden)return
  if(!frozen){
    if(phone)world.sampleFrame(elapsed)
    controls.poll(dt)
    carry+=dt*30
    const ticks=Math.floor(carry)
    world.motion.advance(ticks)
    carry-=ticks
    const arriving=sim.rising.age>=0&&sim.rising.age<.32
    if(arriving&&!watching&&!sim.binoculars&&!developer){
      toast('Long Pool · Watch the bare branch to the left. Keep the whole pool in view.')
      watching=true
      invitation=false
    }
    if(sim.rising.age<0)watching=false
    const message=el('toast')
    if(invitation||(!message.hidden&&message.textContent===openingTip)){
      if(sim.steps>=2||lookout(sim.player)?.id!=='start'){
        invitation=false
        if(message.textContent===openingTip)message.hidden=true
      }else if(invitation&&sim.tick>190&&!sim.binoculars&&message.hidden){
        invitation=false
        toast(openingTip)
      }
    }
    // The flock responds to the harrier. Only warn of a close approach
    // when the visitor is actually moving near an alert bird.
    if(ticks && now-feedback>5600 && sim.speed>.34 && sim.birds.some(b=>b.state==='alert'&&
        Math.hypot(b.x-sim.player.x,b.z-sim.player.z)<9 && !(sim.rising.age>11&&sim.rising.age<20&&b.habitat==='flats'))){
      feedback=now
      toast('A bird is on alert. Pause here and give it room.')
    }
  }
  hud()
  sound.update()
  world.draw(frozen?1:carry)
}
async function start(){
  world=new World(canvas,sim,quality,phone)
  if(world.aspect<.75)sim.act({type:'arrive',aspect:world.aspect})
  visit(sim,params.get('walk'),world.aspect)
  await world.ready()
  events()
  if(developer){
    const {tools}=await import('./ui/developer')
    tools(world,paper,controls,value=>{frozen=value;carry=0;was=performance.now()},params)
  }
  hud()
  ready=true
  el('loading').remove()
  canvas.focus({preventScroll:true})
  was=performance.now()
  world.engine.runRenderLoop(render)
  app.dataset.ready='true'
}
start().catch(err=>{
  console.error(err)
  el('loading').innerHTML=`<section class="load-error"><h2>The marsh couldn’t open</h2><p>Check that WebGL 2 and graphics acceleration are enabled, then reload.</p><button onclick="location.reload()">Try again ${icon('arrow',18)}</button></section>`
})
