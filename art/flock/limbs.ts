import { add, color, lerp, mul, pose, sub, tilt, type V, type Sculpture } from '../birds/sculpt'
import { clamp, mix, smooth } from '../../src/sim/math'
import type { Rig } from './frame'
import { coal, paper } from './plumage'

export function feet(m:Sculpture,s:Rig){
  const {f,id,c,body,drop}=s
  const {width:W,depth:D,height:H,toe,leg,build}=f
  const toes=id==='reef'?color('d6ab39'):c.leg
  const legTone=(u:number)=>id==='reef'?lerp(c.leg,toes,smooth(.69,.97,u)):id==='moorhen'?lerp(c.leg,color('d3412b'),smooth(.18,.38,u)*(1-smooth(.4,.52,u))):c.leg
  const web=s.duck||id==='pelican'
  const raptor=id==='harrier',jacana=build==='jacana',stilt=id==='stilt'
  const radius=f.head*(stilt?.081:s.shore?.086:jacana?.106:web?.194:raptor?.162:.148)
  const thick=web||raptor||id==='swamphen'
  for(const side of [-1,1]){
    const part=3*side
    const offset=(web?-.31:raptor?-.084:-.04)*f.axis
    const hip:V=[side*W*.417,H-D*.56,offset]
    const standing:V=[side*W*.467,leg*.973+radius,-leg*(stilt?.126:.275)+offset]
    const toeBase:V=[side*W*.51,radius*1.24,offset+leg*(.017+side*(web?.27:stilt?.093:.179))]
    const tarsus:V=[side*W*.53,standing[1]-.183*drop,standing[2]-.73*drop]
    const tucked=raptor||s.duck||id==='pelican'
    const reach=tucked?H*.892:H-D*.35
    const flown:V=[side*W*.368,H-D*(tucked?.64:.369),offset-reach*(s.heron||s.bittern||build==='stork'||build==='ibis'?1.182:1)]
    const base=body([side*W*.394,-D*.643,offset],2)
    function legPose(p:V,k:number,u:number):V {
      if(k===0)return p
      if(k===1){
        const low=clamp((standing[1]-p[1])/(standing[1]-toeBase[1]))
        const d=lerp([0,-drop,0],sub(tarsus,standing),clamp(u/.43))
        return add(p,mul(d,1-low))
      }
      const t=clamp((hip[1]-p[1])/(hip[1]-toeBase[1]),-.3,1.02)
      const offsetZ=p[2]-mix(hip[2],toeBase[2],t)
      const path=lerp(base,flown,t)
      return [path[0]+p[0]-mix(hip[0],toeBase[0],t),
        path[1]-offsetZ*(tucked?.39:.65)-Math.sin(t*Math.PI)*D*(tucked?.321:.22),path[2]]
    }
    function footPose(p:V,k:number){
      if(k!==2)return p
      const [x,y,z]=sub(p,toeBase)
      return add(flown,[x*(jacana?.252:.543),y*.7-z*(tucked?.057:stilt?.211:.09),-Math.abs(z)*(tucked?.69:.962)])
    }
    const thigh=lerp(hip,standing,tucked?.548:id==='stilt'?.216:.307)
    const feather=(id==='harrier'||id==='waterhen'||s.duck)?c.belly:lerp(c.belly,c.breast,.38)
    const d=radius
    m.tube([[...add(hip,[0,D*.35,0]),d*4.7],[...hip,d*3.61],[...lerp(hip,thigh,.76),d*(thick?1.89:1.41)],[...thigh,d*.982]],
      feather,(p,k,u)=>legPose(p,k,u*.177),part,()=>.06,12,9)
    m.tube([[...hip,d*1.52],[...lerp(hip,standing,.589),d],[...lerp(hip,standing,.915),d*1.07],
      [...standing,d*1.54],[...lerp(standing,toeBase,.095),d*1.068],[...lerp(standing,toeBase,.62),d*.917],
      [...lerp(standing,toeBase,.95),d*.972],[...toeBase,d*1.338]],
      (u,v)=>mul(legTone(u),.93+.079*Math.cos(v*12.32+u*37.91)),legPose,part,u=>smooth(.02,.97,u),10,21)
    if(m.detailed)for(let i=1;i<12;i++){
      const t=i/13
      const mid=lerp(standing,toeBase,t)
      m.oval(mid,[d*1.04,d*.24,d*1.023],mul(c.leg,1.157),(p,k)=>legPose(p,k,.43+t*.57),part,.32+.68*t,4,6)
    }
    const ends:V[]=[]
    const digits=stilt?3:4
    const big=jacana||id==='swamphen'
    for(let i=0;i<digits;i++){
      const rear=i===3
      const length=toe*(rear?(big?-.79:web?-.24:raptor?-.591:-.394):i===1?1:big?.515:.683)
      const spread=toe*side*(rear?-.113:(i-1)*(big?.668:web?.621:.445))
      const thick=d*(raptor?.934:jacana?.535:.748)
      const end:V=[toeBase[0]+spread,thick*.71,toeBase[2]+length]
      ends.push(end)
      const mid=add(lerp(toeBase,end,.48),[0,d*(raptor?.86:.127),0])
      const claw=add(end,[spread*.095,-thick*.63,Math.sign(length)*toe*(raptor?.174:jacana?.161:.104)])
      m.tube([[...toeBase,thick*1.254],[...mid,thick*.904],[...lerp(mid,end,.74),thick*.709],[...end,thick*.612]],
        toes,footPose,part,()=>1,7,7)
      if(m.detailed)m.tube([[...end,thick*.717],[...add(lerp(end,claw,.39),[0,thick*(raptor?.961:.29),0]),thick*.514],[...claw,.04]],
        raptor?coal:mul(c.leg,.635),footPose,part,()=>1,6,5)
      if(id==='coot')for(let j=0;j<3;j++){
        const at=lerp(toeBase,end,.23+j*.27)
        m.oval(at,[toe*.096,toe*.017,toe*.15],c.leg,footPose,part,1,6,7)
      }
    }
    if(web)for(let i=0;i<(id==='pelican'?3:2);i++){
      m.grid(7,6,(t,v)=>{
        const p=lerp(toeBase,lerp(ends[i],ends[i+1],v),t*(1-.138*Math.sin(Math.PI*v)))
        return {xyz:pose(k=>footPose(p,k)),c:mul(c.leg,.795+.19*t),part}
      },side===1)
    }
  }
}

