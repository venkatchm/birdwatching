import { ground } from './land'
import { TAU,random,type Point } from './math'
import { hides,tangles } from './pools'

// Geometry density and artwork changes don't advance this stream. The
// placement seed preserves the original beds and floating-leaf positions.
export const reedSeed=0xe6e07bc0
export function reedBanks(r=random(reedSeed)){
  return [...hides,...tangles].map(site=>{
    const {x,z,side,depth}=site
    const clumps=[]
    for(let j=0;j<82;j++){
      const a=TAU*(j+.324)/82
      const xx=x+Math.cos(a)*(1.08+r()*1.421),zz=z+Math.sin(a)*(.96+r()*1.87)
      const ray=zz-z-(xx-x)*.129*side
      const gap=tangles.includes(site)?.355:.52
      if(xx<x&&Math.abs(ray)<gap+Math.abs(xx-x)*.048)continue
      clumps.push({x:xx,y:Math.max(-.21,ground(xx,zz)),z:zz,angle:r()*TAU,w:.527+.719*r(),h:depth*(.486+.842*r())})
    }
    for(let j=0;j<8;j++){
      const xx=x-.61-r()*.82,zz=z+side*(.326+r()*.44)
      clumps.push({x:xx,y:ground(xx,zz),z:zz,angle:r()*TAU,w:.429+r()*.31,h:.24+r()*.27})
    }
    return {x,z,clumps}
  })
}
const banks=reedBanks()

// A cluster occludes the autofocus when the line of sight crosses its
// dense core. Exact shutter eligibility is still measured on the GPU.
// This test consequently works unchanged during a renderer-free replay.
export function behindRushes(eye:Point,subject:Point){
  const dx=subject.x-eye.x,dz=subject.z-eye.z
  const d2=dx*dx+dz*dz
  if(d2<.01||Math.min(subject.y,eye.y)>2.4)return false
  for(const bank of banks){
    if(bank.x<Math.min(eye.x,subject.x)-3||bank.x>Math.max(eye.x,subject.x)+3||
       bank.z<Math.min(eye.z,subject.z)-3.3||bank.z>Math.max(eye.z,subject.z)+3.3)continue
    const miss=dx*(bank.z-eye.z)-dz*(bank.x-eye.x)
    if(miss*miss>14*d2)continue
    for(const blade of bank.clumps){
      const x=blade.x-eye.x,z=blade.z-eye.z
      const t=(dx*x+dz*z)/d2
      if(t<=0||t>=1)continue
      const offset=dx*z-dz*x
      if(offset*offset>.0576*blade.w*blade.w*d2)continue
      const y=eye.y+t*(subject.y-eye.y)
      if(y>blade.y-.06&&y<blade.y+blade.h*.77)return true
    }
  }
  return false
}
