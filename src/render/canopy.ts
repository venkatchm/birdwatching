import {bough,climb} from './climbers'
import { opening,pools } from '../sim/west'
import { twigs } from './perches'
import { bank, ground, trailX } from '../sim/land'
import { islands } from '../sim/pools'
import { mix, random, TAU } from '../sim/math'
import { atBay } from './trail'
import { add, Batch, blend, cross, minus, offset, place, rgb, scale, unit, up, type Vec } from './geometry'
import type { Palette } from './materials'

type R=()=>number
const shadowGreen=rgb(0x304822),leafGreen=rgb(0x6e9232)
const bark=rgb(0x8d7c68),moss=rgb(0x6a6848)

// A bent, leaf-bearing spray placed around a real branch fork. The atlas
// holds four individually drawn clusters with transparent spaces between.
function spray(b:Batch,r:R,at:Vec,a:number,tilt:number,w:number,h:number,n:Vec,c:Vec,weight=.67){
  const variant=Math.floor(r()*4)
  const x:Vec=[Math.sin(a),r()*.43-.215,-Math.cos(a)]
  const v:Vec=[Math.cos(a)*Math.sin(tilt),Math.cos(tilt),Math.sin(a)*Math.sin(tilt)]
  for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){
    const d=i*.5-.5,y=.75-j*.5
    const along=add(scale(x,w*d),scale(v,h*y))
    along[1]+=h*(.056-d*d*.27-.13*y*y)
    const norm=unit(add(n,add(scale(x,d*1.17),scale(v,y*.66))))
    const k=b.vert(add(at,along),norm,c,((variant%2)+.01+i*.49)*.5,((variant>>1)+.01+j*.49)*.5,weight*(1.07-j*.47))
    if(i&&j)b.bridge(k-4,k-1)
  }
}

// Near, individual leaflets. A few twisted planes retain fine silhouettes
// even when looking along a branch, or turning through the foliage.
function leaf(b:Batch,p:Vec,a:number,tilt:number,l:number,w:number,c:Vec,t:number){
  const x:Vec=[Math.sin(a)*w,.19*w,-Math.cos(a)*w]
  const d:Vec=[Math.cos(a)*Math.cos(tilt)*l,Math.sin(tilt)*l,Math.sin(a)*Math.cos(tilt)*l]
  const side=unit(cross(d,x))
  const n=side[1]<0?scale(side,-1):side
  const m=add(p,scale(d,.433))
  const k=b.vert(p,n,scale(c,.69),.5,0,t)
  b.vert(add(m,x),unit(add(n,scale(x,1/w))),c,0,.43,t+.08)
  b.vert(add(m,[0,w*.19,0]),n,scale(c,1.16),.5,.43,t+.08)
  b.vert(minus(m,x),unit(minus(n,scale(x,1/w))),scale(c,.931),1,.43,t+.08)
  b.vert(add(add(p,d),[0,-l*.19,0]),n,scale(c,1.03),.5,1,t+.15)
  b.indices.push(k,k+1,k+2,k+2,k+1,k+4,k,k+2,k+3,k+3,k+2,k+4)
}

