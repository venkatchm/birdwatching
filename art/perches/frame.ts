import type {TreeSpecies} from '../../src/sim/fauna'
import {clamp,mix,random,smooth,TAU} from '../../src/sim/math'
import {add,tilt,lerp,mul,color,curve,pose,type V,type Knot,type Sculpture} from '../birds/sculpt'
import {rig} from '../flock/frame'
import {coal,paper} from '../flock/plumage'

// Each bird keeps a compact neck and sits over the branch. The tucked,
// horizontal flight transform and the forward reach rotate about the hips.
// Dimensions and perched proportions are discussed in docs/research/tree-line.md.
export function perchFrame(id:TreeSpecies){
  const template=rig(id)
  const {f,c}=template
  const {axis:L,height:H,head:R,depth:D,angle}=f
  const roller=id==='roller',myna=id==='myna',king=id==='kingfisher',bee=id==='beeEater'
  const centres=[H,H-D*(myna?.39:.215),H]
  const angles=[-angle,myna?.526:bee?.21:.257,-.043]
  const body=(p:V,k:number)=>add(tilt(p,angles[k]),[0,centres[k],0])
  const skull:V[]=[[0,f.crown,f.reach],[0,myna?39:H-.09*D,L*(king?1.13:myna?1.161:1.157)],[0,H+.388*D,L*(myna?.984:.816)]]
  const pitch=[bee?-.183:king?-.037:roller?.031:.036,myna?1.04:king?.517:.464,bee?-.18:-.012]
  const face=(p:V,k:number)=>add(skull[k],tilt(p,pitch[k]))
  return {...template,id,c,body,face,skull,roller,myna,king,bee,R}
}
export type Percher=ReturnType<typeof perchFrame>

function underparts(s:Percher,along:number,h:number,x:number){
  const {c,myna,roller,king}=s
  let under=lerp(c.belly,c.breast,smooth(-.11,.516,along))
  if(king){
    const white=smooth(-.014,.162,along)*(1-smooth(.711,.951,Math.abs(x)))*(1-smooth(-.448,-.146,h))
    under=lerp(c.belly,paper,white)
  }
  if(myna){
    under=lerp(under,paper,1-smooth(-.718,-.54,along))
    under=lerp(under,c.head,smooth(.47,.923,along))
  }
  if(roller)under=lerp(under,c.neck,smooth(.37,.65,along)*.28)
  const rump=roller?lerp(c.wing,c.back,smooth(-.936,-.481,along)):c.back
  return lerp(under,rump,smooth(-.19,.419,h))
}

export function trunk(m:Sculpture,s:Percher){
  const {body,f,king,bee,roller}=s
  const {axis:L,width:W,depth:D}=f
  const pear=king?1.09:bee?.953:1
  const rings:Knot[]=[[-1.13,0,.003,.003],[-1,.007,.28,.292],[-.81,.015,.488,.529],
    [-.531,.002,.733,.779],[-.183,-.026,.961,.967],[.094,-.012,1,1.031],
    [.32,-.003,.961,.948*pear],[.5,.003,.872,.866*pear],[.7,.019,.691,.713*pear],
    [.89,.041,.438,.441],[1.03,.044,.001,.002]]
  for(const q of rings){q[0]*=L;q[1]*=D;q[2]*=W;q[3]*=D}
  m.loft([rings],(_,u,a)=>{
    const z=curve(rings,u)[0]/L
    return mul(underparts(s,z,Math.sin(a),Math.cos(a)),.985+.027*Math.sin(27*u+Math.cos(a)*4))
  },m.detailed?41:23,m.detailed?48:24,{place:body})
  // Small, overlapping, individually shaded breast feathers are important
  // where the white shirt or the roller's throat meets the lower breast.
  if(m.detailed){
    const rd=random(447)
    for(let i=0;i<178;i++){
      const root=.27+.59*rd(),phi=3.33+2.816*rd()
      const width=.052+.081*rd(),tone=.85+.17*rd()
      m.grid(4,2,(u,v)=>{
        const q=2*v-1,a=phi+q*width*(1-.876*u*u)
        const [z,y,w,h]=curve(rings,root-.085*u)
        const rise=D*(-.036+.082*u-.024*q*q)
        const p:V=[Math.cos(a)*(w+rise),y+Math.sin(a)*(h+rise),z]
        const base=underparts(s,z/L,Math.sin(a),Math.cos(a))
        const soft=roller&&z>.35*L?lerp(base,paper,.35*(1-q*q)):base
        return {xyz:pose(k=>body(p,k)),c:mul(soft,tone+.073*(1-q*q))}
      },true)
    }
  }
  neck(m,s)
  rectrices(m,s)
}

