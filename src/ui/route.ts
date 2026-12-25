import {lookout,stops,viewName,visit} from '../sim/route'
import {trailX} from '../sim/land'
import {RAD} from '../sim/math'
import type {Marsh} from '../sim/marsh'
import {type Paper,close} from './paper'
import {icon} from './icons'

const notes=[
  {
    title:'First light',
    leads:'Start at the rail, then turn left. Watch the branches at eye level and the pool behind you.',
    steps:[
      ['The shallows','Hold still at the rail. A slim white shape may suddenly strike at a fish.'],
      ['Tree line','Follow the low branches. Take quiet steps to keep a bird in view.'],
      ['Mudflat bend','About 20 m north, scan the mud on your right for a tail that never quite stops.']
    ],
    bottom:'Look west through the trees. A rush of wings can carry a flock right over the path.'
  },{
    title:'The rising',
    leads:'There are dozens of birds on the flat, but it takes just one to change the shape of the pool.',
    steps:[
      ['Above the water','Look to the bare limb on the left. Watch how the bird turns before it leaves.'],
      ['A ripple of heads','Lower the glasses for the wide view. Which line of birds lifts first?'],
      ['Where they land','Wait for the flock to settle. Look between the longest legs for a much smaller traveller.']
    ],
    bottom:'The watcher circles back in a minute. Open The rising in your journal for three photographs to find.'
  },{
    title:'After the turn',
    leads:'The pool is quiet again. Now look for the birds that stayed under cover.',
    steps:[
      ['Flooded grove','Watch the near bank north of Long Pool. Stop at a gap in the railing and let movement come to you.'],
      ['Reed walk','A bill or a single eye can give a bird away. Move one step sideways to part the stems.'],
      ['Lily beds','Watch how far a foot spreads when it touches a floating leaf. Then look for the divers just beyond.']
    ],
    bottom:'Wait at Quiet bank for a bird to fly in. Look below the branch for a splash, then see what comes back.'
  }
]
function sketch(m:Marsh){
  // Exaggerate the trail width. This is a navigable game sketch only.
  const x=(z:number)=>126+(trailX(z)+70)*2.05
  const y=(z:number)=>204-z*1.36
  const path=Array.from({length:82},(_,i)=>i*4-160).map(z=>x(z)+','+y(z)).join(' ')
  const dots=Array.from({length:137},(_,i)=>{
    const u=(53*i+32)%408,v=(i*103+21)%412
    return u>170?`<path d="M${u} ${v}q5 2 11 0t13 0"/>`:''
  }).join('')
  const z=m.player.z,active=lookout(m.player)
  const rows=stops.map(s=>{
    const u=x(s.z),v=y(s.z)
    const here=s===active
    const back=s.id==='trees'||s.id==='west'||s.id==='quiet'
    if(back){
      const tree=s.id==='trees'
      const offset=tree?-18:s.id==='quiet'?0:18
      return `<g transform="translate(0 ${v+offset})" data-act="goto-${s.id}" class="map-stop ${here?'here':''}">
        <rect x="0" y="-16" width="107" height="32" fill="transparent"/>
        <path d="M95 0L${u} ${-offset}" stroke="#425d4a" stroke-width="1.2" stroke-dasharray="2 3"/>
        <circle cx="95" cy="0" r="4.6" fill="#fff9df" stroke="#645a37" stroke-width="1.6"/>
        <text x="84" y="5" text-anchor="end">${s.title}</text>
      </g>`
    }
    return `<g transform="translate(0 ${v})" data-act="goto-${s.id}" class="map-stop ${here?'here':''}">
      <rect x="${u-13}" y="-12" height="24" width="${383-u}" fill="transparent"/>
      <path d="M${u} 0H210" stroke="#49634f" stroke-width="1" stroke-dasharray="2 4"/>
      <circle cx="${u}" cy="0" r="5.4" fill="#fff9df" stroke="#645a37" stroke-width="1.8"/>
      <text x="218" y="5">${s.title}</text>
    </g>`
  }).join('')
  return `<svg viewBox="0 0 394 408" class="sketch" role="img" aria-label="Illustrated trail. North is up. Choose a place on the sketch or use the destination list below.">
    <rect width="394" height="408" fill="#cbdbcf"/>
    <g stroke="#6c8b78" stroke-width=".83" opacity=".48" fill="none">${dots}</g>
    <path d="M0 0h119l-10 23-20 12-11 35 23 36-4 65 18 22 24 43-24 52-29 13-8 37 11 49-13 21H0Z" fill="#99af8f"/>
    <path d="M314 0q22 15 59 11l21 13V0Zm80 52q-23 27-16 46l16 13Zm0 246q-38 9-32 25t-34 27q-22 29 6 58h60Z" fill="#9fb79d"/>
    <path d="M144 234q29-18 35-6t-35 30M132 195q27-9 50 4t-7 19l-43-3" fill="#c2b896"/>
    <path d="M0 280q16-12 34-10t39 5 24 21-36 26-61-4" fill="#c4d9cd"/>
    <path d="M15 309q7 4 14 0t14 0m4 5q7 4 14 0t14 0" fill="none" stroke="#7ca397"/>
    <g fill="#8fa777">${Array.from({length:52},(_,i)=>`<ellipse cx="${159+(i*11%34)}" cy="${78+(17*i%87)}" rx="${2+i%4}" ry="${3+i%3}"/>`).join('')}</g>
    <g fill="none" stroke-linecap="round">
      <polyline points="${path}" stroke="#7f9b73" stroke-width="43"/>
      <polyline points="${path}" stroke="#a6b484" stroke-width="38"/>
      <polyline points="${path}" stroke="#f3e7c7" stroke-width="12"/>
      <polyline points="${path}" stroke="#9b926c" stroke-width="1" stroke-dasharray="3 5"/>
      <path d="M160 268v-19m0 9-7-6m7 1 8-7m-5 4-1-5M180 210v-21m0 9-8-7m8 4 9-10" stroke="#5c5139" stroke-width="2.4"/>
    </g>
    <g class="map-type">${rows}</g>
    <g pointer-events="none" transform="translate(${x(z)} ${y(z)}) rotate(${m.player.yaw/RAD})">
      <circle r="13" fill="#fff8e7" stroke="#4d6048"/><path d="M0 -10 6 7 0 4-6 7Z" fill="#244b33"/>
    </g>
    <path d="M36 52V24l-6 10M36 24l6 10" fill="none" stroke="#2e4937" stroke-width="2"/>
    <text x="31" y="69" fill="#304633" font-size="14">N</text>
    <text x="375" y="389" text-anchor="end" fill="#40593e" font-size="10.5" letter-spacing="1.4">TRAIL SKETCH</text>
  </svg>`
}

