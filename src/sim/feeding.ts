import {fauna, isNewBird} from './fauna'
import {ground} from './land'
import {clamp,mix,random,smooth} from './math'
import type {Bird} from './birds'
import type {Species} from './optics'
import {study} from './plumage'
import lines from './bill-lines.json' with {type:'json'}

export const meals={
  fish:'Catching a fish',frog:'Catching a frog',snake:'Catching a small snake',
  worm:'Pulling up a worm',shrimp:'Catching a small crustacean',beetle:'Catching an insect',
  shoot:'Taking a green shoot',larva:'Picking up a larva'
}
export type Food=keyof typeof meals
export type BillLine=number[][]
export function billLine(species:Species,female=false):BillLine{return lines[study(species,female)]}

// Each row is a centre between the authored cutting edges. Interpolate in
// the Forage shape first. The vertex shader turns the same hinge afterwards.
export function station(line:BillLine,at:number,strike:number,flight=0){
  const i=Math.min(9,at|0),a=line[i],b=line[i+1],f=at-i
  const sample=(k:number)=>mix(a[k],b[k],f)
  function blend(k:number){
    const v=mix(sample(k),sample(k+2),strike)
    return (flight?mix(v,sample(k+4),flight):v)*.001
  }
  return {y:blend(0),z:blend(1)}
}

// Lengths are visual fits in mm. The options are representative, not
// inferred diets or measured capture rates. A shore is checked under
// the tip rather than under the feet, which can be on the opposite bank.
type Diet={wet:Food[],bank:Food[],mm:number}
const menu=(mm:number,wet:Food[],bank:Food[]=wet):Diet=>({mm,wet,bank})
const spear=(mm:number,large=false)=>menu(mm,
  large?['fish','fish','fish','fish','fish','frog','fish','shrimp','frog','fish','snake']:['fish','fish','shrimp','fish','frog'],
  large?['frog','frog','beetle','frog','snake','frog','beetle','frog']:['frog','beetle'])
const probe=(mm:number)=>menu(mm,['shrimp','larva','beetle'],['larva','beetle'])
const pick=(mm:number)=>menu(mm,['worm','larva','beetle'])
const graze=(mm:number)=>menu(mm,['shoot','shoot','beetle'])
const diets={
  roller:menu(61,['beetle']),myna:menu(38,['beetle','larva','worm']),
  kingfisher:menu(61,['fish','shrimp'],['beetle']),beeEater:menu(31,['beetle']),
  egret:menu(76,['fish','fish','shrimp','fish'],['frog','beetle']),
  wagtail:menu(17,['beetle','larva']),cormorant:menu(87,['fish']),
  stilt:probe(31),woodSand:pick(27),commonSand:pick(26),marshSand:probe(25),
  waterhen:graze(35),swamphen:menu(104,['shoot']),coot:graze(62),
  bronzeWing:graze(32),pheasant:graze(33),moorhen:graze(53),watercock:menu(47,['shoot','beetle','worm']),
  greyHeron:spear(135,true),purpleHeron:spear(117,true),greatEgret:spear(121,true),
  intermediate:spear(82),nightHeron:spear(76),pondHeron:menu(61,['fish','fish','shrimp'],['beetle']),
  littleHeron:spear(56),cattle:menu(48,['beetle','frog','beetle']),
  blackBittern:spear(77),cinnamon:spear(56),yellowBittern:spear(51),
  reef:menu(77,['fish','fish','shrimp'],['beetle']),
  stork:menu(139,['fish','fish','frog','fish'],['frog']),
  ibis:menu(91,['worm','fish','frog','worm','beetle'],['worm','beetle']),
  glossy:menu(75,['worm','shrimp','beetle'],['worm']),
  pelican:menu(186,['fish']),pintail:menu(50,['shoot']),shoveler:menu(20,['shrimp','larva']),
  garganey:menu(34,['larva','shoot']),spotDuck:menu(48,['shoot','larva']),whistling:menu(42,['shoot'])
} satisfies Partial<Record<Species,Diet>>
const relative:Record<Food,number>={fish:1,shrimp:.63,beetle:.47,worm:.93,frog:.78,snake:1.91,shoot:1,larva:.57}
const thickness:Record<Food,number>={fish:.165,shrimp:.144,beetle:.283,worm:.073,frog:.227,snake:.048,shoot:.048,larva:.15}
export type Meal={
  kind:Food,length:number,depth:number,grip:number,wet:boolean,surface:number,
  plunge?:boolean,
  start:number,contact:number,lift:number,raised:number,eat:number,end:number,
  phase:number,seconds:number
}
type Feeder=Pick<Bird,'species'|'id'|'x'|'y'|'z'|'yaw'|'phase'|'female'|'habitat'>
const secondsFor=(s:Species,kind:Food,seconds:number)=>{
  if(s==='wagtail')return .885
  if(s==='egret'&&seconds===1.67)return seconds
  if(kind==='snake')return 3.65
  if(kind==='frog')return Math.max(2.26,seconds)
  if(s==='pelican')return 2.57
  return seconds<1?seconds+.423:seconds+(kind==='fish'?.595:.363)
}
function meal(s:Species,kind:Food,phase:number,seconds:number,wet:boolean,surface:number,scale:number):Meal{
  const f=isNewBird(s)?fauna[s]:undefined
  const diet=s==='harrier'?undefined:diets[s]
  if(!diet)throw Error('No surface feeding behaviour for '+s)
  const skimming=f?.build==='duck'||s==='coot'||s==='pelican'
  const probe=f?.build==='ibis'||s==='stork'
  const small=f?.build==='shore'||s==='wagtail'
  const grip=s==='pelican'?5.05:kind==='frog'||kind==='fish'?7.83:kind==='snake'?8.5:8.86
  const start=skimming?.049:small?.076:probe?.108:.177
  const contact=skimming?.283:small?.231:probe?.325:.321
  const lift=skimming?.543:probe?.462:small?.318:.389
  const raised=skimming?.704:probe?.634:small?.516:.559
  const eat=kind==='snake'?.67:skimming?.796:small?.711:.757
  let length=relative[kind]*diet.mm*scale
  if(s==='wagtail')length=scale*(kind==='beetle'?13:18)
  if(kind==='beetle')length=Math.min(length,37*scale)
  if(kind==='shrimp')length=Math.min(length,62*scale)
  if(kind==='frog')length=Math.min(length,107*scale)
  length*=.001
  return {kind,grip,wet,surface,phase,length,depth:length*thickness[kind],
    start,contact,lift,raised,eat,end:.932,seconds}
}

