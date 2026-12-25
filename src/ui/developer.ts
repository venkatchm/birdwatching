import type { World } from '../render/world'
import type { Controls } from './controls'
import { close,el, type Paper } from './paper'
import { type Action,type Weather } from '../sim/marsh'
import { species,type Species } from '../sim/optics'
import { stops,visit } from '../sim/route'
import { guide } from '../fieldGuide'
import { RAD } from '../sim/math'

export function tools(world:World,paper:Paper,controls:Controls,freeze:(v:boolean)=>void,params:URLSearchParams){
  const m=world.sim
  let paused=false
  const hook={
    pause(v=true){paused=v;freeze(v)},
    step(ticks=1){m.advance(ticks);world.draw()},
    act(a:Action){return m.act(a)},
    snapshot:()=>m.snapshot(),
    subjects:()=>m.birds.map(b=>b.subject),
    passage:()=>({age:m.rising.age,phase:m.rising.phase,circuits:m.rising.circuits}),
    trace:()=>m.trace(),
    frame:()=>m.frame(world.aspect),
    capture:async()=>{
      const {target,visible,counts}=await world.capture()
      const pixels=Object.fromEntries(m.birds.map((bird,i)=>[bird.id,counts[i+1]]))
      return {target,visible,pixels}
    },
    resolution:()=>world.resolution,
    modelStats:()=>world.modelStats(),
    stage(species:Species,blocked=false,range=6){
      controls.stop();m.act({type:'stage',species,blocked,range})
      world.draw()
    }
  }
  Object.assign(window,{marsh:hook})
  if(params.has('pause'))hook.pause()
  if(params.has('yaw'))m.act({type:'look',yaw:Number(params.get('yaw')),pitch:Number(params.get('pitch'))})
  if(params.has('bin'))m.act({type:'optics',on:true,aspect:world.aspect})
  if(params.has('tick'))hook.step(Number(params.get('tick')))
  const btn=document.createElement('button')
  btn.id='dev'
  btn.textContent='Dev'
  btn.title='Developer controls'
  btn.onclick=show
  if(!params.has('hideDev'))el('field').append(btn)
  function show(){
    const {x,z,yaw,pitch}=m.player
    paper.show('dev',`${close}<div class="sheet">
      <div class="overline">Seed ${m.seed} · Tick ${m.tick}</div><h2 id="dialog-title" tabindex="-1">Encounter lab</h2>
      <form id="lab">
        <label>Species<select name="species">${species.map(id=>`<option value="${id}">${guide[id].name}</option>`).join('')}</select></label>
        <label>Range in m<input type="number" name="range" value="6" min="2" max="50" step="0.1"></label>
        <button type="button" class="line-button" data-act="show">Clear encounter</button>
        <button type="button" class="line-button" data-act="block">Obscured encounter</button>
        <label>Trail stop<select name="place">${stops.map(s=>`<option value="${s.id}" ${s.id==='rising'?'selected':''}>${s.title}</option>`).join('')}</select></label>
        <label>Seconds after arrival<input type="number" name="elapsed" value="0" min="0" max="300" step=".1"></label>
        <button type="button" class="line-button" data-act="scenario">Load stop</button>
        <button type="button" class="line-button" data-act="wave">Freeze mid-flight</button>
        <label>Player X<input type="number" step=".01" name="x" value="${x.toFixed(2)}"></label>
        <label>Player Z<input type="number" step=".01" name="z" value="${z.toFixed(2)}"></label>
        <label>Heading °<input type="number" step=".01" name="yaw" value="${(yaw/RAD).toFixed(2)}"></label>
        <label>Pitch °<input type="number" step=".01" name="pitch" value="${(pitch/RAD).toFixed(2)}"></label>
        <label>Weather<select name="weather">${(['haze','mist','sunny'] as const).map(w=>`<option ${m.weather===w?'selected':''}>${w}</option>`).join('')}</select></label>
        <label>Clock seconds after midnight<input type="number" name="seconds" value="${Math.floor(m.seconds)}"></label>
        <label>Clock rate<input type="number" name="rate" step="0.1" value="${m.rate}"></label>
        <label>Seed<input type="number" name="seed" value="${m.seed}"></label>
        <button type="button" class="solid" data-act="set">Set view & weather</button>
        <button type="button" class="line-button" data-act="seed">Load seed</button>
        <button type="button" class="line-button" data-act="pause">${paused?'Resume':'Pause'}</button>
        <button type="button" class="line-button" data-act="step">Step 1 second</button>
        <button type="button" class="line-button" data-act="restore">Return to field</button>
        <button type="button" class="line-button" data-act="trace">Export trace</button>
      </form>
    </div>`,id=>{
      const data=new FormData(el<HTMLFormElement>('lab'))
      const num=(k:string)=>Number(data.get(k))
      if(id==='trace'){
        const a=document.createElement('a')
        a.download='walk-'+m.seed+'.json'
        a.href=URL.createObjectURL(new Blob([JSON.stringify(m.trace())],{type:'application/json'}))
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
        return
      }
      if(id==='seed'){location.search='?dev=1&seed='+num('seed');return}
      if(id==='scenario'||id==='wave'){
        const wave=id==='wave'
        m.act({type:'arrive',aspect:world.aspect})
        visit(m,wave?'rising':String(data.get('place')),world.aspect)
        if(wave)hook.pause()
        hook.step(wave?601:Math.round(30*Math.min(300,Math.max(0,num('elapsed')))))
      }
      if(id==='set'){
        m.act({type:'view',x:num('x'),z:num('z'),yaw:num('yaw')*RAD,pitch:num('pitch')*RAD})
        m.act({type:'weather',value:data.get('weather') as Weather})
        m.act({type:'clock',seconds:num('seconds'),rate:num('rate')})
      }
      if(id==='show'||id==='block')hook.stage(data.get('species') as Species,id==='block',num('range'))
      if(id==='pause')hook.pause(!paused)
      if(id==='step'){hook.pause();hook.step(30)}
      if(id==='restore')m.act({type:'arrive'})
      paper.dismiss()
    })
  }
}
