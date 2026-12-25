import { random, TAU } from '../sim/math'
import { ground, snags, trailX } from '../sim/land'
import type { Palette } from './materials'
import { roost } from '../sim/pools'
import { grove } from './grove'
import { outskirts,roofline } from './roofline'
import { add, Batch, blend, minus, offset, place, rgb, scale, unit, up, type MatrixSet, type Vec } from './geometry'

type R=()=>number
const bark=rgb(0x6e6152), twig=rgb(0xa09379), iron=rgb(0x433e39)
function log(b:Batch,rand:R,top:Vec,reach:number,height:number) {
  const pos=(x:number,y:number,z:number):Vec=>add(top,[x*reach,y*height,z*reach])
  const home=pos(-.12,-.16,.52)
  const knot=pos(-.14,-.46,.59)
  // Keep each branch junction, but ease the corners and fleck the exposed
  // tips. Breaks and surface detail have their own random stream.
  const rough=random((top[0]*1739+top[2]*1937)|0)
  function wood(points:Vec[],radii:number[],color:Vec,sides:number,grain:number){
    const curve:Vec[]=[],r:number[]=[]
    for(let i=0;i<points.length-1;i++){
      const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)]
      const n=sides>7?7:3
      for(let j=0;j<n;j++){
        const t=j/n
        const v=b.map((p,k)=>p+.5*t*(c[k]-a[k]+t*(2*a[k]-5*p+4*c[k]-d[k]+t*(3*p-3*c[k]+d[k]-a[k])))) as Vec
        const width=(radii[i]+(radii[i+1]-radii[i])*t)
        if(j)curve.push(offset(v,rough()*TAU,width*rough()*.093,width*(rough()-.5)*.087))
        else curve.push(v)
        r.push(width*(.96+rough()*.092))
      }
    }
    const tip=points[points.length-1],width=radii[radii.length-1]
    curve.push(tip)
    r.push(width*.67)
    b.tube(curve,r,color,sides,0,grain)
  }
  wood([pos(-.38,-top[1]/height-.33,.64),knot,home,pos(.015,-.073,0),pos(.18,-.133,-.35),pos(.22,-.108,-.61),pos(.29,-.22,-.77)],
    [.175,.132,.112,.081,.043,.039,.008].map(x=>x*reach),twig,13,1.74)
  function fork(v:Vec,r:number,dir:number,len:number,bias:number,depth:number){
    const mid=offset(v,dir,len*.29,len*.44*bias),to=offset(mid,dir+.61*(rand()-.5),len*.38,len*.42*bias)
    wood([v,mid,to],[r,r*.74,r*(depth?.51:.21)],blend(bark,twig,rand()),7,2.32)
    if(depth===0&&rough()<.55){
      const hook=offset(mid,dir+1.81,.084*reach,.074*reach*rough())
      wood([mid,hook,offset(hook,dir+2.1,.055*reach,.094*height*rough())],[r*.42,r*.19,.0014],twig,4,2.6)
    }
    if(depth>0){
      fork(to,r*.56,dir+(rand()-.5)*1.7,len*(.52+rand()*.38),bias*.53+.61*rand(),depth-1)
      fork(to,r*.46,dir+1.37+rand()*2.69,len*(.45+rand()*.38),rand()*1.49-.36,depth-1)
    }
  }
  fork(home,.073*reach,1.23,1.08*height,.89,3)
  fork(home,.064*reach,-.46,.72*height,.94,3)
  fork(pos(.012,-.1,.19),.025*reach,.25,.33*reach,.235,1)
  fork(knot,.046*reach,.6,.89*reach,.27,2)
  fork(pos(.18,-.133,-.35),.023*reach,-2.21,.39*reach,.23,2)
  for(let i=0;i<3;i++)fork(knot,.057*reach,i*2.14,.84*reach,-1,1)
}

