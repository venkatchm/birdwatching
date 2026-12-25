import {ground, trailX} from '../sim/land'
import { opening } from '../sim/west'
import {TAU,random} from '../sim/math'
import {add, Batch, blend, cross, minus, offset, place, rgb, scale, unit, up, type Vec} from './geometry'
import type {Palette} from './materials'

type R=()=>number

// Palmyra-like fan. Each radial segment is folded along its centre line.
// The segments separate in the outer third and hang down to different depths.
function fan(r:R){
  const leaves=new Batch(),wood=new Batch()
  const green=rgb(0x4f722f),lime=rgb(0x9dad46),yellow=rgb(0xc09351)
  const stem=rgb(0x655535)
  wood.tube([[0,-.45,0],[.061,.15,.013],[-.06,.841,.042]],[.241,.183,.132],stem,9,0,1.63)
  for(let i=0;i<14;i++){
    const a=i*2.399
    const tilt=-.143+i*.0978
    const dir:Vec=[Math.cos(a),0,Math.sin(a)]
    const side:Vec=[-dir[2],0,dir[0]]
    const start:Vec=[0,.34+.033*i,0]
    const elbow=offset(start,a,.66*Math.cos(tilt),.71*Math.sin(tilt))
    const end=offset(start,a,1.147*Math.cos(tilt),1.192*Math.sin(tilt))
    const col=i<2?blend(green,yellow,.72):blend(green,lime,r()*.757)
    wood.tube([start,elbow,end],[.046,.021,.017],scale(col,1.097),5)
    const plane=add(scale(dir,Math.cos(tilt+.42)),scale(up,Math.sin(tilt+.42)))
    const n=unit(cross(side,plane)),length=.874+r()*.48
    const spread=2.72+r()*.497
    const count=24
    for(let k=0;k<count;k++){
      const f=k/count
      const droop=.129+.217*r()
      const tint=scale(col,.808+.32*r())
      let prev=0
      for(let j=0;j<=4;j++){
        const v=j*.25
        const l=length*v
        for(let b=0;b<3;b++){
          const ang=(f+(b*.5+(j===4?(1-b)*.486:j===3?(1-b)*.091:0))/count-.5)*spread
          const rise=Math.sin(v*Math.PI)*.16+(b===1?.021:-.024)*v-droop*v**4
          const endLength=l*(j===4?.92+Math.sin(k*94.38)*.106:1)
          const p=add(end,add(scale(side,endLength*Math.sin(ang)),scale(plane,endLength*Math.cos(ang))))
          const normal=unit(add(n,add(scale(side,(b-1)*.64),scale(plane,.961*v))))
          const t=leaves.vert(add(p,[0,rise,0]),normal,scale(tint,(b===1?1:.813)*(.67+v*.47)),b*.5,v,v*.43)
          if(b&&j)leaves.bridge(t-4,t-1)
          prev=t
        }
      }
    }
  }
  return {leaves,wood}
}
function palmatelyLobed(r:R) {
  const foliage=new Batch(),stem=new Batch()
  for(let i=0;i<4;i++){
    const a=i*2.35+.84
    const start:Vec=[0,-.34,0]
    const elbow=offset(start,a,.245,.849)
    const crown=offset(start,a,.342,1.23+r()*1.627)
    const c=rgb(0x795038)
    stem.tube([start,elbow,crown],[.029,.016,.006],c,5)
    for(let j=0;j<9;j++){
      const a=j*2.431
      const node=blend(elbow,crown,j/9)
      const base=offset(node,a,.23+r()*.354,.15+r()*.24)
      stem.tube([node,base],[.005,.002],c,3)
      const tone=blend(rgb(0x476228),rgb(0x799136),r())
      const size=.143+r()*.164
      const tilt=r()*.74-.19
      for(let k=0;k<8;k++){
        const dir=a+k*TAU/8
        const l=size*(.763+.23*Math.cos(dir-a)+r()*.17)
        const vertex=(t:number,w:number)=>offset(offset(base,dir,l*t,
          l*(tilt*Math.cos(dir-a)*t+.313*t-.487*t*t)),dir+Math.PI/2,l*w,Math.abs(w)*l*.26)
        const left=vertex(.44,-.191),right=vertex(.44,.191),point=vertex(1,.0)
        const n=unit(cross(minus(left,base),minus(point,base)))
        const p=foliage.vert(base,n,scale(tone,.743),.5,0,.11)
        foliage.vert(left,n,tone,0,.44,.13)
        foliage.vert(vertex(.46,0),n,scale(tone,1.236),.5,.44,.14)
        foliage.vert(right,n,scale(tone,.917),1,.44,.13)
        foliage.vert(point,n,tone,.5,1,.19)
        foliage.indices.push(p,p+1,p+2,p,p+2,p+3,p+1,p+2,p+4,p+2,p+3,p+4)
      }
    }
  }
  return {foliage,stem}
}

export function fringe(p:Palette){
  const r=random(72571),fanPalm=fan(r),castor=palmatelyLobed(r)
  const fans:number[]=[],plants:number[]=[]
  for(const [z,dx,s] of [[-140,-2.67,1],[-123,3,.59],[-118,4.2,.87],[-105,3.26,.64],[-86,-2.55,.75],
    [-80,3.8,.8],[-60,-2.6,.71],[-56.7,3.79,1.29],[-51.93,3.56,.649],[-44.56,-3.83,.595],
    [-35.61,3.47,.911],[-23,3.6,.844],[-18.71,-2.8,.711],[-4.7,4.53,.79],[3.41,-3.14,.896],
    [15.45,3.67,.703],[24.63,4.67,.97],[33,3.01,.756],[41.56,3.6,.64],[55,-2.42,.609],
    [69.87,3.67,.647],[93.1,-3.12,1.18],[114.04,4.12,1.04],[129.15,-3.45,1.242]]){
    const x=trailX(z)+dx
    place(fans,x,ground(x,z),z,r()*TAU,s)
    if(dx>0)for(let j=0;j<3;j++){
      const d=z+r()*.93-.42,px=x+r()-.5
      place(plants,px,ground(px,d),d,r()*TAU,.416+.76*r())
    }
  }
  for(let j=0;j<96;j++){
    const z=-140+r()*280,x=trailX(z)-2.18-r()*1.18
    place(plants,x,ground(x,z),z,r()*TAU,(.43+r()*.553)*(1-.72*opening(z)))
  }
  fanPalm.wood.mesh(p.scene,'Fan stem',p.wood,fans)
  fanPalm.leaves.mesh(p.scene,'Fan leaf',p.green,fans)
  castor.stem.mesh(p.scene,'Thicket stems',p.plain,plants)
  castor.foliage.mesh(p.scene,'Thicket leaves',p.green,plants)
}
