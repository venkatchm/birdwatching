import { islands,shelfHeight } from './pools'
import { westernBed } from './west'
import cover from './cover.json' with {type:'json'}
import { clamp, mix, smooth, type Point } from './math'

export const startZ=-48
export function trailX(z:number){
  const t=z-startZ
  return -70+Math.sin(t*.085)*8+Math.sin(t*.038)*7
}
export const trailOffset = (x:number,z:number)=>x-trailX(z)
export const bank = (z:number)=>.385+Math.sin(.11*z)*.036+.023*Math.cos(z*.42)
export const trailPoint=(z:number,dx=0)=>({x:trailX(z)+dx,y:0,z})
export const egretStart=trailPoint(startZ,6.85)
export const spit=trailPoint(-28,4.7)
export const snags:Point[]=[
  {x:-55.4,y:1.03,z:-43.1},
  {...trailPoint(12,10.5),y:1.26},
  {...trailPoint(76,9),y:1.42},
  {...trailPoint(-91,8.8),y:.78}
]

// Artist-shaped channels deep enough for the simulated dive arcs. The
// straight central reaches provide turning room before underwater banks.
export const channels:Record<string,Point>={
  timber:{x:-48.5,z:-42,y:-.116},
  'north-log':{x:-55.6,z:12,y:-.116},
  'north-timber':{x:-62,z:75,y:-.116},
  'south-log':{x:-51,z:-92,y:-.116},
  diver:{x:-47,z:-50,y:-.116},
  'reed-diver':{...trailPoint(44,14),y:-.116}
}
const reaches=Object.values(channels)

// Smooth only the satellite water *class*. WorldCover does not measure depth.
export function openWater(x:number,z:number){
  const u=clamp((x+100)*.11-.5,0,20.9999)
  const v=clamp((150-z)*.11-.5,0,31.9999)
  const i=u|0,j=v|0
  const a=smooth(i,i+1,u),b=smooth(j,j+1,v)
  const row=(r:number)=>mix(+(cover.rows[r][i]===80),+(cover.rows[r][i+1]===80),a)
  return mix(row(j),row(j+1),b)
}
function lobe(x:number,z:number,at:Point,rx:number,rz:number) {
  const r=((x-at.x)/rx)**2+((z-at.z)/rz)**2
  return 1-smooth(.12,1,r)
}
const mud = [spit,trailPoint(38,5.6),trailPoint(-112,6.1)]
const shallows = [egretStart,trailPoint(30,8),trailPoint(102,7.4),trailPoint(-73,7.6)]
export function ground(x:number,z:number,originalBed=false){
  const dx=trailOffset(x,z)
  const fine=Math.sin(2.1*x+.7*z)*Math.sin(3.3*z-.9*x)*.018+.009*Math.sin(6*x+5*z)
  if(Math.abs(dx)<1.5) return bank(z)+fine*.18
  const patch=Math.sin(x*.118+z*.09+Math.cos(z*.26))*.118+Math.sin(z*.48-x*.093)*.062+Math.sin(x*.81+z*.33)*.031
  const wet=1-openWater(x,z)
  let lower=-.046+patch+fine-.29*(1-wet)
  // Keep water corridors open along the walk and below the main snags.
  lower=mix(-.22+patch*.73+fine,lower,smooth(10,26,Math.abs(dx)))
  if(dx>1 && dx<18){
    lower+=.062*Math.cos(z*.53-.5)
    for(const p of shallows) lower=mix(lower,-.033+fine*.27,lobe(x,z,p,6.8,5.4))
    for(const p of mud) lower=mix(lower,.058+fine*.5,lobe(x,z,p,5.5,4))
    if(Math.abs(z-spit.z)<4.2){
      const a=x-spit.x,b=z-spit.z
      const rim=smooth(1.42,2.25,Math.hypot(.76*a,b))
      const finger=a+.41*Math.sin(3*b-.21)+.14*Math.cos(6.7*b)
      lower+=rim*(.027*Math.sin(finger*4.1+1.93*b)+.019*Math.sin(5.7*b+a*2.9)+fine*.83)
    }
  }
  // Narrow, low natural bars running across the open basin.
  for(const [u,v,w,d,h] of bars){
    if(Math.abs(x-u)>w || Math.abs(z-v)>d+3)continue
    const q=((x-u)/w)**2+((z-v+Math.sin(x*.23)*1.1)/d)**2
    if(q<1)lower=Math.max(lower,h-q*.29+fine+patch*.35)
  }
  if(dx>2){
    lower=shelfHeight(x,z,fine,lower)
    for(const place of islands){
      if(Math.abs(place.z-z)>place.width+3||Math.abs(place.x-x)>place.width+3)continue
      const radius=Math.hypot(x-place.x,(z-place.z)*.89)/place.width
      lower=Math.max(lower,.51-.69*radius+patch*.68+fine)
    }
  }
  if(dx>5 && dx<47)for(const pool of reaches){
    if(Math.abs(pool.x-x)>3.65 || Math.abs(pool.z-z)>7.7)continue
    const d=Math.hypot(x-pool.x,Math.max(0,Math.abs(z-pool.z)-4.1))
    lower=mix(-1.08+patch*.4,lower,smooth(1.18,3.6,d))
  }
  if(!originalBed&&dx< -6)lower=westernBed(x,z,dx,lower,patch)
  const edge=dx>0?3.25+.37*Math.sin(.91*z)+.29*Math.sin(1.6*z):5.3+1.3*Math.sin(.23*z)
  return mix(bank(z)+fine*.7,lower,smooth(1.63,edge+.8,Math.abs(dx)))
}
const bars=[
  [-40,-57,4,11,.14],[-29,-32,5,16,.19],[-11,-68,8,23,.09],
  [-49,-6,6,10,.17],[-39,48,9,15,.1],[-38,-114,8,19,.15],
  [13,-20,12,18,.23],[37,-61,6,18,.19],[24,73,10,12,.24],
  [-18,81,11,7,.14],[-32,117,6,16,.2],[75,-12,12,32,.22]
]
export function zone(z:number) {
  if(z<-67)return 'South bank'
  if(z<-36)return 'The shallows'
  if(z<-18)return 'Mudflat bend'
  if(z<1)return 'Long pool'
  if(z<24)return 'Flooded grove'
  if(z<62)return 'Reed beds'
  return 'North bank'
}
