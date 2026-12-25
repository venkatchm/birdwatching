import { add, color, curve, lerp, mul, pose, type Knot, type Sculpture, type V } from '../birds/sculpt'
import { random, smooth, TAU } from '../../src/sim/math'
import { paths, type Rig } from './frame'
import { face as facePaint, neckPaint, coal, paper } from './plumage'
import { bill } from './bills'

export function head(m:Sculpture,s:Rig){
  const {id,f,face,c,duck,heron,bittern,shore}=s
  const wader=heron||bittern
  const r=f.head
  const lines=paths(s)
  m.grid(m.detailed?48:24,m.detailed?40:25,(u,v)=>{
    const a=TAU*v
    const xyz=pose(k=>{
      const line=lines[k]
      const [z,y,rx,ry]=curve(line,u)
      const before=curve(line,u-.005),after=curve(line,u+.005)
      const theta=k===0&&!wader?Math.PI/2:Math.atan2(after[1]-before[1],after[0]-before[0])
      const h=ry*Math.sin(a)
      return [rx*Math.cos(a),y+h*Math.cos(theta),z-h*Math.sin(theta)]
    })
    return {xyz,c:neckPaint(id,c,u,a,s.female),part:1,weight:smooth(.45,.974,u)}
  },false,true)
  if(m.detailed&&(wader||id==='pelican'||id==='glossy'||id==='harrier'))frill(m,s,lines)

  const slim=wader&&id!=='nightHeron'&&id!=='cattle'
  const length=slim?1.43:id==='pelican'?1.38:id==='shoveler'?.998:id==='garganey'?1.132:duck?1.084:shore?1.117:1.063
  const width=slim?.896:shore?.926:.949
  const skull:Knot[]=[[-1.13,-.082,.004,.011],[-.916,-.035,.59,.622],[-.567,.01,.879,.911],
    [-.12,.01,1,1],[.271,.02,.968,.944],[.596,.013,.836,.781],[.827,-.037,.64,.563],
    [1.018,-.096,.39,.342],[1.143,-.1,.048,.035]]
  for(const p of skull){
    const z=p[0]
    p[0]*=r*length;p[1]*=r;p[2]*=r*width;p[3]*=r
    if(duck&&z>0)p[1]-=z*r*.104
    if(id==='shoveler'){
      p[3]*=z<-.33?1.06:1.012
      p[1]+=r*.091*smooth(-.9,-.3,-z)
    }
    if(id==='pintail')p[3]*=.948
    if(id==='garganey')p[3]*=.935
    if(id==='nightHeron'||id==='harrier')p[3]*=1.046
    if(bittern&&z<.1)p[1]+=z*r*.104
  }
  m.loft([skull],(p,u,a)=>{
    const z=(p[2]-s.skull[0][2])/r
    const y=(p[1]-s.skull[0][1])/r
    return mul(facePaint(id,c,z,y,a,s.female),.971+Math.sin(a)*.04)
  },m.detailed?38:22,m.detailed?42:25,{part:1,place:face})
  const iris=(shore?.211:slim?.211:duck?.14:id==='nightHeron'?.202:id==='harrier'?.212:.169)*r
  const u=wader?.623:duck?.49:shore?.488:id==='harrier'?.623:.529
  const [z,y,w]=curve(skull,u)
  const lore=id==='greatEgret'||id==='intermediate'||id==='littleHeron'?'a1ac67':id==='greyHeron'?'adae8f':id==='nightHeron'?'858b65':id==='pelican'?'997d81':id==='stork'?'b6592e':id==='harrier'?'e4ad3e':'a59369'
  for(const side of [-1,1]){
    const eye:V=[side*(w-.022*r),y+.128*r,z]
    const at=(dx:number,dy=0,dz=0):V=>add(eye,[side*iris*dx,iris*dy,iris*dz])
    if(wader||id==='pelican'||id==='stork'||id==='harrier'){
      const tone=color(lore)
      m.oval(at(-.23,-.147,.191),[.49*iris,1.34*iris,1.57*iris],tone,face,1)
      const split=id==='greatEgret'?-.238:id==='intermediate'?.037:.112
      m.tube([[...at(-.17,-.183,0),iris*.87],[...at(-.782,-.411,1.43),iris*.88],
        [side*.228*r,-.13*r,r*1.03,iris*.51]],tone,face,1,()=>1,9,7)
      if(heron)m.tube([[...at(-.16,-1.097,split*r/iris),iris*.074],[...at(-.58,-1.021,.88),iris*.104],
        [side*.213*r,-.173*r,1.201*r,iris*.038]],color('504333'),face,1,()=>1,6,7)
    }else if(shore||id==='whistling'||id==='waterhen')m.oval(at(-.061),[iris*.293,iris*1.144,iris*1.224],
      id==='whistling'||id==='waterhen'?color('c68e35'):paper,face,1)
    m.oval(eye,[.354*iris,iris,1.084*iris],coal,face,6,1,8,12)
    if(m.detailed){
      m.oval(at(.132),[iris*.294,iris*.853,iris*.921],c.iris,face,6,1,10,15)
      const pupil=(shore||duck&&id!=='shoveler'?.693:.481)*iris
      m.oval(at(.278,0,.074),[iris*.201,pupil,pupil*1.03],color('09090c'),face,6,1,8,12)
      m.oval(at(.465,.232,.176),[iris*.052,iris*.116,iris*.134],paper,face,6,1,6,8)
      if(id==='harrier'){
        m.tube([[...at(-.061,.787,-1.52),iris*.164],[...at(.017,.992,-.21),iris*.261],
          [...at(-.639,.471,1.47),iris*.162]],color('765438'),face,1)
      }
    }
  }
  bill(m,s)
  crest(m,s)
}

