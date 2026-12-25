import {meals} from "../sim/feeding"
import { paired } from '../sim/plumage'
import { guide, clockText } from '../fieldGuide'
import { chapters, members, comparisons, sectionOf } from '../chapters'
import { hasVoice, voices } from '../sim/sounds'
import type { Ambience } from '../ambience'
import { species, type Species } from '../sim/optics'
import type { Photograph, RecordEntry } from '../sim/journal'
import type { LocalJournal } from '../store'
import { stories } from '../sim/story'
import { pageOfStory,preparePrint } from './story'
import { Inspector } from '../render/inspector'
import { icon } from './icons'

export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export const close=`<button class="close" aria-label="Close" data-act="close">${icon('close',23)}</button>`
export const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
// Use the subject centre to position the preview crop on narrow displays.
// Download and full-screen review always retain the entire original frame.
function crop(shot:Photograph,card=false){
  const {u,v}=shot.framing??{u:.5,v:.5}
  const limits=card&&shot.framing?.thumbnail
  const ratio=limits?`;aspect-ratio:clamp(${limits[0]},var(--card-ratio),${limits[1]})`:''
  return 'style="object-position:'+(u*100).toFixed(2)+'% '+(v*100).toFixed(2)+'%'+ratio+'"'
}
const errWrite='The browser couldn’t save this entry. Check available storage and try again.'
const studio=document.createElement('canvas')
studio.id='specimen'
studio.tabIndex=0
const note=()=>`<label class="note-label">Field notes <textarea name="note" rows="3" maxlength="600" placeholder="What caught your eye?"></textarea></label>`
type Panel='review'|'journal'|'guide'|'entry'|'settings'|'trail'|'record'|'about'|'dev'|'story'
export class Paper {
  private studio?:Inspector
  private dialog=el<HTMLDialogElement>('paper')
  private records:RecordEntry[]=[]
  private ticket=0
  private returnFocus:HTMLElement|null=null
  private saving=false
  private pendingReview?:{journalRequested:boolean}
  private section?:number
  kind?:Panel
  constructor(private db:LocalJournal,private pause:()=>void,private resume:()=>void,private toast:(s:string)=>void,
    private sound:Ambience,private morning:{seed:number,pool:()=>void}){
    const dialog=this.dialog
    dialog.addEventListener('cancel',e=>{e.preventDefault();this.dismiss()})
    dialog.addEventListener('click',e=>{
      if(e.target===dialog){
        const rect=dialog.getBoundingClientRect()
        if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)this.dismiss()
      }
    })
  }
  get open(){return this.dialog.open}
  requestAfterSave(){
    if(this.pendingReview)this.pendingReview.journalRequested=true
  }
  async sync(){
    this.records=await this.db.list()
  }
  get total(){return new Set(this.records.filter(r=>r.identified).map(r=>r.subject)).size}
  dismiss(){
    if(this.saving)return
    if(this.dialog.querySelector('.print-scene.full')){this.enlarge();return}
    this.ticket++
    this.studio?.hide()
    this.kind=undefined
    this.dialog.close()
    this.dialog.replaceChildren()
    this.returnFocus?.focus({preventScroll:true})
    this.resume()
  }
  show(kind:Panel,html:string,act?:(id:string,button:HTMLElement)=>void){
    const d=this.dialog
    this.sound.stopPreview()
    this.ticket++
    if(!d.open){
      this.pause()
      this.returnFocus=el('scene')
    }
    this.studio?.hide()
    this.kind=kind
    d.dataset.page=kind
    d.innerHTML=html
    // The saved size is relative to the whole exposure. Portrait photos
    // fill the review tile by cropping the top and bottom. Match the two
    // dimensions used by object-fit:cover, even after rotating the phone
    // or reopening an older journal entry from a different screen.
    const marker=d.querySelector<HTMLElement>('.subject-box')
    const image=d.querySelector<HTMLImageElement>('.print-scene img')
    if(marker&&image){
      const alignCorners=()=>{
        if(!image.naturalWidth)return
        const h=Number(marker.dataset.size)*119
        const w=h*image.naturalHeight/image.naturalWidth
        marker.style.height=`min(96cqh,96cqw,max(11cqh,${h}cqh,${w}cqw))`
      }
      if(image.complete)alignCorners()
      else image.addEventListener('load',alignCorners,{once:true})
    }
    d.onclick=e=>{
      const b=(e.target as HTMLElement).closest<HTMLElement>('[data-act]')
      if(!b||this.saving)return
      const id=b.dataset.act!
      if(id==='close')this.dismiss()
      else act?.(id,b)
    }
    if(!d.open)d.showModal()
    d.scrollTo(0,0)
    d.querySelector<HTMLElement>('#dialog-title')?.focus({preventScroll:true})
  }

  async journal(tab:'journal'|'guide'='journal'){
    const ticket=this.ticket
    try{await this.sync()}
    catch{this.toast('Your journal is unavailable. Allow site storage to use it.');return}
    if(this.ticket!==ticket)return
    const unlocked=this.records.filter(r=>r.identified)
    const found=new Set(unlocked.map(r=>r.subject))
    const seen=found.size
    const group=this.section??(unlocked[0]?sectionOf(unlocked[0].subject):0)
    const chapter=chapters[group]
    const counts=chapters.map(c=>members(c).filter(s=>found.has(s)).length+' / '+members(c).length)
    // Give the guide's current chapter its own progress alongside the
    // overall total. The open guide already shows this in its directory.
    const progress=tab==='journal'&&this.records.length>0&&seen<species.length
      ?`<small>${chapter.title} · ${counts[group]}</small>`:''
    const tabs=`<div class="tabbar">
      <button aria-pressed="${tab==='journal'}" data-act="journal">Sightings <span>${this.records.length}</span></button>
      <button aria-pressed="${tab==='guide'}" data-act="guide">Field guide <span>${seen} / ${species.length}</span>${progress}</button>
      <button data-act="story">The rising</button>
    </div>`
    const first=members(chapters[0]).every(s=>found.has(s))
    const rising=members(chapters[1]).every(s=>found.has(s))
    const chapterNote=seen===species.length?['A full field guide','Every study is open. Revisit a sighting to compare plumage or record what you saw.']:
      rising?['The rising · Five species recorded','The feeding line has settled. Try the small gaps in the rushes beyond the pool.']:
      first?['Three species recorded · First light','Follow the green railing north to Long Pool. The next story starts on a bare branch.']:null
    const completed=chapterNote&&tab==='journal'?`<div class="complete">${icon('leaf',25)}<div><b>${chapterNote[0]}</b><p>${chapterNote[1]}</p></div></div>`:''
    const empty=`<div class="empty">
      <div class="stamp">${icon('camera',34)}</div><h3>A morning to remember</h3>
      <p>Watch the waterline, raise your binoculars and take a photograph. You can name the bird now or save it for later.</p>
      <button class="solid" data-act="close">Back to the marsh ${icon('arrow',18)}</button>
    </div>`
    const cards=this.records.map((r,i)=>`
      <button class="print" data-act="photo-${i}">
        <img loading="lazy" ${crop(r,true)} alt="${r.identified?guide[r.subject].name:'Unidentified bird'} at ${r.at}" src="${r.image}">
        <span class="print-title">${r.identified?guide[r.subject].name:'Unidentified bird'} ${icon('right',18)}</span>
        <span class="print-meta">${r.identified?clockText(r.seconds):'Review later'} <i></i> ${r.at}</span>
      </button>`).join('')
    const chaptersNav=`<nav class="chapters" aria-label="Field guide sections">
      ${chapters.map((c,i)=>`<button data-act="part-${i}" aria-pressed="${i===group}">${c.title} <span>${counts[i]}</span></button>`).join('')}
      </nav><label class="chapter-picker">Chapter<select id="chapter">${chapters.map((c,i)=>`<option value="${i}" ${group===i?'selected':''}>${c.title} · ${counts[i]}</option>`).join('')}</select></label>`
    const pages=members(chapter).map(s=>{
      const record=this.records.find(r=>r.subject===s&&r.identified)
      return record?`
      <button class="guide-row" data-act="species-${s}">
        <span class="number">${guide[s].number}</span>
        <img ${crop(record)} alt="" src="${record.image}"><span>${guide[s].name}<em>${guide[s].latin}</em></span>
        ${icon('right',21)}
      </button>`:`
      <div class="guide-row locked">
        <span class="number">${guide[s].number}</span><div>${icon('lock',24)}</div>
        <span>Undiscovered<small>${chapter.entries[s]}</small></span>
      </div>`
    }).join('')
    this.show(tab,`${close}
      <section class="journal-inner">
        <div class="overline">${icon('book',19)} Pallikaranai Marsh</div>
        <h2 id="dialog-title" tabindex="-1">Field journal</h2>
        ${tabs}
        ${completed}
        ${tab==='guide'?'<div class="directory">'+chaptersNav+'<div class="guide-list">'+pages+'</div></div>':cards?'<div class="prints">'+cards+'</div>':empty}
        <footer>Saved on this device <i></i> ${seen} of ${species.length} species identified</footer>
      </section>`,id=>{
        if(id==='journal'||id==='guide')void this.journal(id)
        if(id==='story')this.story()
        if(id.startsWith('part-')){this.section=Number(id.slice(5));void this.journal('guide')}
        if(id.startsWith('photo-')){
          const r=this.records[Number(id.slice(6))]
          if(r.identified)this.record(r)
          else this.review(r,true)
        }
        if(id.startsWith('species-'))this.entry(id.slice(8) as Species,'guide')
      })
    const picker=el<HTMLSelectElement>('chapter')
    if(picker)picker.onchange=()=>{this.section=Number(picker.value);void this.journal('guide')}
  }
  private story(index=0){
    const days=stories(this.records,this.morning.seed)
    const book=days[index]
    this.show('story',close+pageOfStory(days,book),id=>{
      if(id==='back')void this.journal()
      if(id==='today')this.story()
      if(id==='pool'){this.dismiss();this.morning.pool()}
      if(id.startsWith('print-'))this.record(book.frames[Number(id.slice(6))]!,index)
    })
    const day=el<HTMLSelectElement>('day')
    if(day)day.onchange=()=>this.story(Number(day.value))
    void preparePrint(this.dialog,book)
  }
  private photo(shot:Photograph){
    return `<section class="photo-side">
      <div class="print-scene">
        <img ${crop(shot)} draggable="false" alt="Your photograph of the marsh" src="${shot.image}">
        ${shot.framing?.group?`<i class="subject-box" aria-hidden="true" data-size="${shot.framing.group}" style="left:${100*shot.framing.u}%;top:${100*shot.framing.v}%"></i>`:''}
        <button class="glass round enlarge" data-act="enlarge" aria-label="Enlarge photograph" title="Enlarge photograph">${icon('expand',20)}</button>
      </div>
      <div class="exif"><div>${icon('clock',16)} ${clockText(shot.seconds)}</div>
        <div>${icon('pin',16)} ${shot.at}</div>
        <div>${icon('binoculars',17)} ${shot.power.toFixed(1)}×</div>
        <a download="Pallikaranai-${shot.taken}.jpg" aria-label="Download photograph" title="Download photograph" href="${shot.image}">${icon('download',20)}</a>
      </div>
    </section>`
  }
  private enlarge(){
    const frame=this.dialog.querySelector<HTMLElement>('.print-scene')!
    const full=frame.classList.toggle('full')
    const b=frame.querySelector('button')!
    b.innerHTML=icon(full?'minus':'expand',20)
    b.setAttribute('aria-label',full?'Shrink photograph':'Enlarge photograph')
    b.focus()
  }
  record(r:RecordEntry,story?:number){
    const g=guide[r.subject]
    this.show('record',`${close}<div class="split">
      ${this.photo(r)}
      <section class="write">
        <button class="text-button" data-act="back">${icon('back',17)} ${story===undefined?'Field journal':'The rising'}</button>
        <h2 id="dialog-title" tabindex="-1">${g.name}</h2>
        <p class="names"><em>${g.latin}</em> <span lang="ta">${g.tamil}</span></p>
        <p class="observation">${r.range.toFixed(1)} m away · ${r.food&&Object.hasOwn(meals,r.food)?meals[r.food]:activity(r.behavior)}${paired(r.subject)?r.female?' · Female':' · Male':''}</p>
        ${note()}
        <button class="line-button" data-act="note">Save notes</button>
        <div class="notice" role="status"></div>
        <button class="solid" data-act="guide">Open field guide ${icon('arrow',18)}</button>
      </section></div>`,async id=>{
        if(id==='back')story===undefined?void this.journal():this.story(story)
        if(id==='guide')this.entry(r.subject,'record',r,story)
        if(id==='enlarge')this.enlarge()
        if(id==='note'){
          this.saving=true
          const v=this.dialog.querySelector('textarea')!.value
          const status=this.dialog.querySelector<HTMLElement>('.notice')!
          try{await this.db.annotate(r.key,v);r.note=v;status.textContent='Notes saved on this device.'}
          catch{status.textContent=errWrite}
          finally{this.saving=false}
        }
      })
    this.dialog.querySelector('textarea')!.value=r.note??''
  }
  review(shot:Photograph,saved=false){
    const list=comparisons(shot.subject)
    const rows=list.map(id=>`
      <button class="choice" data-act="${id}" aria-pressed="false">
        <span>${guide[id].name}<small>${guide[id].cue}</small></span>
        <i>${icon('check',15)}</i>
      </button>`).join('')
    let selected:Species|undefined
    this.show('review',`${close}
      <div class="split">
        ${this.photo(shot)}
        <section class="write">
          ${saved?`<button class="text-button" data-act="back">${icon('back',17)} Field journal</button>`:`<div class="overline">${icon('camera',18)} Photograph</div>`}
          <h2 id="dialog-title" tabindex="-1">Identify the bird</h2>
          <p class="description">${shot.framing?.group?'Compare the bird inside the white corners.':'Compare the field marks in your photograph.'}</p>
          <div class="choices">${rows}</div>
          <label class="more-species">Other species
            <select id="other-bird" aria-label="Other species">
              <option value="">Browse all ${species.length}</option>
              ${[...species].sort((a,b)=>guide[a].name.localeCompare(guide[b].name)).map(s=>`<option value="${s}">${guide[s].name}</option>`).join('')}
            </select>
          </label>
          <div class="notice" role="status"></div>
          <button class="solid" data-act="save" disabled>Save sighting ${icon('arrow',19)}</button>
          <button class="plain-button" data-act="later">${saved?'Keep unidentified':'Save as unidentified'}</button>
        </section>
      </div>`,async(id,button)=>{
      const notice=this.dialog.querySelector<HTMLElement>('.notice')!
      const save=this.dialog.querySelector<HTMLButtonElement>('[data-act=save]')!
      if(id==='enlarge')this.enlarge()
      if(id==='back'){void this.journal();return}
      if(species.includes(id as Species)){
        selected=id as Species
        el<HTMLSelectElement>('other-bird').value=''
        for(const b of this.dialog.querySelectorAll('.choice'))b.setAttribute('aria-pressed',String(b===button))
        save.disabled=false
        notice.textContent=''
        return
      }
      if(id==='later'&&saved){void this.journal();return}
      if(id==='later'||(id==='save'&&selected)){
        this.saving=true
        const pending={journalRequested:false}
        this.pendingReview=pending
        try{
          const result=await this.db.save(shot,id==='later'?null:selected!)
          if(result.kind==='mismatch'){
            notice.textContent='Take another look. '+guide[shot.subject].hint
            save.disabled=true
            return
          }
          if(result.kind==='duplicate'){
            this.saving=false
            if(pending.journalRequested){void this.journal();return}
            this.dismiss();this.toast('This bird is already in your journal for this walk.');return
          }
          // Keep the form locked through the IndexedDB readback. Honour
          // a journal shortcut issued while the exposure was committing.
          await this.sync()
          this.saving=false
          if(pending.journalRequested){void this.journal();return}
          if(id==='later'){
            this.dismiss();this.toast('Saved for later. Revisit this photo in your journal.')
          }else {this.section=sectionOf(shot.subject);this.entry(shot.subject,'new',result.record)}
        }catch{notice.textContent=errWrite}
        finally{this.saving=false;this.pendingReview=undefined}
      }
    })
    const other=el<HTMLSelectElement>('other-bird')
    other.onchange=()=>{
      selected=other.value as Species||undefined
      for(const b of this.dialog.querySelectorAll<HTMLElement>('.choice'))b.setAttribute('aria-pressed',String(b.dataset.act===selected))
      this.dialog.querySelector<HTMLButtonElement>('[data-act=save]')!.disabled=!selected
      this.dialog.querySelector<HTMLElement>('.notice')!.textContent=''
    }
  }
  entry(id:Species,origin:'guide'|'record'|'new',r?:RecordEntry,story?:number){
    const selected=r??this.records.find(item=>item.subject===id&&item.identified)
    const female=!!selected?.female
    const auto=!matchMedia('(prefers-reduced-motion: reduce)').matches
    const g=guide[id],fresh=origin==='new'
    const back=origin==='new'?'Field journal':origin==='guide'?'Field guide':'Sighting'
    this.show('entry',`${close}
      <div class="split specimen">
        <section class="study">
          <header>
            ${paired(id)?`<div class="plumages" role="group" aria-label="Compare plumages">
              <button data-act="male" aria-pressed="${!female}">Male</button>
              <button data-act="female" aria-pressed="${female}">Female</button>
            </div>`:`<span class="overline">Study ${g.number} / ${species.length}</span>`}
            <span class="length">${g.size}</span>
          </header>
          <div id="turntable"></div>
          <div class="turn-controls">
            <button aria-label="Rotate left" data-act="left">${icon('left',17)}</button>
            <span>${icon('rotate',19)} Drag to rotate</span>
            <button aria-label="Rotate right" data-act="right">${icon('right',17)}</button>
          </div>
          <div class="playback">
            <div class="pose-picker">
            <button data-act="rest" aria-pressed="true">Resting</button>
            ${id==='cormorant'?'<button data-act="dry" aria-pressed="false">Drying</button>':'<button data-act="feed" aria-pressed="false">'+(id==='harrier'?'Searching':'Feeding')+'</button>'}
            <button data-act="glide" aria-pressed="false">In flight</button>
            </div>
            <button data-act="motion" class="motion"></button>
          </div>
        </section>
        <section class="write guide-text">
          ${fresh?`<div class="overline unlocked">${icon('check',18)} Sighting saved · ${this.total} / ${species.length} species</div>`:`<button class="text-button" data-act="back">${icon('back',17)} ${back}</button>`}
          <h2 id="dialog-title" tabindex="-1">${g.name}</h2>
          <p class="names"><em>${g.latin}</em> <span lang="ta">${g.tamil}</span></p>
          ${hasVoice(id)?`<button class="listen" data-act="listen" aria-pressed="false">${icon('volume',17)}<b>Field recording</b><span>${voices[id]}</span></button>`:''}
          <dl>
            <dt>Field marks</dt><dd>${g.marks}</dd>
            <dt>Habitat</dt><dd>${g.habitat}</dd>
            <dt>Diet</dt><dd>${g.diet}</dd>
            <dt>In Chennai</dt><dd>${g.season}</dd>
          </dl>
          <aside class="naturalist">${icon('leaf',23)}<p>${fresh?g.watch:g.conservation}</p></aside>
          <div class="end-buttons">
            ${fresh?'<button class="line-button" data-act="journal">Field journal</button>':''}
            <button class="solid" data-act="close">Back to marsh ${icon('arrow',18)}</button>
          </div>
        </section>
      </div>`,(key,button)=>{
        if(key==='journal')void this.journal()
        if(key==='listen'&&hasVoice(id)){
          if(button.getAttribute('aria-pressed')==='true'){this.sound.stopPreview();return}
          const label=button.querySelector('b')!
          const ended=()=>{button.setAttribute('aria-pressed','false');label.textContent='Field recording'}
          button.setAttribute('aria-pressed','true')
          label.textContent='Stop playback'
          void this.sound.preview(id,ended).then(ok=>{
            if(ok||!button.isConnected)return
            ended()
            label.textContent=this.sound.volume?'Sound unavailable':'Sound off in Settings'
          })
        }
        if(key==='back'){if(origin==='record'&&r)this.record(r,story);else void this.journal('guide')}
        if(key==='motion'){
          this.studio!.playing=!this.studio!.playing
          motion()
        }
        if(key==='female'||key==='male'){
          for(const btn of this.dialog.querySelectorAll('.plumages button'))btn.setAttribute('aria-pressed',String(btn===button))
          load(key==='female',true)
        }
        if(key==='left'||key==='right')this.studio?.rotate(key==='left'?-.49:.49,0)
        if(key==='feed'||key==='glide'||key==='rest'||key==='dry'){
          for(const btn of this.dialog.querySelectorAll('.pose-picker button'))btn.setAttribute('aria-pressed',String(btn===button))
          this.studio!.pose=key
          this.studio!.reset()
          motion()
        }
      })
    const turn=el('turntable')
    this.studio??=new Inspector(studio)
    this.studio.playing=auto
    const control=this.dialog.querySelector<HTMLButtonElement>('[data-act="motion"]')!
    const motion=(first=false)=>{
      const playing=this.studio!.playing,slow=!first&&this.studio!.pose==='glide'
      const label=(playing?'Pause':'Play')+' motion'
      control.setAttribute('aria-label',label)
      control.title=label+(slow?' · Flight at quarter speed':'')
      control.innerHTML=icon(playing?'pause':'play',16)+(slow?'<span aria-hidden="true">¼×</span>':'')
    }
    motion(true)
    const load=(second:boolean,keep=false)=>{
      const sex=paired(id)?second?'Female ':'Male ':''
      studio.setAttribute('aria-label',sex+g.name+' 3D model study. Drag or use arrow keys to rotate.')
      turn.replaceChildren(studio)
      turn.setAttribute('aria-busy','true')
      this.studio!.show(id,second,keep).catch(()=>{
        if(turn.isConnected)turn.textContent='The model couldn’t load. Your sighting is saved.'
      }).finally(()=>turn.setAttribute('aria-busy','false'))
    }
    load(female)
  }
}
function activity(s:string){
  return ({catch:'Catching a fish',dry:'Drying wings',rest:'Resting',swim:'Swimming',walk:'Walking',feed:'Feeding',fly:'In flight',dive:'Diving',alert:'Alert'} as Record<string,string>)[s]??'Observed'
}