// Tall trunks and compound arching fronds. Only distant crowns use cutouts.
function coconut(rand:R,far=false){
  const stem=new Batch(),crown=new Batch()
  const top:Vec=[.42,10.6,-.24]
  stem.tube([[0,-.22,0],[.09,.65,0],[.36,2.6,.1],[.61,5.33,.16],[.57,8.8,-.06],top],
    [.42,.29,.22,.181,.156,.22],rgb(0x837263),11,-1)
  for(let j=0;j<(far?12:19);j++){
    const a=j*2.4
    const spread=2.3+rand()*2
    const h1=1.4+rand()*4.2
    const h2=3.15+rand()*2
    const brown=j%8===0
    const color=brown?rgb(0x795432):blend(rgb(0x2c4321),rgb(0x647232),rand())
    const at=(t:number)=>offset(top,a,t*spread,h1*t-h2*t*t)
    if(far){
      for(let j=0;j<5;j++){
        const p=at(j/5),q=at((j+1)/5)
        const d=j===4?.04:.53
        crown.quad(offset(p,a+1.57,.5,-.19),offset(p,a-1.57,.59,-.33),offset(q,a+1.57,d,-.2),offset(q,a-1.57,d,-.25),color,up)
      }
      continue
    }
    const rod=Array.from({length:6},(_,i)=>at(i/5))
    stem.tube(rod,[.093,.075,.051,.035,.023,.008],color,5)
    for(let k=0;k<41;k++){
      const u=.055+k*.0229
      const factor=(.5+.58*Math.sin(u*3.142))*(1-.55*u)
      for(const side of [-1,1]){
        const width=.88*factor
        const start=at(u), end=at(u+.019+.004*Math.sin(k*73))
        const b=a+side*(.73+rand()*.35)
        const p=offset(start,b,width*(.84+.39*rand()),-(rand()*.74+.32)*factor)
        const m=offset(blend(start,p,.59),b,.049,.095+rand()*.11)
        const tint=scale(color,.62+.44*rand())
        const n:Vec=[.32*Math.sin(b),.48+rand()*.36,.51*Math.cos(b)]
        const i=crown.vert(start,n,tint,0,.09,u*.4)
        crown.vert(end,n,tint,1,.16,u*.4)
        crown.vert(m,n,tint,0,.6,u*.76)
        crown.vert(add(m,scale(minus(end,start),.54)),n,tint,1,.6,u*.78)
        crown.vert(p,n,tint,.5,1,u*1.4)
        crown.bridge(i,i+2);crown.indices.push(i+2,i+3,i+4)
      }
    }
  }
  return {stem,crown}
}

