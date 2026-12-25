import {smooth,clamp} from '../../src/sim/math'
import {color,curve,add,lerp,mul,type V,type Knot,type Sculpture} from '../birds/sculpt'
import {paper,coal} from '../flock/plumage'
import type {Percher} from './frame'

function mandibles(m:Sculpture,s:Percher){
  const {R,f,c,face,roller,myna,bee,king}=s
  const w=f.bw*.5,d=f.bd*.5
  const series=roller?
    [[-.2,-.159,1.19,.773],[0,-.132,1.31,1.03],[.24,-.109,.929,.941],[.5,-.145,.773,.69],
      [.73,-.204,.502,.493],[.931,-.248,.27,.347],[1,-.379,.024,.064]]:
    myna?
    [[-.37,-.185,1.12,.73],[-.05,-.141,1.33,1.021],[.19,-.077,1,.94],[.57,-.081,.781,.651],[.88,-.159,.34,.335],[1,-.19,.074,.08]]:
    king?
    [[-.186,-.248,1.26,.69],[0,-.179,1.211,1.064],[.167,-.161,1.074,.948],[.423,-.13,.768,.684],
      [.713,-.093,.519,.376],[.936,-.064,.191,.157],[1,-.069,.018,.025]]:
    [[-.196,-.128,1.236,1.177],[0,-.134,1.055,1],[.24,-.168,.818,.847],[.537,-.215,.603,.641],
      [.854,-.339,.341,.39],[1,-.459,.03,.054]]
  const path:Knot[]=series.map(([t,h,bw,bd])=>[R*.851+f.bill*t*(myna?1.105:1),h*R,bw*w,bd*d])
  const ochre=color('f3cc5b'),coral=color('e04a2b')
  m.loft([path],(_,u,a)=>{
    const h=Math.sin(a)
    const shadow=1-smooth(.006,.14,Math.abs(h+.032))
    let tone=c.bill
    if(king)tone=lerp(c.bill,coral,clamp(.29-.52*h+.147*u))
    if(myna)tone=lerp(c.bill,ochre,clamp(.36-.44*h+.217*u))
    if(roller)tone=lerp(c.bill,color('b49b7c'),smooth(.24,.82,-h)*.55)
    return mul(tone,(1-.51*shadow)*(.872+.17*u+.124*h))
  },m.detailed?32:21,m.detailed?24:15,{jaws:true,part:7,place:face,bend:bee})
  for(const side of [-1,1]){
    const [z,y,r,h]=path[2]
    m.oval([r*.96*side,y+.321*h,z],[r*.118,h*.126,.048*f.bill],mul(c.bill,.347),face,7,1,5,7)
    if(m.detailed&&(roller||bee)){
      for(let k=0;k<9;k++){
        m.tube([[side*R*.446,-R*(.064+k*.026),R*.76,.014*R],[side*R*(.44+k*.018),-k*R*.049,R*(1.18+.027*k),.025]],
          coal,face,1,()=>1,4,3)
      }
    }
  }
}

export function face(m:Sculpture,s:Percher){
  const {R:r,roller,bee,myna,king,c,face}=s
  const l=king?1.166:bee?1.149:myna?1.128:1.019
  const skull:Knot[]=[[-1.13,-.135,.005,.008],[-.941,-.072,.62,.61],[-.592,.015,.916,.899],
    [-.263,.041,.986,.97],[.087,.048,.996,.978],[.366,.046,.936,.879],
    [.616,.022,.803,.744],[.829,-.043,.611,.492],[.98,-.118,.366,.278],[1.141,-.12,.016,.022]]
  for(const q of skull){
    const t=q[0]
    q[0]*=l*r;q[1]*=r;q[2]*=r*(king?.944:.971);q[3]*=r
    if(king||bee)q[3]*=t>0?.876:.988
    if(roller&&t>0)q[1]-=.066*t*r
  }
  m.loft([skull],(p,u,a)=>{
    const z=(p[2]-s.skull[0][2])/r,h=(p[1]-s.skull[0][1])/r
    let base=c.head
    if(roller){
      const crown=smooth(.121,.267,h-.26*z)
      base=lerp(color('c29371'),c.head,crown)
      const brow=smooth(.356,.61,z)*(1-smooth(.064,.324,Math.abs(h-.194)))
      base=lerp(base,color('ddc3a4'),brow)
      const streak=(Math.max(0,Math.cos(23*a+u*21.1)))**8
      base=lerp(base,paper,smooth(.0,.38,-h)*(.428+.527*streak))
    }
    if(king)base=lerp(c.head,paper,smooth(.279,.833,-h)*smooth(-.04,.48,z))
    if(myna){
      base=lerp(c.head,color('3b3732'),.33*smooth(.138,.854,h))
      const upper=.22+.061*smooth(.25,.736,z)
      const lower=-.178+.344*(1-smooth(-.493,.35,z))
      const band=smooth(lower-.046,lower+.031,h)*(1-smooth(upper-.051,upper+.024,h))
      const mask=band*smooth(-.506,-.164,z)*(1-smooth(.504,.67,z))
      base=lerp(base,color('f6b22a'),mask)
    }
    if(bee){
      base=lerp(c.neck,lerp(c.back,c.head,.58+.35*Math.sin(u*3)),smooth(-.383,.027,h))
      const stripe=1-smooth(.105,.223,Math.abs(h-(.155-.136*z)))
      base=lerp(base,color('171a18'),stripe*smooth(-1.16,-.461,z))
    }
    return mul(base,1+.028*Math.cos(a*12+u*28)+.043*Math.sin(a))
  },m.detailed?45:25,m.detailed?54:26,{part:1,place:face})
  const radius=(king?.162:bee?.187:myna?.168:.175)*r
  const [z,y,x]=curve(skull,bee?.506:king?.571:.554)
  for(const side of [-1,1]){
    const centre:V=[side*(x-.028*r),y+(bee?.06:myna?.057:.089)*r,z]
    const at=(dx:number,dy=0,dz=0):V=>add(centre,[side*dx*radius,dy*radius,dz*radius])
    if(myna){
      // Bare yellow orbital skin sweeps back to a point behind the eye.
      const gold=color('e6aa1c')
      m.oval(at(-.116,-.114,-.067),[.366*radius,1.24*radius,1.39*radius],gold,face,1,1,12,17)
    }
    if(roller){
      m.oval(at(-.115,-.054),[.326*radius,radius*1.223,radius*1.557],color('a96638'),face,1)
      m.tube([[...at(-.026,1.15,-1.6),radius*.046],[...at(.028,1.19,.421),radius*.248],
        [...at(-1.614,.69,2.731),radius*.19]],color('91aaa1'),face,1)
    }
    if(bee)m.oval(at(-.176),[.437*radius,1.181*radius,1.477*radius],coal,face,1)
    m.oval(centre,[radius*.364,radius,radius*1.039],coal,face,6,1,10,14)
    m.oval(at(.15),[radius*.328,radius*.897,radius*.923],c.iris,face,6,1,9,13)
    m.oval(at(.327,.013,.1),[radius*.203,radius*(bee?.582:.691),radius*(bee?.595:.709)],color('07080a'),face,6,1,11,16)
    if(m.detailed)m.oval(at(.519,.32,.17),[radius*.039,radius*.103,radius*.137],paper,face,6,1,5,7)
  }
  mandibles(m,s)
}
