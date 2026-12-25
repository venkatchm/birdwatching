import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { ground, openWater, spit, startZ, trailOffset, trailX } from '../sim/land'
import { hides,shelves } from '../sim/pools'
import { opening,pools } from '../sim/west'
import { atBay } from './trail'
import { wrack } from './wrack'
import { clamp, mix, random, smooth, TAU } from '../sim/math'
import { add, Batch, blend, minus, offset, place, rgb, scale, unit, up, type MatrixSet, type Vec } from './geometry'
import type { Palette } from './materials'

const green=rgb(0x5a8039),lime=rgb(0x8fa846),shade=rgb(0x314721)
const straw=rgb(0xd2b477),gold=rgb(0xe1c691)
type Rand=()=>number

/** A tapering ribbon with a twisted tip, a midrib, basal shade and bend. */
function blade(b:Batch,base:Vec,a:number,h:number,bow:number,width:number,col:Vec,rows:number,twist:number,droop:number){
  const phase=Math.sin(a*412.85)
  let prev=-1
  for(let j=0;j<=rows;j++){
    const t=j/rows
    const th=a+twist*t
    const p=offset(base,a,bow*(.25*t+.75*t*t),h*t*(1-droop*t*t))
    const w=width*(.54+.52*Math.sin(t*2.99))*(j===rows?.016:1)
    const l:Vec=[-w*Math.sin(th),0,w*Math.cos(th)]
    const n=unit([-Math.cos(th)*h*(1-3*droop*t*t),bow*(.1+1.5*t)+.15,-Math.sin(th)*h*(1-3*droop*t*t)])
    const c=scale(blend(col,straw,Math.max(0,phase)*t*t*.34),.32+.72*smooth(0,.83,t))
    const wind=h*t*t
    const first=b.vert(minus(p,l),unit(add(n,scale(l,-.53/width))),scale(c,.92),0,t,wind)
    if(rows>=4)b.vert(add(p,scale(n,w*.26)),n,scale(c,1.07),.5,t,wind)
    b.vert(add(p,l),unit(add(n,scale(l,.44/width))),c,1,t,wind)
    if(j){
      b.bridge(prev,first)
      if(rows>=4)b.bridge(prev+1,first+1)
    }
    prev=first
  }
}
function panicle(b:Batch,at:Vec,a:number,h:number,d:number,w:number,c:Vec){
  const source=offset(at,a,d*.88,h*.795)
  const tip=offset(at,a,d,h)
  b.tube([at,source,tip],[w,w*.7,w*.19],scale(c,.7),4,h*.49)
  for(let j=0;j<21;j++){
    const u=j/20
    const v=a+j*2.59
    const rt=blend(source,tip,u)
    const p=offset(rt,v,(.007+.024*(1-u))*h,.033*h)
    const l=offset(rt,v+.8,.008*h,.014*h)
    const k=b.vert(rt,up,scale(c,.65),0,0,h*.8)
    b.vert(l,up,c,.55,.66,h*.89)
    b.vert(p,up,c,1,1,h)
    b.indices.push(k,k+1,k+2)
  }
}
export function tussock(rand:Rand,dry:boolean,distant=false) {
  const b=new Batch()
  const count=distant?13:43
  for(let i=0;i<count;i++){
    const a=i*2.4
    const length=.24+rand()*.62
    const at=offset([0,-.045,0],a,rand()*.18,0)
    const base=dry?blend(rgb(0x8c692b),straw,rand()):blend(shade,lime,rand())
    blade(b,at,a,length,.08+rand()*.37,distant?.0094:.003+rand()*.006,base,distant?2:3,rand()-.5,rand()*.59)
  }
  if(!distant) for(let i=0;i<5;i++)panicle(b,[rand()*.13,0,rand()*.18],i*2.24,.68+.51*rand(),.16*rand()+.05,.0027,blend(straw,gold,rand()))
  return b
}