// Food has its own stream. The number of visible birds and the observer's
// frame rate must never affect what a bird picks up or its next destination.
export function forage(b:Feeder,attempt:number,seconds:number):Meal|undefined{
  const s=b.species
  if(s==='harrier')return
  const r=random(Math.floor(b.phase*1e8)^Math.imul(attempt,0x5c198fa1))
  const first=attempt===1
  // Watchful pauses are opportunities to see the bird aim. There is no
  // downward strike until something is actually in reach.
  if(!first&&r()<(s==='wagtail'?.23:isNewBird(s)&&fauna[s].build==='shore'?.31:.34))return
  const line=billLine(s,b.female)
  const reach=line[9][3]*.001
  const bed=ground(b.x+reach*Math.sin(b.yaw),b.z+reach*Math.cos(b.yaw))
  const pads=b.habitat==='leaves'
  const wet=!pads&&(bed<-.002||b.habitat==='lagoon')
  const set=wet?diets[s].wet:diets[s].bank
  const kind:Food=b.id==='shallows'&&first&&wet?'fish':
    s==='greatEgret'&&first&&!wet?'frog':set[Math.floor(r()*set.length)]
  const surface=pads?b.y:wet?Math.min(0,Math.max(bed,-.011)):Math.max(0,bed)
  return meal(s,kind,b.phase,secondsFor(s,kind,seconds),wet,surface,.872+r()*.237)
}
export function studyFood(s:Species){
  if(s==='harrier')return
  const kind=diets[s].wet[0]
  return meal(s,kind,2.4,1,false,isNewBird(s)?fauna[s].waterline*.001:0,1)
}
export function reach(m:Meal,t:number){
  if(m.plunge)return 0
  return smooth(m.start,m.contact,t)*(1-smooth(m.lift,m.raised,t))
}
export function inBill(m:Meal,t:number){return t>=m.contact&&t<m.end}
export function swallow(m:Meal,t:number){return smooth(m.eat,m.end,t)}
export function headTip(m:Meal,t:number){
  const a=m.kind==='snake'||m.kind==='fish'||m.kind==='frog'?.467:m.kind==='shoot'?.173:.232
  return a*smooth(m.eat-.079,m.eat+.078,t)*(1-smooth(m.end-.023,1,t))
}
export function gape(m:Meal,t:number,length:number){
  const a=clamp(m.depth/length,.036,.302)
  const open=smooth(m.start-.03,m.contact-.042,t)*(1-.59*smooth(m.contact-.034,m.contact+.018,t))
  return a*(1.62*open+.67*smooth(m.eat-.038,m.eat+.082,t))*(1-smooth(m.end-.059,m.end+.016,t))
}
