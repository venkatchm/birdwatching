import { ground,trailOffset,egretStart } from '../sim/land'
import { hides,shelves,tangles } from '../sim/pools'
import { TAU,random } from '../sim/math'
import { Batch,blend,offset,place,rgb,scale,unit,up,type Vec } from './geometry'
import type { Palette } from './materials'

type Dice=()=>number
const straw=rgb(0xbc9951),old=rgb(0x51412b),rush=rgb(0x727e37)
const young=rgb(0x7a9a3b),shade=rgb(0x394e20)

// At the sheltered edge the year's broken stems lie across the bases
// of the new rushes. A few show a pale, snapped end just above the water.
function stubble(r:Dice) {
  const b=new Batch()
  for(let i=0;i<18;i++){
    const a=i*2.388
    const p=offset([0,0,0],a,r()*.218,-.102)
    const broken=i%4===0
    const tilt=r()**2
    const bend=offset(p,a,.022+tilt*.059,.115)
    const l=.037+r()**2*.231
    const c=blend(old,i%3?straw:rush,.16+r()*.8)
    const top=offset(bend,a,l*(.075+tilt),l*(.91-.824*tilt))
    const w=.0017+r()*.0023
    b.tube([p,bend,top],[w*1.5,w*1.04,w*.76],c,4,.042)
    if(broken){
      const t=offset(top,a-.07,l*.7,.009-l*.46)
      b.tube([top,t],[w*.843,w*.38],blend(straw,c,.42),4,.05)
    }else{
      const t=offset(top,a,.0015,.005)
      b.tube([top,t],[w*.78,w*.32],scale(straw,1.27),4,.039)
    }
  }
  return b
}

// Small drifting fragments and groups of floating leaves. All instances
// are anchored at water level. The leaf shader adds a few mm of heave.
function fragments(r:Dice) {
  const b=new Batch()
  for(let i=0;i<13;i++){
    const a=r()*.47+.29
    const p=offset([0,.0052,0],TAU*r(),r()**1.24*.291,r()*.002)
    if(i<3){
      const size=.024+r()*.109
      const tip=offset(p,a+(i===1?1.38:0),size,-.008)
      const middle=offset(blend(p,tip,.53),a+.3,.007,.0056)
      b.tube([p,middle,tip],[.0017,.0022,.001],blend(old,straw,r()*.66+.17),3,.018)
      continue
    }
    const length=.007+r()**2*.024
    const tone=blend(shade,young,r())
    for(let j=0;j<3;j++){
      const dir=a+j*2.36+5*i, l=length*(.731+r()*.61)
      const mid=offset(p,dir,l*.58,.0027)
      const end=offset(p,dir,l,r()*.007)
      const c=scale(tone,.85+r()*.38)
      const n=unit([Math.cos(dir)*.18,1,Math.sin(dir)*.16])
      const k=b.vert(p,up,scale(c,.69),.5,0)
      b.vert(offset(mid,dir+1.571,l*.369,0),n,c,0,.58)
      b.vert(offset(mid,dir-1.571,l*.369,0),n,scale(c,.83),1,.58)
      b.vert(end,n,scale(c,1.216),.5,1)
      b.indices.push(k,k+1,k+2,k+2,k+1,k+3)
    }
  }
  return b
}

export function wrack(p:Palette) {
  const r=random(44126)
  const stems=stubble(r),flakes=fragments(r)
  const bands=new Map<number,{dry:number[],wet:number[]}>()
  function patch(x:number,z:number,dense:boolean){
    if(trailOffset(x,z)<3)return
    const y=ground(x,z)
    if(y<-.368||y>.042)return
    const key=Math.round(z/28)*28
    let band=bands.get(key)
    if(!band)bands.set(key,band={dry:[],wet:[]})
    const width=.431+r()*.86
    if(dense&&y>-.163){
      place(band.dry,x,Math.max(0,y),z,r()*TAU,width,.45+r()*.86)
    }
    if(y<-.0031){
      place(band.wet,x,0,z,r()*TAU,width,1,width*.79)
    }
  }
  for(const {x,z} of [...hides,...tangles]){
    for(let j=0;j<47;j++){
      const theta=(j+r())/47*TAU
      const margin=.58+1.06*r()
      const u=margin*Math.cos(theta),v=1.31*margin*Math.sin(theta)
      patch(x+u,z+v,u>.75||Math.abs(v)>1.23)
    }
  }
  // Narrow windrows at the margins, well away from the open centre.
  for(const [x,z,w,d,y] of [...shelves,[egretStart.x,egretStart.z,3.72,3.49,-.038]]){
    if(w<2||y<-.14)continue
    for(let i=0;i<9;i++){
      const theta=i*2.421+.29
      const u=Math.cos(theta),v=Math.sin(theta)
      const edge=.74+r()*.27
      for(let j=0;j<12;j++){
        patch(x+w*u*edge+(r()-.5)*1.24,z+d*v*edge+(r()-.5)*1.94,edge>.94&&r()<.36)
      }
    }
  }
  const clusters=[]
  for(const [z,{dry,wet}] of bands){
    if(dry.length)clusters.push({mesh:stems.mesh(p.scene,'Broken rushes '+z,p.green,dry),z,range:39})
    if(wet.length)clusters.push({mesh:flakes.mesh(p.scene,'Drift '+z,p.leaf,wet),z,range:35})
  }
  return clusters
}