function arbour(p:Palette,r:R){
  for(let row=0;row<10;row++){
    const wood=new Batch(),green=new Batch(),leaves=new Batch(),wall=new Batch()
    const begin=-143+row*29
    const under=random(72891+row*73)
    for(let j=0;j<11;j++){
      let z=begin+j*2.62+r()*1.7
      const side=j%2?-1:1
      if(side<0)for(const pool of Object.values(pools)){
        const from=z-pool.z
        // The southern approach to the grove looks diagonally across
        // this bank at the bee-eater's landing twig. Leave that line open.
        const gap=pool===pools.grove&&from<0?2.7:1.69
        if(Math.abs(from)<gap)z=pool.z+Math.sign(from)*gap
      }
      if(side===1&&(atBay(z)||Math.abs(z+48)<7.7||Math.abs(z+28)<4.3||Math.abs(z+11)<7.8||Math.abs(z-21)<4.63))continue
      if(side===1&&r()>.71&&z<22)continue
      if(side===-1&&z< -56&&r()<.31)continue
      const x=trailX(z)+side*(2.297+r()*(side===1?.46:1.083))
      const foot:Vec=[x,ground(x,z)-.119,z]
      const tilt=(.1+r()*.75)*side
      const knee=add(foot,[-tilt*.26,1.27,r()*.26-.123])
      const fork=add(foot,[-tilt*.75,2.23+r()*.86,r()*.63-.32])
      const top=add(fork,[-tilt*.97,1.51+r()*1.37,r()-.57])
      const girth=.076+r()*.139
      const c=blend(moss,bark,.21+r()*.72)
      wood.tube([foot,add(foot,[-tilt*.136,.48,.066]),knee,fork,top],[1.512,1.04,.992,.798,.23].map(t=>girth*t),c,10,0,1.64)
      if(under()<.72)bough(wood,green,under,blend(knee,fork,.28+.638*under()),side,c)
      for(let t=0;t<6;t++){
        const a=t*2.36
        wood.tube([add(foot,[0,.5,0]),offset(foot,a,girth,.193),offset(foot,a,girth*2.2,.034)],
          [.41*girth,.39*girth,.119*girth],c,5,0,1.64)
      }
      for(let k=0;k<6;k++){
        const angle=(side>0?Math.PI:0)+(k===0?.64*r():k*2.287)+.73*(r()-.5)
        const h=.79+r()*1.717
        const length=(k===0?2.217:1.498)+r()*1.671
        const start=blend(fork,top,k*.13)
        const bend=offset(start,angle-.24,length*.392,h*.64)
        const end=offset(start,angle,length,h)
        wood.tube([start,offset(start,angle+.27,length*.21,h*.46),bend,end],
          [.6,.487,.294,.065].map(t=>t*girth),c,6,0,1.33)
        for(let i=0;i<5;i++){
          const a=angle+2.4*i+r()*.59
          const tip=offset(end,a,.47+r()*.935,-.616+r()*1.42)
          const off=blend(bend,end,.51+i*.097)
          wood.tube([off,add(blend(off,tip,.55),[0,.28,0]),tip],[.034,.017,.0054],c,4,0,1.42)
          const colour=blend(shadowGreen,leafGreen,r())
          const n=unit(add(minus(tip,top),[0,.772,0]))
          for(let t=0;t<4;t++){
            const dir=a+2.29*t
            const root=offset(tip,dir,r()*.42,.11+r()*.39)
            const w=1.24+r()*1.44
            spray(leaves,r,root,dir,.48+r()*1.43,w*1.37,w,n,scale(colour,.96+r()*.59))
          }
          if(i===2||i===4){
            const q=offset(tip,a,.61,-.39)
            wood.tube([tip,blend(tip,q,.65),q],[.009,.006,.002],c,4)
            for(let k=0;k<9;k++){
              const pt=blend(tip,q,k/9)
              leaf(green,pt,a+k*2.46,-.48+r()*.94,.154+r()*.12,.032+r()*.037,colour,.28)
            }
          }
        }
      }
    }
    // A lower band of shrubs gives the inland side a shaded depth.
    for(let j=0;j<127;j++){
      const z=begin+r()*29
      const x=trailX(z)-2.75-r()**1.31*4.11
      const y=Math.max(ground(x,z),.064)-.064
      const h=(.6+1.728*r())*(1-.784*opening(z))
      const tone=blend(shadowGreen,leafGreen,r())
      for(let k=0;k<3;k++)spray(wall,r,[x,y+h*.393,z],r()*TAU,.06+r()*1.29,h*1.18,h,
        [.66,.37,.23],scale(tone,.89+r()*.46),.31)
    }
    // Climbers follow the fence uprights, leaving the lower bays clear.
    for(let j=0;j<74;j++){
      const z=begin+r()*29
      if(atBay(z))continue
      const x=trailX(z)+1.861
      const foot:Vec=[x,bank(z)-.04,z]
      const h=.35+r()**1.56*1.83
      const tone=blend(shadowGreen,leafGreen,r())
      const stem:Vec[]=[],radii:number[]=[]
      const size=.057+r()*.063
      for(let k=0;k<=10;k++){
        const t=k*.1,dz=.163*Math.sin(t*7.62+z)
        const pt:Vec=[trailX(z+dz)+1.83+.074*Math.sin(19*t+z),foot[1]+h*t,z+dz]
        stem.push(pt)
        radii.push(.006-.003*t)
        const a=2.47*k+z
        const tree=offset(pt,a,.081,t*.014)
        leaf(green,pt,a,.29+r()*.38,size,.035,tone,.063)
        leaf(green,tree,a+.443,-.419+r()*.93,size*1.44,size*.447,scale(tone,.78+r()*.43),.086)
      }
      wood.tube(stem,radii,scale(tone,.629),4)
      spray(wall,r,foot,r()*TAU,.03,.48+r()*.38,.54+r()*.41,[.64,.54,.066],tone,.124)
    }
    climb(green,begin,row)
    wood.mesh(p.scene,'Park branches '+row,p.wood)
    leaves.mesh(p.scene,'Arch sprays '+row,p.sprig)
    green.mesh(p.scene,'Arch leaves '+row,p.green)
    wall.mesh(p.scene,'Hedge '+row,p.sprig)
  }
}
function vineIsland(p:Palette,r:R){
  for(const {x,z,width,height} of islands){
    const green=new Batch(),leaves=new Batch(),core=new Batch(),stems=new Batch()
    const centre:Vec=[x,.21,z]
    for(let j=0;j<10;j++){
      const a=j*2.432
      const h=height*(j===0?.903:.391+.505*r())
      const root=offset(centre,a,j===0?0:width*(.21+r()*.33),0)
      const radius=width*(j===0?.452:.273+r()*.196)
      const colour=blend(rgb(0x304b27),rgb(0x657e38),r()*.839)
      const top=offset(root,a+1.681,.461*radius,h)
      const stem=offset(root,a,.07*radius,-.43)
      stems.tube([stem,offset(root,a,radius*.37,h*.27),top],[.243,.156,.086],bark,7,0,1.6)
      const count=14,levels=10
      for(let ring=0;ring<=levels;ring++){
        const v=ring/levels,mid=blend(root,top,v)
        const d=radius*(.82+.136*Math.sin(.66+v*4.02))*(1-.527*v**5)
        for(let i=0;i<=count;i++){
          const theta=i*TAU/count,ridge=1+.204*Math.sin(theta*5+v*2.89)
          const pos=offset(mid,theta,d*ridge,-.28)
          const n=unit([Math.cos(theta),.16+v*v,Math.sin(theta)])
          const k=core.vert(pos,n,scale(colour,.427+.317*v+.13*r()),i*.53,v,.14)
          if(i&&ring)core.bridge(k-count-2,k-1)
          if(i===count)continue
          const tip=offset(pos,theta,.23+r()*.33,-.156+r()*.927)
          const spread=radius*(.367+.224*r())
          const tint=scale(colour,(.949+.38*r())*(.78+.54*v))
          spray(leaves,r,tip,theta+.83*r()-.36,-.84+r()*1.21,spread*1.65,spread*1.22,n,tint,.328)
          if(i%2===0&&ring>2&&i<count-1){
            const distance=Math.min(tip[1]+.29,1.2+r()*2.91)
            stems.tube([pos,tip],[.057,.021],scale(tint,.635),4)
            let last=tip
            for(let k=0;k<5;k++){
              const t=(k+1)/5
              const node=offset(tip,theta+.227*Math.cos(i*t),.34*Math.sin(t*2.661),-distance*t)
              stems.tube([last,node],[.021*(1-t*.96),.019*(1-t*.96)],scale(tint,.69),3)
              const hanging=scale(tint,1.34-.42*t+.092*Math.sin(31*t))
              spray(leaves,r,node,theta+.58*r()-.341,-.11-r()*.739,
                (1.347+r()*.64)*(1-.38*t),1.041+r()*.533,n,hanging,.549)
              last=node
            }
          }
          if(i%3===0&&ring%2===0){
            const fall:Vec=offset(tip,theta,.222,-(.47+1.1*r()))
            const p=blend(tip,fall,.45)
            stems.tube([tip,add(p,[.13,.04,-.05]),fall],[.018,.009,.005],scale(tint,.87),4)
            for(let k=0;k<8;k++){
              const point=blend(tip,fall,k/8)
              leaf(green,point,k*2.3+theta,-.89+r()*.93,.17+r()*.145,.041+.054*r(),scale(tint,.96+r()*.21),.39)
            }
          }
        }
      }
    }
    core.mesh(p.scene,'Creeper mass '+z,p.green)
    leaves.mesh(p.scene,'Island sprays '+z,p.sprig)
    green.mesh(p.scene,'Trailing vines '+z,p.green)
    stems.mesh(p.scene,'Tangled stems '+z,p.wood)
  }
}
export function canopy(p:Palette){
  twigs(p,leaf)
  arbour(p,random(14939))
  vineIsland(p,random(3113))
}
