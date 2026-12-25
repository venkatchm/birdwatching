import type {RecordEntry} from './journal'

// Only the actual birds in the Long Pool passage count. An unidentified
// photograph stays out of the story until the observer confirms it.
// Each seed is its own walk, even when two walks start at the same time.
export function storyPart(record:RecordEntry){
  if(!record.identified)return -1
  const [,id]=record.key.split('/')
  if(record.subject==='harrier'&&id==='watcher')return 0
  if(record.subject==='stilt'&&/^stilt-\d+$/.test(id))return 1
  if((record.subject==='marshSand'||record.subject==='woodSand')&&
     /^(marshSand|woodSand)-\d+$/.test(id)&&id.startsWith(record.subject+'-'))return 2
  return -1
}
export type Triptych={seed:number,frames:(RecordEntry|undefined)[],count:number,latest:number}
export function stories(records:RecordEntry[],current:number){
  const days=new Map<number,Triptych>()
  function day(seed:number) {
    if(!days.has(seed))days.set(seed,{seed,frames:[undefined,undefined,undefined],count:0,latest:0})
    return days.get(seed)!
  }
  day(current)
  for(const photo of records){
    const part=storyPart(photo)
    if(part<0)continue
    const page=day(Number(photo.key.split('/')[0]))
    const last=page.frames[part]
    if(!last)page.count++
    // More recent exposures of other individuals improve the page.
    // The individual entries stay in the original journal.
    if(!last||photo.taken>last.taken)page.frames[part]=photo
    page.latest=Math.max(page.latest,photo.taken)
  }
  const recency=(t:Triptych)=>t.seed===current?Infinity:t.latest
  return [...days.values()].sort((a,b)=>recency(b)-recency(a))
}
