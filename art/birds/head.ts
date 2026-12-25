import { clamp, random, smooth, TAU } from '../../src/sim/math'
import { add, color, curve, lerp, mul, pose, type V, type Sculpture } from './sculpt'
import { ash, bronze, ink, ivory, placeHead, throatColour, type Study } from './profiles'
export function head(m:Sculpture,s:Study){
  const place=placeHead(s), w=s.name==='wagtail', e=s.name==='egret'
  const r=s.radius
  m.loft(s.neck,(p,u,a)=>{
    if(w){
      const nape=smooth(.44,.57,u)*(1-smooth(15,23,p[2]))
      return throatColour(p,lerp(ash,ink,nape))
    }
    if(e)return lerp(color('e6e3db'),ivory,clamp(.54+.43*Math.cos(a)*Math.cos(a)+u*.1))
    return lerp(color('25242a'),bronze,.34+.35*u)
  },w?50:40,w?48:28,{bend:true,part:1,weight:u=>smooth(.48,1,u)})
  if(m.detailed)hackles(m,s)
  m.loft([s.head],(p,_,a)=>{
    const local=p[2]-s.skull[0][0],h=p[1]-s.skull[0][1]
    const top=Math.sin(a)
    if(w){
      const border=3.08+.29*local-1.23*Math.pow(Math.max(0,-local-5.4),1.65)+.32*Math.sin(1.72*local)
      const cap=smooth(border-.81,border+.36,h)*(1-smooth(8.36,10.26,local+h*.29-.2*Math.cos(.773*h)))
      const lore=(1-smooth(.26,1.44,Math.abs(h+.29-.053*(local-6))))*smooth(5.7,12.4,local)
      const ear=(1-smooth(.24,3.6,Math.abs(h+.42)))*(1-smooth(1.2,7.22,Math.abs(local-1)))
      return lerp(ivory,ink,Math.max(lore*.61+.088*ear,cap))
    }
    if(e)return mul(ivory,.968+top*.028)
    if(local>12 && top<-.76)return color('e2dad0')
    return lerp(color('24262a'),color('413a36'),.36+top*.28)
  },w?42:29,w?56:36,{part:1,place})
  // Mandibles meet at a visible narrow cutting edge.
  const base=color(s.billColor)
  m.loft([s.bill],(_,u,a)=>{
    const h=Math.sin(a)
    if(h>-.17&&h<.02)return mul(base,.27)
    if(w)return lerp(mul(base,.83+.31*h+.08*Math.cos(u*4)),color('8f8578'),
      smooth(.54,.97,-h)*(.54-.47*u)+.25*smooth(.01,.24,h)*(1-smooth(.18,.48,h)))
    if(!w&&!e){
      const bill=h<0?color('e2b798'):color('a98c7c')
      return mul(bill,1.1-.29*u+.077*h)
    }
    return mul(base,.92+.23*h+.09*Math.cos(u*4))
  },28,26,{part:7,place,jaws:true})
  for(const side of [-1,1]){
    const eye:V=[side*s.eye[0],s.eye[1],s.eye[2]]
    const at=(x:number,y=0,z=0):V=>add(eye,[side*r*x,r*y,r*z])
    const patch=e?'7b8988':w?'d8d4c6':'95806b'
    m.oval(at(-.08),[r*.33,1.18*r,1.3*r],color(patch),place,1)
    m.oval(eye,[r*.33,(w?.93:1.01)*r,1.07*r],color('252428'),place,6)
    m.oval(at(.092),[r*.32,(w?.79:.874)*r,.911*r],color(s.iris),place,6)
    m.oval(at(.281),[r*.173,(e?.47:.65)*r,(e?.5:.67)*r],color('080910'),place,6)
    if(m.detailed){
      m.oval(at(.436,.24,.16),[r*.035,r*.12,r*.139],color('fff8ed'),place,6,1,6,8)
      const lores:[...V,number][]=[
        [...at(-.19,-.32,.33),r*.66],[...at(e?-.73:-.98,-.64,2),r*.8],
        [...at(e?-1.95:w?-3.3:-2.59,-1.1,e?3.9:w?3.6:3.8),r*.31]
      ]
      if(w){
        // Short rictal bristles stand just ahead of the eye.
        for(let j=0;j<6;j++){
          const dy=j*.51-2.35
          m.tube([[side*6.61,dy,12.5,.077],[side*(6.5-j*.24),dy+.12,14.3,.043],
            [side*(5.3-j*.47),dy-.45,17.4+.23*j,.006]],ink,place,1,()=>1,4,3)
        }
      }else m.tube(lores,color(e?'788482':'a39178'),place,1)
      const bill=s.bill[2]
      m.oval([side*(bill[2]-.13),bill[1]+.17*r,bill[0]+r*.45],[r*.071,r*.082,r*.49],mul(base,.37),place,7)
    }
  }
}

// Thin overlapping groups of neck feathers, following the same bent rings
// and pose weights as the underlying neck. Short damp bundles stand proud
// on the cormorant. The egret's fine white filaments lie closer together.
function hackles(m:Sculpture,s:Study){
  const e=s.name==='egret',w=s.name==='wagtail',rand=random(e?178:534)
  const neck=e?ivory:color('373538')
  for(let j=0;j<(e?66:155);j++){
    const nearNape=w?false:e?j<15:j<36
    const root=w?.305+rand()*.375:nearNape?.85+rand()*.102:.295+rand()*.55
    const length=w?.099+rand()*.108:(e?.08:.048)+rand()*(e?.084:.069)
    const angle=w?Math.PI*1.5+(rand()-.5)*2.62:nearNape?Math.PI*.5+(rand()-.5)*2.27:TAU*rand()
    const bend=(rand()-.5)*.19
    const width=(.56+rand())*(e?.037:.13)
    const height=w?.18+rand()*.518:nearNape?1.4+rand()*3.4:.74+rand()*(e?1.7:3.1)
    const tone=w?.93+rand()*.119:(e?.94:.83)+rand()*(e?.071:.55)
    m.grid(5,2,(u,v)=>{
      const side=2*v-1,t=u-.093*side*side*u
      const along=root-length*t
      const a=angle+bend*t+side*width*(1-.92*t*t)
      const lift=-1.16+(height+1.16)*t*t+.64*(1-side*side)
      const xyz=pose(k=>{
        const path=s.neck[k]
        const [z,y,rx,ry]=curve(path,along)
        const p=curve(path,along-.005),q=curve(path,along+.005)
        const theta=Math.atan2(q[1]-p[1],q[0]-p[0]),h=(ry+lift)*Math.sin(a)
        return [(rx+lift)*Math.cos(a),y+h*Math.cos(theta),z-h*Math.sin(theta)]
      })
      const tint=w?throatColour(xyz[0],ash):neck
      return {xyz,c:mul(tint,tone*(1-.11*side*side)),part:1,weight:smooth(.48,1,along)}
    },true)
  }
}