function neckSurface(s:Percher,k:number,u:number,a:number,extra=0):V {
  const {depth:D,axis:L,width:W,throat:T}=s.f
  const base=s.body([0,.065*D,.395*L],k),top=s.skull[k]
  const dy=top[1]-base[1],dz=top[2]-base[2],len=Math.hypot(dy,dz)
  const width=mix(W*.64,T*.82,u)+W*.106*Math.sin(Math.PI*u)
  const depth=mix(D*.526,T*.87,u)+D*.092*Math.sin(Math.PI*u)
  const d=Math.sin(a)*(depth+extra)
  return [(width+extra)*Math.cos(a),mix(base[1],top[1],u)-d*dz/len,mix(base[2],top[2],u)+d*dy/len]
}

function neck(m:Sculpture,s:Percher){
  const {c,myna,bee,roller,king}=s
  const T=s.f.throat
  m.grid(m.detailed?26:15,m.detailed?44:23,(u,v)=>{
    const a=v*TAU,h=Math.sin(a),x=Math.cos(a)
    const xyz=pose(k=>neckSurface(s,k,u,a))
    let base=lerp(c.back,c.neck,smooth(-.69,.214,h))
    if(king)base=lerp(c.head,paper,smooth(.277,.499,h))
    if(myna)base=lerp(c.breast,c.head,smooth(.134,.496,u))
    if(bee){
      base=lerp(c.breast,c.neck,smooth(.234,.519,u)*smooth(-.322,.20,h))
      base=lerp(base,coal,(1-smooth(.023,.072,Math.abs(u-.419-.093*(1-h))))*smooth(-.21,.063,h))
    }
    if(roller&&h>-.25)base=lerp(base,paper,.228*(Math.max(0,Math.cos(a*19+Math.sin(u*7)))**5))
    return {xyz,c:mul(base,.96+.063*h),part:1,weight:smooth(.129,.871,u)}
  },true,true)
  if(m.detailed){
    const rand=random(7321)
    for(let i=0;i<138;i++){
      const root=.49+.374*rand(),a=-.354+rand()*3.88
      const len=.178+rand()*.253
      const width=.044+.046*rand(),light=.871+.176*rand()
      m.grid(6,3,(u,v)=>{
        const q=v*2-1,t=root-u*len,az=a+q*width*(1-.91*u*u)
        const h=Math.sin(az)
        const xyz=pose(k=>neckSurface(s,k,t,az,T*(-.055+.149*u-.046*q*q)))
        let base=lerp(c.back,c.neck,smooth(-.69,.214,h))
        if(king)base=lerp(c.head,paper,smooth(.267,.512,h))
        if(myna)base=lerp(c.breast,c.head,smooth(.163,.469,t))
        if(bee){
          base=lerp(c.breast,c.neck,smooth(.234,.519,t)*smooth(-.322,.20,h))
          base=lerp(base,coal,(1-smooth(.023,.068,Math.abs(t-.419-.093*(1-h))))*smooth(-.21,.063,h))
        }
        if(roller)base=lerp(base,paper,(1-q*q)*(.344+.278*h))
        return {xyz,part:1,weight:smooth(.129,.871,t),c:mul(base,light-.03*q*q)}
      })
    }
  }
  if(roller&&m.detailed){
    for(let i=-12;i<=12;i++){
      const a=Math.PI*.5+i*.119+.021*Math.sin(i*17)
      const len=.367+.207*(.5+.5*Math.cos(i*45))
      m.grid(7,3,(u,v)=>{
        const q=2*v-1,az=a+.071*q*(1-u*u)
        const t=.865-len*u
        const xyz=pose(k=>neckSurface(s,k,t,az,T*(-.034+.18*u-.044*q*q)))
        return {xyz,part:1,weight:smooth(.129,.871,t),c:lerp(c.neck,paper,.144+.478*(1-q*q))}
      })
    }
  }
}