export function tail(m:Sculpture,s:Rig){
  const {id,f,c,body}=s
  const base:V=[0,-.71*f.axis*Math.sin(f.angle),-.71*f.axis]
  const rail=f.build==='rail'||f.build==='jacana'
  const harrier=id==='harrier',pintail=id==='pintail'
  const count=m.detailed?12:6
  for(let i=0;i<count;i++){
    const r=2*i/(count-1)-1
    const inner=Math.abs(r)
    const spike=inner<1.1/(count-1)
    const len=f.tail*(1-inner**2*(harrier?.156:.094))*(pintail?s.female?1.373-.28*inner:spike?1.279:.723:1)
    const slope=rail?(id==='waterhen'||id==='moorhen'?.821:id==='coot'?.44:.369):harrier?-.479:id==='commonSand'?-.16:s.duck?.091:-.126
    m.grid(9,5,(u,v)=>{
      const q=v*2-1
      const t=u*(1-.063*q*q)
      const width=f.width*(harrier?2.41:2.79)/count*(.571+.42*Math.sin(t*2.69))
      const lift=f.width*(-inner*inner*.123+.04*(1-q*q))
      const xyz=pose(k=>{
        const spread=k===2?(harrier?2.393:1.24):.619
        const x=q*width+f.width*r*(.432+t*spread)
        return add(body(base,k),tilt([x,lift,-t*len],k===2?.016:slope+(k===1?.38:0)))
      })
      let pigment=c.tail
      if((id==='woodSand'||id==='marshSand')&&Math.sin(u*31)>0) pigment=paper
      if((pintail&&!s.female||id==='stilt')&&inner>.713)pigment=paper
      if(s.female&&pintail)pigment=lerp(pigment,paper,smooth(.708,1,Math.abs(q))*.67)
      if(id==='swamphen'||id==='waterhen')pigment=lerp(c.tail,id==='waterhen'?color('b96231'):paper,smooth(.73,.95,inner))
      if(harrier)pigment=lerp(c.tail,color('957557'),smooth(.91,1,u)*.67)
      return {xyz,c:mul(pigment,.94+.06*t-.119*q*q),part:2,weight:t}
    },true)
  }
}