function typha(rand:Rand,old:boolean){
  const b=new Batch()
  for(let j=0;j<5;j++){
    const ang=j*2.4
    const root=offset([0,-.12,0],ang,.24*rand(),0)
    const h=.86+rand()*.99
    for(let k=0;k<6;k++){
      const a=ang+k*2.08
      const colour=old?blend(straw,rgb(0x96703a),rand()):blend(green,lime,rand())
      const dry=rand()<.13
      blade(b,root,a,h*(.44+rand()*.62),.12+rand()*.53,.008+rand()*.006,dry?straw:colour,5,rand()*.91-.46,dry?.68:.04+rand()*.22)
    }
    if(rand()>.69)continue
    const a=ang+.44,d=.096+rand()*.394
    const stalk=blend(rgb(0x726329),gold,rand()*.83)
    const h1=h+.275
    const end=offset(root,a,d,h1), from=offset(root,a,d*.842,h1-.191)
    b.tube([root,offset(root,a,d*.12,h1*.43),offset(root,a,d*.46,h1*.703),from,end,offset(end,a,d*.075,.084)],
      [.007,.006,.0053,.005,.004,.001],stalk,5,h1*.43)
    b.tube([offset(from,a,-.001,-.006),from,blend(from,end,.13),blend(from,end,.9),end,offset(end,a,.002,.009)],
      [.006,.011,.012,.012,.010,.004],blend(rgb(0x53311d),rgb(0x884d2a),rand()),7,h1*.54)
  }
  return b
}

function floating(rand:Rand){
  const b=new Batch()
  const c=rgb(0x48652e)
  for(let j=0;j<8;j++){
    const a=j*2.409+.38
    const r=.069+rand()*.11
    const y=rand()*.034
    const root=offset([0,0,0],a,r*.47,y)
    const colour=blend(c,rgb(0x95a644),rand())
    b.tube([[0,0,0],root],[.005,.004],c,3)
    for(let i=0;i<=5;i++){
      const t=i/5
      const w=r*.44*(.018+Math.sin(t*Math.PI)**.61)
      const spine=offset(root,a,t*r,(t*t+.21*Math.sin(t*3))*(.037+.024*Math.sin(19.*a)))
      const l=offset(spine,a+1.57,w,w*.184)
      const rr=offset(spine,a-1.57,w,w*.184)
      const idx=b.vert(l,[.13,1,.18],colour,0,t,.024)
      b.vert(spine,up,scale(colour,1.14),.5,t,.021)
      b.vert(rr,[-.13,1,-.18],scale(colour,.89),1,t,.02)
      if(i){b.bridge(idx-3,idx);b.bridge(idx-2,idx+1)}
    }
  }
  return b
}