// On a single-sample phone screen, cables thinner than a pixel turn into
// dashes. Use the same centre lines and radii, with room on either side
// for the fragment shader to integrate the visible width of each strand.
class CableBatch extends Batch {
  override tube(points:Vec[],radii:number[],col:Vec){
    points.forEach((point,i)=>{
      const along=unit(minus(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]))
      const j=this.vert(point,along,col,-.65,radii[i])
      this.vert(point,along,col,.65,radii[i])
      if(i)this.bridge(j-2,j)
    })
  }
}
function tower(b:Batch,x:number,z:number,h:number) {
  const point=(t:number,sx:number,sz:number):Vec=>[x+sx*(2.36-t*1.96),t*h,z+sz*(2.36-t*1.96)]
  for(const i of [-1,1])for(const j of [-1,1]){
    b.tube([point(0,i,j),point(1,i,j)],[.11,.056],iron,3)
    for(let k=0;k<9;k++){
      const t=k/9
      b.tube([point(t,i,j),point(t+1/9,i,-j)],[.049,.044],iron,3)
      b.tube([point(t,i,j),point(t+1/9,-i,j)],[.049,.044],iron,3)
    }
  }
  for(let k=0;k<3;k++){
    const y=(.65+k*.131)*h
    for(const s of [-1,1]){
      const end:Vec=[x,y,z+s*(4.6-k*.48)]
      b.tube([[x,y+h*.07,z],end,[x,y,z]],[.068,.068,.068],iron,4)
      b.tube([end,add(end,[0,-1.13,0])],[.128,.109],iron,5)
    }
  }
}
function city(p:Palette,rand:R){
  const b=new Batch()
  const block=rgb(0xbcb4a3),side=rgb(0xc6b39f),white=rgb(0xe0d3bb)
  for(let i=0;i<71;i++){
    const angle=i*TAU/71+(rand()-.5)*.062
    const rad=307+rand()*156
    const x=Math.sin(angle)*rad,z=Math.cos(angle)*rad
    const east=x>45
    const h=7+Math.floor(rand()**1.68*(east?13:6))*3
    const flats=rand()>.58
    const width=flats?12+rand()*18:22+rand()*57
    const depth=flats?13:16+rand()*25
    const col=blend(block,white,rand())
    const count=flats?2+Math.floor(rand()*3):1
    for(let j=0;j<count;j++){
      const zz=z+j*(depth+6),xx=x+j*5
      if(Math.abs(Math.atan2(xx+70,zz+48)-2)<.116)continue
      b.box([xx,h*.5,zz],[depth,h,width],col,1)
      b.box([xx,h+.62,zz],[depth+1,1.24,width+1],side)
      b.box([xx+3,h+1.92,zz+width*.21],[depth*.3,2.4,width*.29],block)
      b.box([xx-depth*.183,h+1.63,zz-width*.18],[depth*.15,1.9,width*.168],side)
      if(h>21&&i%3===1){
        b.tube([[xx,h,zz],[xx,h+6.36,zz]],[.174,.06],iron,4)
        b.box([xx,h+3.59,zz],[1.61,.57,1.6],block)
      }
      if(!flats) {
        for(let k=3;k<h;k+=3)b.box([xx,k,zz],[depth+1.3,.86,width+.8],white)
        b.box([xx,h*.5,zz+width*.29],[depth+2,h,3.4],i%3===0?rgb(0x9c5743):white)
      }else{
        for(let k=-1;k<=1;k+=2){
          b.box([xx,h*.5,zz+k*width*.32],[depth+.94,h,1.72],side)
          for(let floor=2.7;floor<h;floor+=2.94)
            b.box([xx+k*depth*.48,floor,zz+(i%3-1)*width*.173],[3.85,.527,width*.24],white)
        }
      }
    }
  }
  const lines:Batch=p.cables?new CableBatch():new Batch()
  for(let i=0;i<5;i++){
    const x=153-i*78,z=91+i*16
    tower(lines,x,z,26)
    if(!i)continue
    for(const s of [-1,1])for(let k=0;k<3;k++){
      const pts=Array.from({length:13},(_,j):Vec=>[x+78*j/12,(.65+k*.131)*26-1.1-3.2*Math.sin(j*Math.PI/12),z+s*(4.6-k*.48)-16*j/12])
      lines.tube(pts,pts.map(()=>.038),iron,3)
    }
  }
  b.mesh(p.scene,'Perungudi skyline',p.city)
  lines.mesh(p.scene,'Transmission lines',p.cables??p.plain)
}
function treeLine(p:Palette,rand:R){
  const trees=new Batch(),trunks=new Batch()
  const green=rgb(0x415029),olive=rgb(0x8b8b49)
  function puff(at:Vec,r:number,c:Vec){
    const a=rand()*Math.PI
    for(let k=0;k<2;k++){
      const w=offset([0,0,0],a+k*1.571,r,0)
      const h:Vec=[0,r*(.64+rand()*.38),0]
      const n:Vec=[-w[2],r*.31,w[0]]
      trees.quad(minus(add(at,h),w),add(add(at,h),w),minus(minus(at,h),w),add(minus(at,h),w),c,n,.6)
    }
  }
  for(let i=0;i<1400;i++){
    const a=i*TAU/1400
    const rad=171+rand()*81
    const x=rad*Math.sin(a),z=rad*Math.cos(a)
    const h=.33+rand()*2.54+1.65*Math.cos(11*a)
    const c=blend(green,olive,rand()*.53)
    puff([x,Math.max(h,.5),z],3.1+rand()*2.67,c)
    puff([x,.5,z+rand()*8],4,c)
  }
  function tree(x:number,z:number,h:number){
    const top:Vec=[x,h*.7,z]
    const foot:Vec=[x,-.13,z]
    trunks.tube([foot,offset(foot,rand()*TAU,.46,h*.27),top],[h*.046,h*.029,h*.021],bark,7)
    const c=blend(green,olive,rand()*.81)
    for(let i=0;i<8;i++){
      const a=i*2.34
      const end=offset(top,a,h*rand()*.46,(-.12+rand()*.33)*h)
      const from=blend(foot,top,.55)
      trunks.tube([from,offset(blend(from,end,.6),a,.45,.04),end],[h*.019,h*.012,h*.004],bark,5)
      for(let j=0;j<4;j++)puff(offset(end,rand()*TAU,h*.144*rand(),h*.146*rand()),h*(.19+.15*rand()),scale(c,rand()*.61+.69))
    }
  }
  grove(p)
  for(let j=0;j<15;j++)tree(rand()*39+63,rand()*298-148,1.8+rand()*3.2)
  for(const cluster of outskirts){
    for(let j=0;j<cluster.count*8+6;j++){
      const x=cluster.x-6-rand()*13
      const z=cluster.z-14+rand()*(cluster.count*13+14)
      const h=3.63+rand()*3.87+1.18*Math.cos(z*.64)
      tree(x,z,h)
      puff([x,.93,z],3.21,olive)
    }
  }
  trees.mesh(p.scene,'Scrub',p.sprite)
  trunks.mesh(p.scene,'Branches',p.wood)
}

