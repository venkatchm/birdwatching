import {guide,clockText} from '../fieldGuide'
import type {Triptych} from '../sim/story'
import {icon} from './icons'
import type {RecordEntry} from '../sim/journal'
import './story.css'

const titles=['The watcher','A wave of wings','On the mud']
const clues=[
  'Look left of the pool. A bird with a pale crown turns on a bare branch before it glides over the reeds.',
  'Look for the longest pink legs on the flat. When the line lifts, the feet still trail far beyond the tails.',
  'Wait for the flock to settle. Find a small brown wader probing the near mud or the far edge of the pool.'
]
function caption(photo:RecordEntry,i:number){
  if(i===0)return 'A female harrier leaves the dead tree. As she glides low over the reeds, heads rise all along the waterline.'
  if(i===1)return 'The stilts lift. As they turn over the reeds, black wings frame white bodies. Long pink legs stretch beyond the tails.'
  return photo.subject==='woodSand'?
    'The birds settle. On the near bank, a sandpiper goes back to picking its way across the wet mud.':
    'The birds settle. Along the far edge, a sandpiper lowers its fine bill into the water again.'
}

// Quiet pen drawings of the three places. These spaces contain no
// stock imagery and reveal no name or silhouette of a hidden bird.
function drawing(i:number) {
  const lines=Array.from({length:19},(_,j)=>{
    const x=(j*107+i*31)%293,y=121+(j*13)%37,w=7+(j*51)%27
    return 'M'+x+' '+y+' q'+w*.27+' -1.1 '+w+' .16'
  })
  const rushes=Array.from({length:76},(_,j)=>{
    const x=(j*83+i*17)%347-22
    const y=118+.011*x+4*Math.sin(.049*x+i*4.2)
    const h=(7+j*37%22)*(.69+Math.cos(x*.052+i*3)*.46)
    const dx=5*Math.sin(j)
    return 'M'+x+' '+y+' q.8 '+(-h*.7)+' '+dx+' '+(-h)
  })
  const bare='<path stroke-width="3.6" d="M103 133 Q102 119 107 103 Q113 87 100 73 L78 45 M109 102 Q116 91 141 93 L162 89"/><path stroke-width="1.4" d="M78 45L63 30 M86 56L91 47L88 32 M88 55L107 37 M104 81L77 77L55 68 M132 92L143 74L154 69L161 53 M146 74L138 60 M101 129L96 139 M104 130L114 136"/>'
  const island='<path stroke-width="1.3" d="M44 142 Q137 148 172 131 C193 124 250 130 285 114 L324 111 M118 152 Q184 134 244 143 L280 139 M184 135 L212 131 M265 119 L300 115"/>'
  const fan='<path d="M44 147 Q43 95 12 72 M48 146 Q32 93 28 44 M52 142 Q54 101 78 57 M49 139 Q66 90 50 61 M57 139 Q69 109 89 97 M53 148 Q35 105 18 98 M81 144Q78 101 93 79 M72 138 Q80 103 46 84"/><path stroke-linecap="round" stroke-width="4" d="M28 44l-3 -15 M78 57l7 -14 M93 80l5 -9"/>'
  return `<svg class="study-sketch" viewBox="0 0 320 182" aria-hidden="true">
    <circle cx="${[222,160,106][i]}" cy="72" r="27" fill="#ddc796" opacity=".84"/>
    <g stroke="#526345" stroke-linecap="round" fill="none">
      <path opacity=".51" d="${rushes.join(' ')} M0 122 Q107 110 202 121 T321 116"/>
      <path opacity=".6" d="${lines.join(' ')}"/>
      ${[bare,fan,island][i]}
    </g></svg>`
}
export function pageOfStory(days:Triptych[],story:Triptych) {
  const complete=story.count===3,current=days[0]===story
  const bar=days.length>1?`<select id="day" aria-label="Photo story morning">${days.map((d,i)=>
    `<option value="${i}" ${story===d?'selected':''}>${i===0?'This morning':'Walk '+(days.length-i)+' · '+d.count+' of 3'}</option>`).join('')}</select>`:''
  const cards=story.frames.map((photo,i)=>{
    const g=photo&&guide[photo.subject]
    const {u,v}=photo?.framing??{u:.5,v:.5}
    return `<article>
      <div class="story-kicker">0${i+1}<i></i>${titles[i]}</div>
      ${photo?`<button data-act="print-${i}" class="exposure" aria-label="View ${g!.name} sighting">
        <img src="${photo.image}" style="object-position:${100*u}% ${100*v}%" alt="${g!.name}"></button>`:drawing(i)}
      ${photo?`<h3>${g!.name}</h3><div class="story-meta">${clockText(photo.seconds)} · ${photo.power.toFixed(1)}× · ${photo.range.toFixed(1)} m</div>`:''}
      <p>${photo?caption(photo,i):clues[i]}</p>
    </article>`
  }).join('')
  return `<section class="field-story">
    <header><button class="text-button" data-act="back">${icon('back',17)} Field journal</button>${bar}</header>
    <div class="story-heading"><h2 id="dialog-title" tabindex="-1">The rising</h2>
    <span class="overline">Long Pool · ${story.count} of 3 photographs</span></div>
    <div class="story-cards">${cards}</div>
    <footer><p>${complete?'The flock needs time to feed between flights. Watch from the rail and leave the bank to the birds.':
      current?'Photograph and identify all three in one morning to save this page. The flock returns every minute.':
      'This page belongs to an earlier visit. This morning has a page of its own.'}</p>
      ${complete?`<button data-act="keep" class="solid" disabled>${icon('download',18)} Save photo story</button><small role="status"></small>`:
        current?`<button data-act="pool" class="solid">Visit Long Pool ${icon('arrow',17)}</button>`:
          '<button data-act="today" class="line-button">This morning</button>'}
    </footer>
  </section>`
}
// Make a single local print for the observer. Only confirmed photos,
// names, optics and the authored captions appear here. Keep free text,
// the visit key and the computer's date off the export.
export async function preparePrint(d:HTMLElement,story:Triptych) {
  const button=d.querySelector<HTMLButtonElement>('[data-act="keep"]')
  if(!button)return
  const pictures=[...d.querySelectorAll<HTMLImageElement>('.exposure img')]
  const status=d.querySelector('footer small')!
  try{
    await Promise.all([document.fonts.ready,...pictures.map(p=>p.decode())])
    if(!button.isConnected)return
    button.disabled=false
    button.onclick=()=>{
      try{
        const paper=document.createElement('canvas')
        paper.width=1920;paper.height=1140
        const pen=paper.getContext('2d')!
        const ink='#223b30',moss='#52644c',umber='#875c2f'
        const small=(s:string,x:number,y:number)=>{
          pen.fillStyle=moss
          pen.font='550 22px "DM Sans", sans-serif'
          pen.fillText(s,x,y)
        }
        pen.fillStyle='#f9f6ed'
        pen.fillRect(0,0,1920,1140)
        small('P A L L I K A R A N A I   M A R S H     /     C H E N N A I',82,83)
        pen.fillStyle=ink
        pen.font='500 112px Newsreader, serif'
        pen.fillText('The rising',77,210)
        pen.textAlign='right'
        pen.font='italic 47px Newsreader, serif'
        pen.fillText('Long Pool, a winter morning',1838,204)
        pen.textAlign='left'
        pen.fillStyle='#c8cabc'
        pen.fillRect(82,251,1756,2)
        pen.fillRect(82,1014,1756,2)
        for(const [i,p] of pictures.entries()){
          const f=story.frames[i]!
          const x=82+i*595,w=566,h=391
          const {u,v}=f.framing??{u:.5,v:.5}
          const k=Math.min(p.naturalWidth/w,p.naturalHeight/h)
          pen.drawImage(p,(p.naturalWidth-w*k)*u,(p.naturalHeight-h*k)*v,k*w,k*h,x,337,w,h)
          pen.font='650 23px "DM Sans", sans-serif'
          pen.fillStyle=umber
          pen.fillText('0'+(i+1)+'     '+titles[i].toUpperCase(),x,307)
          pen.font='500 46px Newsreader, serif'
          pen.fillStyle=ink
          pen.fillText(guide[f.subject].name,x,790,w)
          small(clockText(f.seconds)+'   ·   '+f.power.toFixed(1)+'×   ·   '+f.range.toFixed(1)+' m',x,829)
          pen.fillStyle='#465446'
          pen.font='400 26px "DM Sans", sans-serif'
          let line='',y=885
          for(const word of caption(f,i).split(' ')){
            if(pen.measureText(line+' '+word).width>w-6){
              pen.fillText(line,x,y)
              line=''
              y+=34
            }
            line+=(line?' ':'')+word
          }
          pen.fillText(line,x,y)
        }
        small('First Light    /    In-game photographs',82,1081)
        pen.textAlign='right'
        pen.font='italic 31px Newsreader, serif'
        pen.fillStyle=ink
        pen.fillText('Watch from the rail and leave the bank to the birds.',1838,1082)
        const link=document.createElement('a')
        link.href=paper.toDataURL('image/jpeg',.94)
        if(link.href==='data:,')throw Error('Insufficient canvas space')
        link.download='Pallikaranai – The rising.jpg'
        link.click()
        paper.width=paper.height=0
      }catch{status.textContent='Couldn’t prepare this page. Try saving each photograph separately.'}
    }
  }catch{
    if(button.isConnected)status.textContent='One of the images could not be loaded.'
  }
}