export function trailNotes(paper:Paper,m:Marsh,section=m.player.z< -18?0:m.player.z<3?1:2){
  const page=notes[section]
  const jump=(id:string)=>{
    visit(m,id,innerWidth/innerHeight)
    paper.dismiss()
  }
  paper.show('trail',`${close}
    <div class="split route">
      <div class="chart">${sketch(m)}
        <label class="destinations">${icon('map',18)}
          <select id="destinations" aria-label="Visit a trail stop"><option value="">Visit a trail stop</option>${stops.map(s=>`<option value="${s.id}">${s.title}</option>`).join('')}</select>
        </label>
        <p>On the path · ${viewName(m.player)}</p>
      </div>
      <section class="write">
        <div class="overline">${icon('map',18)} Trail notes · 0${section+1} of 03</div>
        <h2 id="dialog-title" tabindex="-1">${page.title}</h2>
        <div class="parts">${['First light','The rising','After the turn'].map((t,i)=>`<button data-act="part-${i}" aria-pressed="${i===section}">${t}</button>`).join('')}</div>
        <p>${page.leads}</p>
        <ol class="trail-list">
          ${page.steps.map(([title,note])=>`<li><b>${title}</b>${note}</li>`).join('')}
        </ol>
        <p class="conserve">${icon('leaf',18)} ${page.bottom}</p>
        <div class="end-buttons">
          <button class="line-button" data-act="north">Face trail</button>
          ${section===2?`<button class="solid" data-act="visit-reeds">Visit Reed Walk ${icon('arrow',17)}</button>`:`<button class="solid" data-act="visit-rising">Visit Long Pool ${icon('arrow',17)}</button>`}
        </div>
        <button class="text-button home" data-act="home">${icon('back',16)} Return to trailhead</button>
      </section>
    </div>`,id=>{
      if(id.startsWith('part-'))trailNotes(paper,m,Number(id.slice(5)))
      if(id.startsWith('visit-'))jump(id.slice(6))
      if(id.startsWith('goto-'))jump(id.slice(5))
      if(id==='home')jump('start')
      if(id==='north'){
        const sign=m.player.z>132?-1:1
        const target=Math.atan2(trailX(m.player.z+4*sign)-m.player.x,4*sign)
        m.act({type:'optics',on:false,aspect:1})
        m.act({type:'look',yaw:target-m.player.yaw,pitch:-.115-m.player.pitch})
        paper.dismiss()
      }
    })
  const select=document.getElementById('destinations') as HTMLSelectElement
  select.onchange=()=>{if(select.value)jump(select.value)}
}