export function skyline(p:Palette){
  const rand=random(8877)
  const dead=new Batch()
  for(const s of snags)log(dead,rand,[s.x,s.y,s.z],1.27,1.16)
  for(let i=0;i<15;i++){
    const x=rand()*100-34,z=rand()*262-130
    log(dead,rand,[x,.38+rand(),z],.53+rand(),.6+rand())
  }
  log(dead,random(513),[roost.x,roost.y,roost.z],1.041,.98)
  dead.mesh(p.scene,'Flooded timber',p.wood)
  city(p,rand)
  roofline(p)
  treeLine(p,rand)
  const palms=coconut(random(83))
  const group:MatrixSet=[]
  for(let i=0;i<49;i++){
    const angle=i*TAU/49
    const x=Math.cos(angle)*181,z=Math.sin(angle)*182
    if(Math.abs(Math.atan2(x+70,z+48)-2)<.135)continue
    for(let k=0;k<1+rand()*4;k++)place(group,x+k*3.7,-.05,z+rand()*7,rand()*TAU,.44+rand()*.61,.39+rand()*.76)
  }
  const far=coconut(rand,true)
  for(const {x,z,count} of outskirts){
    for(let i=0;i<count*2;i++){
      const h=.743+rand()*.491
      place(group,x-6-rand()*8,-.12,z-7+rand()*count*12,rand()*TAU,h,h)
    }
  }
  far.stem.mesh(p.scene,'Palm belt',p.wood,group)
  far.crown.mesh(p.scene,'Distant fronds',p.green,group)
  const grove:MatrixSet=[]
  for(const [x,z,h] of [[-36,-22,1.16],[-36.7,-25,.75],[-39,-21,.89],[-16,-84,.84],[-15,-89,.64],
    [trailX(10)+2.45,10,.69],[trailX(9)-2.86,9,.9],[-43,56,.9],[-42,61,.77],
    [trailX(-71)-2.87,-71,.79],[-51,86,.8]]){
    place(grove,x,Math.max(ground(x,z)-.23,-.18),z,rand()*TAU,h,h)
  }
  palms.stem.mesh(p.scene,'Coconut trunks',p.wood,grove)
  palms.crown.mesh(p.scene,'Fronds',p.green,grove)
}