function rectrices(m:Sculpture,s:Percher){
  const {body,f,c,roller,myna,king,bee}=s
  const {axis:L,width:W,tail}=f
  for(let j=0;j<12;j++){
    const n=j-5.5,h=n/5.5,outer=Math.abs(h)
    const streamer=bee&&Math.abs(n)===.5
    const length=tail*(1-.118*outer**2)+(streamer?51:0)
    m.grid(m.detailed?15:9,m.detailed?6:5,(u,v)=>{
      const q=v*2-1
      const t=u*(1-(streamer?.012:.038)*q*q)
      const fine=streamer?smooth(.514,.636,t):0
      const width=W*.183*(1-.79*fine)*(.68+.32*Math.sin(u*2.6))
      const xyz=pose(k=>{
        const spread=k===2?(bee?.925:1.396):roller?.623:.571
        const x=h*W*mix(.27,spread,t)+q*width*(k===2?1.68:1)
        const y=-.09*L+W*(.035*(1-q*q)+(.128*outer*outer-.066)*t)+tail*(k===2?.031*t:-.093*t)
        return body([x,y,-L*.66-t*length],k)
      })
      let pigment=c.tail
      if(myna)pigment=lerp(pigment,paper,smooth(.853,.931,t)*(.63+.37*outer))
      if(roller){
        pigment=lerp(color('214376'),color('6bc0d5'),smooth(.16,.49,t))
        pigment=lerp(pigment,color('273b7a'),smooth(.793,.858,t))
        pigment=lerp(pigment,c.wing,.86*(1-smooth(.036,.335,outer)))
      }
      if(king)pigment=lerp(c.wing,color('145887'),outer*.634)
      if(bee)pigment=lerp(c.tail,color('282328'),streamer?fine:smooth(.81,.946,t))
      return {xyz,c:mul(pigment,1-.148*q*q),part:2}
    })
  }
}

export function claws(m:Sculpture,s:Percher){
  const {f,body,c,myna,bee,king}=s
  const {leg,toe,width:W,depth:D}=f
  const r=bee?1.18:myna?1.95:2.04
  for(const side of [-1,1]){
    const part=3*side
    const ankle:V=[side*W*.384,r*1.19,-.014*f.axis]
    const knee:V=[side*W*.396,leg+r,-.31*leg]
    const tucked=body([side*.338*W,-.761*D,-.23*f.axis],2)
    const base=pose(k=>body([side*.332*W,-.419*D,-.19*f.axis],k))
    const step=(p:V,k:number,u:number):V=>{
      if(k===2){
        const v=lerp(base[k],tucked,u)
        return [v[0],v[1]+r*Math.sin(u*5),v[2]-u*leg*.475]
      }
      if(k===0)return p
      return add(p,mul([0,-D*(myna?.39:.215),.109*f.axis],1-smooth(.0,.622,u)))
    }
    const bend:V=[knee[0],knee[1]*.826,knee[2]*1.035]
    m.tube([[...base[0],r*1.5],[...knee,r*1.44],[...bend,r*1.17],[...ankle,r*.984]],
      (u)=>mul(c.leg,.91+.099*Math.cos(67*u)),step,part,u=>smooth(0,.62,u),8,12)
    const claw=(p:V,k:number):V=>{
      if(k!==2)return p
      return [tucked[0]+(p[0]-ankle[0])*.54,tucked[1]+(p[1]-ankle[1])*.47,
        tucked[2]-leg*.475-Math.abs(p[2])*.52]
    }
    // A rear toe opposes the three forward toes. The kingfisher and bee-
    // eater share the bases of the forward digits over a longer distance.
    for(const digit of [-1,0,1,2]){
      const back=digit===2,dir=back?-1:1
      const dx=back?.043:digit*(bee||king?.23:.453)
      const length=toe*(back?.632:digit?.792:.94)
      const at=(a:number,y:number):V=>[ankle[0]+side*length*dx*a**(king||bee?1.74:1.16),y,ankle[2]+dir*length*a]
      const end=myna?.24:-.086*toe
      m.tube([[...at(0,ankle[1]),.73*r],[...at(.43,1.02*r),.6*r],[...at(.862,end+.52*r),.417*r]],
        c.leg,claw,part,()=>1,6,5)
      m.tube([[...at(.818,end+.61*r),.48*r],[...at(.949,end),.37*r],[...at(1,myna?-.559:-.297*toe),.032]],
        color('2f2922'),claw,part,()=>1,5,3)
    }
  }
}