type InstanceType='rush'|'gold'|'grass'|'straw'|'raft'|'distant'|'dry'
type Cluster={mesh:Mesh,z:number,range:number}
export function wetlands(p:Palette) {
  const rand=random(18023)
  const clumps:Record<InstanceType,Batch>={
    rush:typha(rand,false),gold:typha(rand,true),
    grass:tussock(rand,false),straw:tussock(rand,true),
    raft:floating(rand),distant:tussock(rand,false,true),dry:tussock(rand,true,true)
  }
  const instances=new Map<string,{type:InstanceType,xforms:MatrixSet,z:number}>()
  const clusters:Cluster[]=wrack(p)
  function grow(type:InstanceType,x:number,z:number,h:number,w=h){
    const rare=hides.find(site=>Math.abs(site.z-z)<2.83&&x<site.x+1)
    const pool=shelves.find(([u,v,dx,dz])=>Math.abs(x-u)<dx+.47&&Math.abs(z-v)<dz+.34)
    const delta=trailOffset(x,z)
    if(delta<0&&delta>-9&&type!=='raft')h*=1-.62*opening(z)
    const sightline=delta>0&&delta<9.8&&atBay(z)
    if(type!=='raft'&&delta>0){
      if(rare||pool||(x< -43.1&&z> -18.4&&z< -4.1)||(x< -43&&z>18.04&&z<24.49)){
        rand()
        return
      }
      if(sightline&&(type==='rush'||type==='gold'))h*=.26
      if(Math.abs(x+47.81)<4.94&&Math.abs(z+51)<5.23)h*=.32
    }
    if(type==='raft'&&(pool||rare)){
      rand()
      return
    }
    const layer=type==='dry'||type==='distant'?65:type==='rush'||type==='gold'?30:19
    const z0=Math.round(z/layer)*layer
    const key=type+'/'+z0
    if(!instances.has(key))instances.set(key,{type,xforms:[],z:z0})
    const y=type==='raft'?.005:ground(x,z)
    place(instances.get(key)!.xforms,x,y,z,rand()*TAU,w,h,w)
  }
  // Gradual margins, broken at the mudflat and natural viewing niches.
  for(let k=0;k<2950;k++){
    const z=rand()*300-150, bank=rand()>.36?1:-1
    const d=1.83+rand()**1.9*2.18
    const x=trailX(z)+bank*d
    if(bank===1 && (Math.abs(z+28)<1.9 || Math.abs(z-startZ)<1.52))continue
    const dry=rand()*.76+Math.sin(z*.62)*.24>.636
    const h=.14+.2*rand()+smooth(1.9,2.8,d)*(.48+rand()*.71)
    if(ground(x,z)<-.08)continue
    grow(dry?'straw':'grass',x,z,h,.56+rand()*.7)
  }
  for(let i=0;i<305;i++){
    const z=-147+rand()*294,dx=(rand()>.34?1:-1)*(2.42+rand()*4.2)
    const x=trailX(z)+dx
    if(dx>0 && (Math.abs(z-startZ)<5.9 || Math.abs(z+28)<3.67))continue
    const dry=rand()<.147
    for(let k=0;k<3+rand()*7;k++){
      const x1=x+(rand()-.5)*1.82,z1=z+(rand()-.5)*2.72
      // Preserve the seeded placement stream beyond the new western pools.
      const y=ground(x1,z1,true)
      if(Math.abs(trailOffset(x1,z1))<2.56 || y<-.196)continue
      grow(dry?'gold':'rush',x1,z1,.52+rand()*.68,.6+rand()*.74)
    }
  }
  // Two clusters bracketing the first open pool.
  for(const [x,z,h] of [[-64.43,-45.05,.79],[-64.92,-45.62,.8],[-63.68,-44.42,.91],[-64.08,-45.1,.81],
    [-67.7,-49.84,.92],[-67.2,-50.14,1.16],[-66.83,-50.1,.82],[-65.61,-51.82,.67],[-67.24,-49.65,.72]]){
    grow(rand()<.35?'gold':'rush',x,z,h)
  }
  for(let j=0;j<10;j++){
    grow(j%3===0?'grass':'straw',-67.64+rand()*1.29,-47.52+rand()*.98,.23+.56*rand())
  }
  for(let i=0;i<480;i++){
    const z=-144+rand()*288
    const x=trailX(z)+3+rand()**1.5*32
    const n=3+rand()**2*27,rad=.11*n
    for(let j=0;j<n;j++){
      const x1=x+(rand()-.5)*rad,z1=z+(rand()-.5)*rad*1.33
      const y=ground(x1,z1)
      if(y>-.019 || y<-.28 || Math.hypot(x1+63.15,z1+48)<1.68)continue
      grow('raft',x1,z1,.26+.56*rand())
    }
  }
  // Islands and strips in herbaceous wetland. Keep the open-water channels.
  for(let i=0;i<14500;i++){
    const x=rand()*235-110,z=rand()*310-155
    const dx=trailOffset(x,z)
    if(dx>-6 && dx<14)continue
    const y=ground(x,z,true),open=openWater(x,z)
    if(y<-.095 || (y<.035 && rand()<open))continue
    const patch=.82+.25*Math.sin(x*.43+z*.71)+.24*Math.sin(z*1.9)
    const dry=rand()*.71+.28*Math.sin(z*.26+x*.11)>.53
    for(let i=0;i<2;i++)grow(dry?'dry':'distant',x+rand()*.8,z+rand()*1.36,
      (.54+rand()*.88)*patch,1.32+rand()*1.43)
  }
  for(let i=0;i<95;i++){
    const z=-48.5+rand()*3.61,dx=2.11+rand()*1.65
    const h=.083+.56*rand()**1.62
    grow(rand()<.47?'grass':'straw',trailX(z)+dx,z,h,.28+rand()*.64)
  }
  // Long-lens detail on the closer islands. Slender emergent blades and
  // spent seed heads interrupt the outlines of the broader distant grasses.
  const edge=random(347)
  for(let i=0;i<2100;i++){
    const z=edge()*290-145,x=trailX(z)+14+edge()*34
    const y=ground(x,z)
    if(y<-.095 || y>.09)continue
    for(let j=0;j<1+edge()*2.5;j++){
      const xx=x+edge()-.5,zz=z+edge()*1.86-.91
      if(ground(xx,zz)<-.09)continue
      const dry=edge()<.23
      if(edge()<.23)grow(dry?'gold':'rush',xx,zz,.46+edge()*.66,.62+edge()*.62)
      else grow(dry?'straw':'grass',xx,zz,.44+edge()*.76,.56+edge()*.83)
    }
  }
  const drift=random(92373)
  for(const pool of Object.values(pools)){
    for(let i=0;i<46;i++){
      const angle=drift()*TAU
      const cx=pool.x+Math.sin(angle)*(7.7+drift()*1.6)
      const cz=pool.z+Math.cos(angle)*(6.3+drift()*1.6)
      for(let j=0;j<13;j++){
        const x=cx+drift()*1.67-.85,z=cz+drift()*1.28-.64
        if(ground(x,z)<-.049&&trailOffset(x,z)<-5.3)grow('raft',x,z,.314+drift()*.61)
      }
    }
  }
  mudflat(p)
  for(const [key,{type,xforms,z}] of instances) {
    const mesh=clumps[type].mesh(p.scene,key,type==='raft'?p.leaf:p.green,xforms)
    const range=type==='dry'||type==='distant'?245:type==='rush'||type==='gold'?49:type==='raft'?27:33
    clusters.push({mesh,z,range})
  }
  const counts=clusters.map(c=>c.mesh.thinInstanceCount)
  let last=''
  return (z:number,quality:string,power:number)=>{
    if(quality!==last){
      clusters.forEach((c,i)=>c.mesh.thinInstanceCount=Math.ceil(counts[i]*(quality==='light'?.47:quality==='balanced'?.76:1)))
      last=quality
    }
    for(const c of clusters)c.mesh.setEnabled(Math.abs(c.z-z)<c.range*(quality==='light'?.76:1)*clamp(power*.55,1,1.6))
  }
}