function crest(m:Sculpture,s:Rig){
  const {id,f,face,c}=s
  const pel=id==='pelican',night=id==='nightHeron',pond=id==='pondHeron'
  if(!['greyHeron','purpleHeron','pelican','nightHeron','pondHeron','littleHeron'].includes(id))return
  const r=f.head,rd=random(70)
  const n=pel?54:night?2:id==='harrier'?18:pond?11:7
  if(!m.detailed&&n>10)return
  for(let i=0;i<n;i++){
    const side=rd()*2-1
    const length=pel?.71+rd()*.56:night?3.81:id==='littleHeron'?.58+rd()*.63:pond||id==='cattle'||id==='harrier'?.41+rd()*.54:1.65+rd()*1.65
    const width=night?.036:pel?.071+rd()*.063:pond?.083:.108-rd()*.04
    const up=night?.23:pel?.29+rd()*.65:pond?.48:side*.22+.5
    const tilt=pel?.05+rd()*.65:night?.423:pond?.53:.27+rd()*.26
    const spread=(night?.105:.598)*side
    const tone=pel?lerp(c.head,color('6d6b63'),rd()):night||id==='cattle'?paper:pond||id==='harrier'?c.head:coal
    m.grid(10,3,(u,v)=>{
      const q=v*2-1
      const z=-.79-length*u
      const x=spread*(.86+u*.38)+q*width*(1-.935*u*u)
      const y=up+.22*Math.sin(Math.PI*u)+.089*u-length*u*u*tilt-.034*q*q
      return {xyz:pose(k=>face([x*r,y*r,z*r],k)),c:mul(tone,.937+.073*u-.064*q*q),part:1}
    })
  }
}
function frill(m:Sculpture,s:Rig,lines:Knot[][]){
  const rd=random(713),r=s.f.throat
  for(let j=0;j<47;j++){
    const start=.369+.51*rd(),len=.065+rd()*.155
    const angle=TAU*rd(),width=.076+rd()*.105
    const rise=.06+rd()*.125
    const tint=mul(neckPaint(s.id,s.c,start,angle),.894+.23*rd())
    m.grid(5,2,(u,v)=>{
      const q=v*2-1,t=start-u*len
      const a=angle+width*q*(1-u*u*.97)
      return {xyz:pose(k=>{
        const path=lines[k]
        const [z,y,rx,ry]=curve(path,t)
        const p=curve(path,t-.005),n=curve(path,t+.005)
        const da=k===0&&!s.heron&&!s.bittern?Math.PI/2:Math.atan2(n[1]-p[1],n[0]-p[0])
        const lift=r*(-.062+rise*u+.04*(1-q*q))
        const h=(ry+lift)*Math.sin(a)
        return [(rx+lift)*Math.cos(a),y+h*Math.cos(da),z-h*Math.sin(da)]
      }),part:1,weight:smooth(.45,.974,t),c:tint}
    },true)
  }
}
