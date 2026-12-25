import { clamp, mix, smooth } from '../../src/sim/math'
import { add, color, curve, lerp, mul, pose, sub, tilt, type Sculpture, type V } from './sculpt'
import { ash, ink, ivory, midnight, placeBody, type Study } from './profiles'

export function legs(m:Sculpture,s:Study){
  const e=s.name==='egret',w=s.name==='wagtail'
  const scale=e?1:w?.225:.84, d=e?3.25:w?.764:4.85
  const leg=color(s.legColor),foot=color(s.footColor)
  for(const side of [-1,1]){
    const part=side*3
    const [hip,knee,toe]=s.leg.map(([x,y,z]):V=>[side*x,y,z])
    // On the ground each leg has a slightly different fore-and-aft
    // position. In flight the tarsus extends backwards and the toes
    // converge. The wagtail folds the legs up against the belly.
    const standing=(p:V)=>add(p,[0,0,side*scale*(w?11.5:e?13:16)*clamp(1-p[1]/hip[1])])
    const flightHip:V=[hip[0],hip[1]+(e?0:w?1:24),hip[2]]
    const reach=e?218:w?23:85
    const drop=e?11:w?4:6
    const footBase:V=[side*(e?15:w?4:17),flightHip[1]-drop,flightHip[2]-reach]
    function place(p:V,k:number):V{
      if(k!==2)return standing(p)
      const t=clamp((hip[1]-p[1])/(hip[1]-toe[1]),-.2,1.09)
      const base=lerp(flightHip,footBase,t)
      // Preserve the cylindrical cross section. Keep a shallow bend at the hock.
      const bend=Math.sin(Math.PI*t)
      const restZ=mix(hip[2],toe[2],t)
      return [base[0]+p[0]-mix(hip[0],toe[0],t),
        base[1]-(p[2]-restZ)*(e?.73:w?.35:.66)-bend*scale*(e?11:14),base[2]]
    }
    function tuck(p:V,k:number):V{
      if(k!==2)return standing(p)
      const [x,y,z]=sub(p,toe)
      return add(footBase,[x*(e?.36:w?.4:.52),y*.7-.08*z,-Math.abs(z)*(w?.72:.9)])
    }
    const thigh=lerp(hip,knee,.31)
    m.tube([[...add(hip,[0,scale*16,0]),d*4.3],[...hip,d*3.9],[...thigh,d*.99]],w?color('d0cdc4'):s.mantle,place,part,()=>.05,13,8)
    m.tube([[...hip,d*1.48],[...lerp(hip,knee,.6),d],[...lerp(hip,knee,.91),d*1.08],[...knee,d*1.45],
      [...lerp(knee,toe,.09),d*1.13],[...lerp(knee,toe,.55),d*.95],[...lerp(knee,toe,.95),d],[...toe,d*1.32]],
      (u,v)=>mul(leg,.95+.08*Math.sin(v*9+u*67)),place,part,u=>smooth(0,.94,u),12,24)
    if(m.detailed) {
      for(let i=1;i<14;i++){
        const p=lerp(knee,toe,i/15)
        m.oval(p,[d*1.035,d*.34,d*1.062],mul(leg,1.19),place,part,.53+i/30,4,7)
      }
    }
    const toePaths:V[][]=[]
    for(let i=-1;i<=2;i++){
      const length=scale*(i===2?(w?-43:-34):i===0?67:i===1?46:38)
      const spread=scale*side*(i===2?-6:i===0?2:i===1?34:-30)
      const mid:V=[toe[0]+spread*.46,3.2*scale,toe[2]+length*.49]
      const end:V=[toe[0]+spread,3.4*scale,toe[2]+length]
      const path=[toe,mid,lerp(mid,end,.8),end]
      toePaths.push(path)
      const f=d*(w?.794:1)
      m.tube([[...toe,f],[...mid,f*.79],[...path[2],f*.63],[...end,f*.55]],foot,tuck,part,()=>1,8,8)
      const tip=add(end,[spread*.15,-scale*2.85,Math.sign(length)*scale*8])
      m.tube([[...end,f*.6],[...add(lerp(end,tip,.43),[0,scale*1.1,0]),f*.35],[...tip,.04]],leg,tuck,part,()=>1,7,5)
    }
    if(!e&&!w){
      for(let i=0;i<3;i++){
        m.grid(7,5,(u,v)=>{
          const p=lerp(curve(toePaths[i],u),curve(toePaths[i+1],u),v)
          return {xyz:pose(k=>tuck(p,k)),c:mul(foot,.8+.19*u),part}
        },side===1)
      }
    }
  }
}

export function tail(m:Sculpture,s:Study){
  const e=s.name==='egret',w=s.name==='wagtail',l=e?94:w?87:131
  const slope=e?-.08:w?-.353:-.75
  const n=m.detailed?12:6
  for(let i=0;i<n;i++){
    const u=2*i/(n-1)-1
    const f=w?(Math.abs(u)>.72?ivory:ink):e?ivory:midnight
    m.grid(10,7,(v,a)=>{
      const w1=a*2-1
      const t=v*(1-.12*u*u-.058*w1*w1)
      const width=l*(w?.062:e?.133:.085)*(.6+Math.sin(v*2.75)*.43)*(m.detailed?1:1.8)
      const x=w1*width+u*l*(w?.081:e?.32:.36)*(.54+t*(w?.74:.53))
      const y=(1-w1*w1)*width*.24-u*u*l*.053+(i%2)*.42
      const xyz=pose(k=>{
        const delta=tilt([w&&k===2?x*(1+t*2.8):x,y,-t*l],k===2?.08:slope+(k===1?.6:0))
        return add(placeBody(s)(s.tail,k),delta)
      })
      const c=mul(f,(.9+Math.cos(a*9)*.043+.07*t)*(1-.1*Math.abs(w1)))
      return {xyz,c,part:2,weight:v}
    },true)
  }
}