function mudflat(p:Palette){
  // A scattering of reed litter, small clods and new shoots. Keep a free
  // strip along the line of the wagtail's short feeding runs.
  const rand=random(4287)
  const mud=new Batch(),shoots=new Batch()
  const peat=rgb(0x46382a),silt=rgb(0x958770),oldStem=rgb(0xb89a63)
  for(let k=0;k<520;k++){
    const x=spit.x+(rand()-.5)*5.6,z=spit.z+(rand()-.5)*4.6
    const y=ground(x,z)
    if(y<-.002 || y>.085 || trailOffset(x,z)<2.7)continue
    const near=Math.abs(x-spit.x)<.14&&Math.abs(z-spit.z)<1.31
    const ang=rand()*TAU
    const pos:Vec=[x,y,z]
    if(k<86 && !near){
      const a=rand()<.65?2.5+rand()*.96:ang
      const length=.02+.144*rand()**1.7,r=.0007+.0021*rand()
      const lift=rand()<.073?rand()*.057:.0007
      const stem=[offset(pos,a,0,-r),offset(pos,a,length*.48,r*.7),offset(pos,a+.058,length,lift)]
      for(const v of stem)v[1]+=ground(v[0],v[2])-y
      mud.tube(stem,[r*1.24,r,r*.56],blend(peat,oldStem,.34+rand()*.62),4)
      if(rand()<.24)shoots.tube([pos,offset(pos,a+.9,.016,.018),offset(pos,a+.93,.043,.027)],[r,r*.74,r*.16],oldStem,4)
    }else if(k<144 && !near){
      for(let j=0;j<4+rand()*3;j++){
        const h=.007+rand()*.047
        blade(shoots,pos,ang+2.36*j,h,h*(.24+.67*rand()),.0013+rand()*.0017,blend(green,lime,rand()),3,.6*rand(),.42*rand())
      }
    }else{
      const width=(.0017+rand()**2*.014)*(near?.44:1)
      const h=width*(.33+rand()*.33)
      const c=blend(peat,silt,rand()**2)
      for(let i=0;i<=7;i++){
        const a=ang+i*TAU/7
        const radius=width*(.77+.36*Math.cos(3*a)+.14*Math.sin(a))
        const n:Vec=[Math.cos(a),.3,Math.sin(a)]
        const l=mud.vert(offset(pos,a,radius,-h*.37),unit(n),scale(c,.36))
        mud.vert(offset(pos,a,radius*.736,h*.69),unit(add(n,up)),c)
        mud.vert(offset(pos,a,.0,h),up,c)
        if(i){mud.bridge(l-3,l);mud.bridge(l-2,l+1)}
      }
    }
  }
  mud.mesh(p.scene,'Silt and reed litter',p.plain)
  shoots.mesh(p.scene,'New shoots',p.green)
}
