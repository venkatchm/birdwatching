import {bank,trailX} from '../sim/land'
import {random,TAU} from '../sim/math'
import {add, Batch, blend, cross, offset, rgb, scale, unit, type Vec} from './geometry'
import {atBay} from './trail'

type Rand=()=>number
const canopy=rgb(0x365324),sprout=rgb(0x7a9836),ochre=rgb(0xb78b32),dry=rgb(0x6e4726)
const vine=rgb(0x5c672e),stalk=rgb(0x757435)
const edges=[.19,.81,1,.89,.602,.252,.018]
const stations=[0,.073,.226,.471,.705,.885,1]

// A hanging heart-shaped blade. The rim lobes sit behind the petiole,
// the midrib bows out and the tip rolls back. The 6..7 UV interval selects
// the leaf's own vein pattern on the shared foliage material.
function blade(b:Batch,r:Rand,at:Vec,a:number,down:number,length:number,tone:Vec){
  const axis:Vec=[Math.cos(a)*Math.cos(down),-Math.sin(down),Math.sin(a)*Math.cos(down)]
  const flat:Vec=[-Math.sin(a),0,Math.cos(a)]
  const raised=unit(cross(flat,axis))
  const tilt=(r()-.5)*1.17
  const across=add(scale(flat,Math.cos(tilt)),scale(raised,Math.sin(tilt)))
  const normal=unit(cross(across,axis))
  const width=length*(.25+.205*r())
  const twist=(r()-.5)*.89
  const cup=length*(.05+.136*r())
  for(let k=0;k<edges.length;k++){
    const t=stations[k],span=edges[k]*width
    const base=add(at,add(scale(axis,t*length),scale(normal,cup*(Math.sin(t*3.48)-t*t*.254))))
    for(const j of [-1,0,1]){
      const d=span*j
      const p=add(add(base,scale(across,d)),scale(normal,twist*t*d-.244*Math.abs(d)))
      if(j&&k===1)for(let i=0;i<3;i++)p[i]-=.189*length*axis[i]
      const n=unit(add(normal,add(scale(across,j*.439-t*twist),scale(axis,t*.742-.286))))
      const tint=scale(tone,(j===0?1.15:.902)*(.832+.208*t))
      const v=b.vert(p,n,tint,6.5+d/(2*width),t,.038+t*(.076+.39*length))
      if(k&&j!==-1)b.bridge(v-4,v-1)
    }
  }
}

function pod(b:Batch,r:Rand,stem:Vec){
  const bottom=add(stem,[r()*.012-.006,-.062-.093*r(),r()*.018])
  b.tube([stem,bottom],[.0016,.0009],stalk,3,.05)
  const s=.008+r()*.009
  const c=blend(dry,ochre,r()*.63)
  b.tube([bottom,add(bottom,[.003,-s,0]),add(bottom,[.004,-2.15*s,0]),add(bottom,[.005,-3.28*s,.002])],
    [.001,s,.78*s,.001],c,6,.071)
}

function shoot(b:Batch,r:Rand,p:Vec,i:number,hanging=false){
  const colour=r()<.07?blend(ochre,dry,r()):blend(canopy,sprout,r()**2*.737)
  const a=i*2.4+(.65*r()-.31)
  const base=offset(p,a,.048+r()*.065,hanging?-.043:.015+r()*.067)
  b.tube([p,base],[.0024,.0014],vine,3,.035)
  const len=.103+r()*.123
  blade(b,r,base,a+.24,r()*.87+(hanging?.45:-.11),len,colour)
  if(i%4===0){
    const tip=offset(p,a-.78,.127,.061)
    b.tube([p,tip],[.0021,.0013],vine,3,.032)
    blade(b,r,tip,a-1,.216+r()*.755,.092+r()*.091,scale(colour,1.052))
    if(r()<.47)pod(b,r,base)
  }
}

// The second row of growth follows the actual fence line. Do not extend
// solid foliage across the open rail at an observation bay.
export function climb(b:Batch,begin:number,row:number){
  const r=random(93844+row*179)
  const line=(z:number,h:number,d:number):Vec=>[trailX(z)+1.922+d,bank(z)+h,z]
  for(let i=0;i<10;i++){
    const z=begin+(i+.21+.61*r())*2.9
    if(atBay(z)||atBay(z-.24)||atBay(z+.24))continue
    const side=r()>.5?1:-1,h=1.51+.382*r()
    const nodes:Vec[]=[],sizes:number[]=[]
    const phase=TAU*r()
    for(let j=0;j<=14;j++){
      const t=j/14
      const pos=line(z+.172*Math.sin(phase+t*7.83),-.05+t*h,.072*Math.cos(phase+t*9.67))
      nodes.push(pos)
      sizes.push(.0061-.0037*t)
      if(j>0&&r()<.77)shoot(b,r,pos,i+j)
    }
    b.tube(nodes,sizes,vine,4,.023)
    for(const sign of [side,-side]){
      let prev=nodes.at(-1)!
      const across=.69+r()*1.37
      const rise=r()*.19
      const sag=.145+r()*.32
      for(let k=1;k<=12;k++){
        const t=k/12
        const v=z+sign*across*t
        if(atBay(v))break
        const y=h+rise*t-sag*Math.sin(t*Math.PI)+.033*Math.sin(k*2.2)
        const next=line(v,y,.074*Math.cos(t*9.2+phase))
        b.tube([prev,next],[.0037,.0031],vine,3,.026)
        if(r()<.82)shoot(b,r,next,k+row)
        if(k%4===1&&r()>.35){
          const reach=.271+r()*.638
          let pt=next
          for(let j=1;j<8;j++){
            const joint=add(next,[.042*Math.sin(.48*j),-j*reach/7,.019*j*sign])
            b.tube([pt,joint],[.0021,.0017],vine,3,.034)
            if(r()<.56)shoot(b,r,joint,j+k,true)
            pt=joint
          }
          if(r()<.81)pod(b,r,pt)
        }
        prev=next
      }
    }
  }
}

// Small lateral branches break up tree trunks below the canopy. The
// lowest shoots grow out over the fence, away from the walking corridor.
export function bough(wood:Batch,green:Batch,r:Rand,base:Vec,side:number,colour:Vec){
  const a=(side>0?0:Math.PI)+(r()>.5?1:-1)*(.915+.71*r())
  const reach=.72+.85*r()
  const elbow=offset(base,a-.38,.29*reach,.33)
  const mid=offset(base,a,.65*reach,.58)
  const tip=offset(mid,a+.48,reach*.41,-.076+r()*.335)
  wood.tube([base,elbow,mid,tip],[.051,.036,.026,.007],colour,6,0,1.7)
  for(let j=0;j<6;j++){
    let start=blend(mid,tip,j/6)
    const turn=a+.721+j*2.4
    let v=offset(start,turn,.24,.048+r()*.126)
    wood.tube([start,v],[.012,.005],colour,4,0,1.7)
    for(let k=0;k<6;k++){
      const p=offset(v,turn+.239*Math.sin(k),.094,.048-k*.027)
      green.tube([v,p],[.0035,.0025],vine,3,.034)
      shoot(green,r,p,j+k+k,true)
      v=p
    }
  }
}
