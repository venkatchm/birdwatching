import {reedBanks,reedSeed} from '../sim/rushes'
import { ground,trailX } from '../sim/land'
import { shelves } from '../sim/pools'
import { random,TAU } from '../sim/math'
import { add, Batch, blend, offset, place, rgb, scale, unit, up, type Vec } from './geometry'
import type { Palette } from './materials'

type Rand=()=>number
const green=rgb(0x659337),yellow=rgb(0xb3b858),peat=rgb(0x425b28)

// A tuft of narrow rushes. Some stalks end in small branching seed heads.
// Each blade has its own age and leans away from the clump centre.
function rushes(rand:Rand,close:boolean){
  const b=new Batch(),n=close?31:17
  for(let i=0;i<n;i++){
    const a=i*2.399,h=.63+rand()*.703
    const r=.05+rand()*.21
    const base=offset([0,-.139,0],a,r,0)
    const lean=rand()*.26+.059
    const w=(close?.006:.015)*(.8+.72*rand()),rows=close?5:2
    const c=rand()<.13?rgb(0xad9356):blend(peat,yellow,rand()*.694)
    let tip:Vec=base
    for(let j=0;j<=rows;j++){
      const t=j/rows
      const v=t*h*(1-.14*t*t)
      const pos=tip=offset(base,a,lean*(t*.21+t*t*.79),v)
      const tone=scale(c,.28+t*.842)
      const off=offset([0,0,0],a+1.57+.31*t,w*(1-.956*t**3),0)
      const normal=unit([-.7*Math.cos(a),t*.673,-.7*Math.sin(a)])
      const k=b.vert(add(pos,off),normal,tone,0,t,v*t)
      b.vert(add(pos,scale(off,-1)),unit(add(normal,[.36,.21,.14])),scale(tone,1.063),1,t,v*t)
      if(j)b.bridge(k-2,k)
    }
    if(close&&i%5===0){
      const stalk=offset(tip,a,.074,.18)
      const colour=blend(yellow,rgb(0x9f692d),rand())
      b.tube([offset(tip,a,-.02,-.061),stalk],[.0027,.0017],c,3,h)
      for(let n=0;n<7;n++){
        const ang=n*2.422
        const apex=offset(stalk,ang,.018+rand()*.054,.022+rand()*.048)
        const at=blend(stalk,apex,.76)
        const v=b.vert(stalk,up,scale(c,.78),.5,0,h)
        b.vert(offset(at,ang+1.571,.006,0),up,colour,0,.84,h)
        b.vert(offset(at,ang-1.571,.006,0),up,colour,1,.84,h)
        b.vert(apex,up,colour,.5,1,h)
        b.indices.push(v,v+1,v+2,v+1,v+2,v+3)
      }
    }
  }
  return b
}

function pad(r:Rand) {
  const leaf=new Batch()
  const tint=blend(green,rgb(0x326534),.58)
  for(let j=0;j<3;j++){
    const v=[.02,.56,1][j]
    for(let i=0;i<=19;i++){
      const a=.19+(TAU-.314)*i/19
      const d=v*(1+.047*Math.sin(5*a)+.053*Math.cos(3*a))
      const p=offset([0,.006,0],a,d,.027*v*v*(.7+Math.cos(9*a)))
      const n=unit([d*Math.cos(a)*.21,1,d*Math.sin(a)*.2])
      const c=scale(tint,.78+.29*v+.087*Math.sin(a*11))
      const k=leaf.vert(p,n,c,.5+.5*p[0],.5+.5*p[2],.047)
      if(i&&j)leaf.bridge(k-21,k-1)
    }
  }
  return leaf
}
function bloom(){
  const b=new Batch()
  const start:Vec=[0,.133,0]
  b.tube([[0,-.06,0],[.011,.079,0],start],[.005,.0047,.0037],green,5,.03)
  for(let j=0;j<21;j++){
    const t=j/21,a=j*2.43
    const tone=blend(rgb(0xd79598),rgb(0xfff1df),t)
    const dir:Vec=[Math.cos(a),.81,Math.sin(a)]
    const axis=offset(start,a,.043-.027*t,.048*t+.012)
    const left=offset(axis,a+1.57,.017,0),right=offset(axis,a-1.57,.017,0)
    const top=offset(start,a,.086-.054*t,.018+.068*t)
    const k=b.vert(start,up,scale(tone,.79),0,0,.031)
    b.vert(left,unit(dir),tone,.21,.5,.046)
    b.vert(right,unit(dir),tone,.84,.5,.046)
    b.vert(top,up,blend(tone,rgb(0xf2b9bd),.57),.5,1,.052)
    b.indices.push(k,k+1,k+2,k+1,k+2,k+3)
  }
  return b
}
export function reedbeds(p:Palette){
  const shapes=random(32810),r=random(reedSeed)
  const clump=rushes(shapes,true),far=rushes(shapes,false)
  const pockets:number[]=[]
  for(const {clumps} of reedBanks(r)){
    for(const c of clumps)place(pockets,c.x,c.y,c.z,c.angle,c.w,c.h)
  }
  clump.mesh(p.scene,'Hidden rushes',p.green,pockets)
  const mats:number[]=[],flowers:number[]=[]
  for(let j=0;j<1210;j++){
    const x=-73.26+(r()-.5)*8.43,z=76.78+(r()-.5)*8.34
    const d=(x+73.24)**2/19+(z-77)**2/17
    if(d>1.04&&r()<.76)continue
    const s=.084+r()*.138
    place(mats,x,.003+r()*.006,z,r()*TAU,s,.29,s*.97)
    if(j%49===0)place(flowers,x,0,z,r()*6.28,.531+.62*r())
  }
  pad(r).mesh(p.scene,'Floating leaf bed',p.leaf,mats)
  bloom().mesh(p.scene,'Water lilies',p.green,flowers)

  // Long green bands following the littoral shelf. The shallow flats stay
  // free. Compress the far clumps into a low-poly layer for mobile.
  for(let section=0;section<6;section++){
    const matrix:number[]=[]
    for(let i=0;i<37;i++){
      const z=-148+section*50+r()*50
      const x=trailX(z)+17+r()**1.31*106
      const w=1.56+r()*5.92,l=1.88+r()*12.24
      for(let j=0;j<66;j++){
        const u=r()-.5,v=r()-.5
        const xx=x+u*w+v*1.47,zz=z+v*l
        if(xx< -29 && shelves.some(([a,b,w,h])=>Math.abs(a-xx)<w+1.27&&Math.abs(b-zz)<h+.88))continue
        if(xx< -37&&Math.abs(zz+11)<8.63 || xx< -34&&Math.abs(zz+47)<10.87)continue
        const y=ground(xx,zz)
        if(y<-.334)continue
        const density=1.48-.7*(u*u+v*v)+.21*Math.sin(.84*zz+.47*xx)
        place(matrix,xx,Math.max(y,-.298),zz,r()*TAU,1.277+r()*1.173,density*(.67+.71*r()))
      }
    }
    if(matrix.length)far.mesh(p.scene,'Reed swath '+section,p.green,matrix)
  }
}
