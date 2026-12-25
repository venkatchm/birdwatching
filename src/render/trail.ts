import { bank, ground, trailX } from '../sim/land'
import { random,TAU } from '../sim/math'
import { add, Batch, blend, offset, place, rgb, scale, unit, up, type Vec } from './geometry'
import type { Palette } from './materials'

// The supplied park photographs show diamond wire fixed to weathered
// concrete uprights. At the observation bays the rail drops below eye level.
const bays=[[-128,-121],[-113,-106],[-98,-92],[-86,-79],[-76,-64],[-51.9,-41.9],
  [-32.7,-25.4],[-18.2,-6.39],[3.9,8.13],[11,14.67],[17.8,24.86],[28,31.86],
  [35.2,38.42],[43.43,45.76],[52.66,55.08],[59.75,62.49],[66.12,68.21],[72.54,81.3],
  [85.41,90.8],[95.2,101.69],[105.79,109.32],[119.4,125.75]]
export const atBay=(z:number)=>bays.some(([start,end])=>z>=start&&z<end)

function fence(p:Palette){
  const stone=new Batch(),links=new Batch(),iron=new Batch()
  const rand=random(9215)
  const green=rgb(0x295847),rail=rgb(0x406856)
  // Force a full-height post at both sides of a viewing gap.
  const corners=[-140,...bays.flat(),140]
  for(let j=1;j<corners.length;j++){
    const high=j%2===1
    const n=Math.ceil((corners[j]-corners[j-1])/(high?2.81:2.46))
    let last:Vec|undefined
    for(let i=0;i<=n;i++){
      const z=corners[j-1]+(corners[j]-corners[j-1])*i/n
      const at:Vec=[trailX(z)+1.894,bank(z)-.017,z]
      const h=high?1.923:.891
      if(high){
        const tint=scale(rgb(0x969783),.86+rand()*.21)
        stone.box(add(at,[0,h*.5-.16,0]),[.126,h+.48,.126],tint,2)
        stone.box(add(at,[0,.027,0]),[.181,.099,.183],scale(tint,.76),2)
        for(const y of [.18,.95,1.793]){
          iron.tube([add(at,[-.067,y,-.062]),add(at,[-.067,y,.068]),add(at,[.077,y+.01,.073])],
            [.006,.005,.004],green,5)
        }
      }else if(i>0&&i<n){
        iron.tube([add(at,[0,-.15,0]),add(at,[0,.85,0]),add(at,[0,.864,0])],[.037,.035,.03],rail,9)
        stone.box(at,[.146,.135,.15],rgb(0x777a6e),2)
      }
      if(last){
        const attach=(v:Vec,y:number):Vec=>add(v,[high?.064:0,y,0])
        for(const y of (high?[.13,1.81]:[.336,.861])){
          const r=high?.009:y>.7?.033:.017
          iron.tube([attach(last,y),attach(at,y)],[r,r],rail,high?5:10)
        }
        if(high){
          const a=attach(last,.068),b=attach(at,.068)
          const w=Math.hypot(a[0]-b[0],a[2]-b[2])
          // The weave is shaded in metre coordinates on a slightly slack
          // panel. Open parts discard in the depth and shutter passes too.
          for(let k=0;k<=5;k++){
            const f=k/5
            const base=blend(a,b,f)
            for(let t=0;t<3;t++){
              const sway=Math.sin(f*Math.PI)
              const q=add(base,[sway*(t===1?.047:.016),.88*t-sway*.023,0])
              const v=links.vert(q,unit([b[2]-a[2],.025,a[0]-b[0]]),green,w*f,t*.88)
              if(k&&t)links.bridge(v-4,v-1)
            }
          }
        }
      }
      last=at
    }
  }
  stone.mesh(p.scene,'Trail concrete',p.plain)
  links.mesh(p.scene,'Fence diamonds',p.wire)
  iron.mesh(p.scene,'Trail green rails',p.iron)
}

export function trail(p:Palette){
  const curb=new Batch(),litter=new Batch(),rand=random(157)
  // Pavement borders and drain seams at the edges of the walk.
  for(const side of [-1,1]){
    for(let z=-144;z<144;z+=.52){
      const point=(dz:number,u:number,t:number):Vec=>[trailX(z+dz)+side*(1.437+u),bank(z+dz)+t,z+dz]
      const p0=point(0,0,.019),p1=point(.516,0,.019),p2=point(0,.119,.019),p3=point(.516,.119,.019)
      const tint=scale(rgb(0x969688),.84+.23*rand())
      curb.quad(p0,p1,p2,p3,tint,up,2,.516,.12)
      curb.quad(p0,p1,point(0,0,-.088),point(.516,0,-.088),scale(tint,.74),[-side,0,0],2,.516,.107)
      curb.quad(p2,p3,point(0,.119,-.118),point(.516,.119,-.118),scale(tint,.68),[side,0,0],2,.516,.13)
    }
  }
  curb.mesh(p.scene,'Edging blocks',p.plain)
  fence(p)

  // Thin curled leaves catch on the concrete edge and occasionally blow
  // across the walk. Each is bent about its central vein.
  const ochre=rgb(0xc6a45a),umber=rgb(0x66452a)
  for(let j=0;j<5600;j++){
    const z=rand()*281-140
    const dx=(rand()>.34?-1:1)*(rand()<.89?1.31+rand()**1.64*.84:rand()*1.381)
    const x=trailX(z)+dx
    const y=ground(x,z)+(Math.abs(dx)>1.43&&Math.abs(dx)<1.56?.025:.007)
    const a=TAU*rand(),size=.028+rand()*.114
    const colour=blend(umber,ochre,rand()**1.38)
    const start:Vec=[x,y,z]
    const axis=offset(start,a,size*.431,.0027)
    const end=offset(start,a,size,.008+rand()*.019)
    const v=litter.vert(start,up,scale(colour,.75))
    litter.vert(offset(axis,a+1.571,size*.19,.005),unit([.13,1,.37]),colour)
    litter.vert(axis,up,scale(colour,.94))
    litter.vert(offset(axis,a-1.571,size*.16,.0024),unit([-.15,1,-.37]),scale(colour,.8))
    litter.vert(end,up,scale(colour,1.142))
    litter.indices.push(v,v+1,v+2,v,v+2,v+3,v+1,v+4,v+2,v+2,v+4,v+3)
  }
  litter.mesh(p.scene,'Fallen leaves',p.plain)
  const pebble=new Batch(),instances:number[]=[]
  for(let j=0;j<3;j++){
    for(let i=0;i<6;i++){
      const ang=i*Math.PI/3
      const at=offset([0,-.16,0],ang,(j===1?1:.18)*(.75+rand()*.25),j*.38)
      pebble.vert(at,unit(at),scale(rgb(0x94806a),.75+.43*rand()))
      const k=6*j+i
      if(j<2)pebble.indices.push(k,k+6,j*6+(i+1)%6,k+6,(j+1)*6+(i+1)%6,j*6+(i+1)%6)
    }
  }
  for(let i=0;i<1850;i++){
    const z=rand()*293-146,x=trailX(z)+(rand()>.49?1:-1)*(1.565+rand()**1.5*1.31)
    const size=.013+.053*rand()**2
    place(instances,x,ground(x,z),z,rand()*6.28,size,size*.71,size*1.28)
  }
  pebble.mesh(p.scene,'Trail gravel',p.plain,instances)
}
