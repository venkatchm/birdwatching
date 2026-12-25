import type { Bird } from './birds'
import { form } from './plumage'
import { isNewBird } from './fauna'
import { angle,clamp,smooth } from './math'

// The moving rafts are small and confined to the open parts of their pools.
// Precompute just those pairs whose normal excursions can intersect. We
// keep neighbours on the same side of one another along the line between
// their feeding stations. This avoids the discontinuity of centre repulsion
// when two paths pass through exactly the same point.
export function rafts(all:Bird[]){
  const swimmers=all.filter(b=>b.habitat==='lagoon')
  const hull=swimmers.map(b=>isNewBird(b.species)?form(b.species,b.female).axis*.00196:.27)
  const pairs:{a:Bird,b:Bird,nx:number,nz:number,pad:number}[]=[]
  for(let i=1;i<swimmers.length;i++){
    const a=swimmers[i]
    for(let j=0;j<i;j++){
      const b=swimmers[j]
      const dx=a.home.x-b.home.x,dz=a.home.z-b.home.z
      const len=Math.hypot(dx,dz)
      if(len>5.5)continue
      pairs.push({a,b,nx:dx/len,nz:dz/len,pad:hull[i]+hull[j]})
    }
  }
  const prior=swimmers.map(b=>({x:b.x,z:b.z,yaw:b.yaw}))
  return function steer(first=false){
    for(let iter=0;iter<4;iter++){
      let moved=false
      for(const {a,b,nx,nz,pad} of pairs){
        const dx=a.x-b.x,dz=a.z-b.z
        if(Math.abs(dx)>pad+1.45||Math.abs(dz)>pad+1.45)continue
        const separation=dx*nx+dz*nz
        if(separation>=pad+.21)continue
        const gap=pad-separation
        const drift=(iter===0?gap>.21?gap:(gap+.21)**2/.84:Math.max(0,gap))*.5
        if(drift<.00001)continue
        a.x+=drift*nx
        a.z+=drift*nz
        b.x-=drift*nx
        b.z-=drift*nz
        moved=true
      }
      if(!moved)break
    }
    for(let i=0;i<swimmers.length;i++){
      const b=swimmers[i],p=prior[i]
      const dx=b.x-p.x,dz=b.z-p.z
      if(!first){
        const moving=smooth(.00069,.0036,Math.hypot(dx,dz))
        const turn=angle(Math.atan2(dx,dz)-p.yaw)
        b.yaw=angle(p.yaw+clamp(turn*moving*.38,-.053,.053))
      }
      p.x=b.x;p.z=b.z;p.yaw=b.yaw
    }
  }
}
