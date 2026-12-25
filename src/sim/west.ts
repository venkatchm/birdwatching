import { mix,smooth } from './math'

// Authored pools inside the western edge of the walking area. A shared
// footprint keeps a sightline through the hedge and water under the ducks.
// Centres, depths and the viewing gaps are scenery, not survey data.
export const pools={
  inlet:{x:-87.65,z:-48}, south:{x:-92.25,z:-84}, grove:{x:-85.1,z:21},
  reeds:{x:-78.7,z:38.3}, north:{x:-89.4,z:101.1}, channel:{x:-87,z:-93.4}
}
const basins=Object.values(pools)
export function opening(z:number){
  let width=0
  for(const p of basins)width=Math.max(width,1-smooth(2.34,6.1,Math.abs(z-p.z)))
  return width
}
export function westernBed(x:number,z:number,dx:number,base:number,patch:number){
  if(dx>=-6)return base
  let depth=0
  for(const p of basins){
    const u=x-p.x,v=z-p.z
    if(Math.abs(u)>11||Math.abs(v)>10)continue
    const d=u*u/116+v*v/99
    depth=Math.max(depth,1-smooth(.34,1,d))
  }
  return mix(base,-.58+.61*patch,depth*smooth(6,8,-dx))
}
