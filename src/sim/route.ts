import { startZ,trailX,zone } from './land'
import type { Marsh } from './marsh'

export const stops=[
  {id:'north',title:'North lagoon',z:122.7,yaw:1.56,pitch:-.121},
  {id:'lilies',title:'Lily beds',z:77.4,yaw:1.59,pitch:-.139},
  {id:'reeds',title:'Reed walk',z:37.56,yaw:1.51,pitch:-.166},
  {id:'quiet',title:'Quiet bank',z:37.56,yaw:-1.2226,pitch:-.0683},
  {id:'grove',title:'Flooded grove',z:21.7,yaw:1.57,pitch:-.096},
  {id:'rising',title:'Long Pool',z:-11.11,yaw:1.397,pitch:-.081},
  {id:'mud',title:'Mudflat bend',z:-28.86,yaw:1.38,pitch:-.361},
  {id:'start',title:'The shallows',z:startZ,yaw:1.625,pitch:-.147},
  {id:'trees',title:'Tree line',z:startZ,yaw:.3994,pitch:.0814},
  {id:'west',title:'West pool',z:startZ,yaw:-1.548,pitch:-.051},
  {id:'ducks',title:'Southern arm',z:-82.8,yaw:1.559,pitch:-.113},
  {id:'silt',title:'Silt banks',z:-124.8,yaw:1.442,pitch:-.089}
] as const
export type Stop=typeof stops[number]['id']

// A single point on the path can face several habitats. Use the closest
// bearing at that point for the sketch, the field and the shutter alike.
type Bearing=Pick<Marsh['player'],'z'|'yaw'>
export function lookout(p:Bearing){
  let best:typeof stops[number]|undefined,alignment=-2
  for(const stop of stops){
    if(Math.abs(stop.z-p.z)>=5)continue
    const score=Math.cos(p.yaw-stop.yaw)
    if(score>alignment){best=stop;alignment=score}
  }
  return best
}
export function viewName(p:Bearing){
  return lookout(p)?.title??zone(p.z)
}

// Each visit is a replayable change of viewpoint, always on the footpath.
// Moving between stops preserves the current morning, seed and journal.
export function visit(m:Marsh,id:string|null,aspect:number){
  if(id==='feeding'){
    m.act({type:'arrive',aspect})
    m.act({type:'optics',on:true,aspect})
    m.act({type:'zoom',value:aspect<.8?6:8})
    return
  }
  if(id==='dive'){
    // A wider observation from another four metres along the path.
    // The branch and its patch of water both fit, even in portrait.
    const portrait=aspect<.8
    const z=portrait?41.27:41.2
    m.act({type:'walk',forward:0,right:0})
    m.act({type:'view',x:trailX(z)+(portrait?.5:1.12),z,yaw:portrait?-1.913:-1.918,pitch:portrait?-.14:-.125})
    m.act({type:'optics',on:true,aspect})
    m.act({type:'look',yaw:0,pitch:0})
    m.act({type:'zoom',value:portrait?3.5:3.2})
    return
  }
  const stop=stops.find(s=>s.id===id)
  if(!stop)return
  if(stop.id==='start'){
    m.act({type:'arrive',aspect})
    return
  }
  m.act({type:'walk',forward:0,right:0})
  m.act({type:'optics',on:false,aspect})
  const {z,yaw,pitch}=stop
  m.act({type:'view',x:trailX(z)+(stop.id==='mud'?.92:0),z,yaw:stop.id==='rising'&&aspect<.84?1.228:yaw,pitch})
  if(stop.id==='trees'||stop.id==='quiet'){
    m.act({type:'optics',on:true,aspect})
    if(stop.id==='quiet'){
      // Frame the low, empty branch. Raising the glasses must not steer
      // toward a duck on the water before the bird has arrived.
      m.act({type:'look',yaw:0,pitch:0})
      m.act({type:'zoom',value:aspect<.8?4:6})
    }else m.act({type:'zoom',value:aspect<.8?6:8})
  }
}
